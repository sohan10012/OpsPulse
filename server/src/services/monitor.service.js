import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { HealthCheck } from '../models/HealthCheck.js';
import { Service } from '../models/Service.js';
import { executeHttpCheck, executeSimulatedCheck } from '../utils/httpClient.js';
import { recordActivity } from './activity.service.js';
import {
  createAutomaticIncident,
  resolveAutomaticIncidentForService,
} from './incident.service.js';

export const CONSECUTIVE_FAILURE_THRESHOLD = 3;

// In-memory lock to prevent overlapping checks for the same service on this instance
const activeServiceChecks = new Set();

export function isCheckInFlight(serviceId) {
  return activeServiceChecks.has(serviceId.toString());
}

/**
 * Pure deterministic health transition evaluator.
 * - Failed check: increments consecutiveFailures. >= 3 -> 'down', else 'degraded'.
 * - Successful check: resets consecutiveFailures to 0.
 *   If latencyMs > latencyWarningMs -> 'degraded', else 'operational'.
 */
export function evaluateHealthTransition(service, checkResult) {
  const prevConsecutive = service.consecutiveFailures || 0;

  if (!checkResult.success) {
    const nextConsecutive = prevConsecutive + 1;
    const nextHealth = nextConsecutive >= CONSECUTIVE_FAILURE_THRESHOLD ? 'down' : 'degraded';
    return {
      nextHealth,
      consecutiveFailures: nextConsecutive,
      isDegraded: nextHealth === 'degraded',
    };
  }

  const isHighLatency = checkResult.latencyMs > (service.latencyWarningMs || 1000);
  return {
    nextHealth: isHighLatency ? 'degraded' : 'operational',
    consecutiveFailures: 0,
    isDegraded: isHighLatency,
  };
}

export async function runServiceCheck(service, { source = 'scheduled', transport = null } = {}) {
  const serviceKey = service._id.toString();
  if (activeServiceChecks.has(serviceKey)) {
    return { skipped: true, reason: 'Check already in progress' };
  }

  activeServiceChecks.add(serviceKey);
  try {
    const previousHealth = service.currentHealth;
    let checkResult;
    let checkSource = source;

    try {
      if (transport) {
        checkResult = await transport(service);
      } else if (service.isSimulated && env.MONITOR_ALLOW_SIMULATED) {
        checkSource = 'simulated';
        checkResult = await executeSimulatedCheck({ service });
      } else {
        checkResult = await executeHttpCheck({
          url: service.url,
          timeoutMs: service.timeoutMs,
          expectedStatus: service.expectedStatus,
        });
      }
    } catch (err) {
      checkResult = {
        statusCode: null,
        latencyMs: err.latencyMs || 0,
        success: false,
        errorType: err.code || 'NETWORK_ERROR',
        errorMessage: err.message || 'Network request failed',
      };
    }

    const transition = evaluateHealthTransition(service, checkResult);
    const now = new Date();
    const nextCheckAt = new Date(now.getTime() + (service.intervalSeconds || 60) * 1000);

    const healthCheck = await HealthCheck.create({
      ownerId: service.ownerId,
      serviceId: service._id,
      statusCode: checkResult.statusCode ?? null,
      latencyMs: checkResult.latencyMs ?? 0,
      success: Boolean(checkResult.success),
      isDegraded: transition.isDegraded,
      errorType: checkResult.errorType ?? null,
      errorMessage: checkResult.errorMessage ?? null,
      source: checkSource,
      isDemo: service.isDemo || false,
      checkedAt: now,
    });

    const updatedService = await Service.findByIdAndUpdate(
      service._id,
      {
        currentHealth: service.monitoringEnabled ? transition.nextHealth : 'paused',
        consecutiveFailures: transition.consecutiveFailures,
        lastCheckedAt: now,
        nextCheckAt,
        lastLatencyMs: checkResult.latencyMs ?? null,
        lastStatusCode: checkResult.statusCode ?? null,
        lastError: checkResult.errorMessage ?? null,
      },
      { new: true }
    );

    if (service.monitoringEnabled && previousHealth !== transition.nextHealth) {
      await recordActivity({
        ownerId: service.ownerId,
        eventType: 'service.health_changed',
        entityType: 'service',
        entityId: service._id,
        entityName: service.name,
        description: `${service.name} health changed from ${previousHealth} to ${transition.nextHealth}`,
        metadata: {
          from: previousHealth,
          to: transition.nextHealth,
          latencyMs: checkResult.latencyMs,
          statusCode: checkResult.statusCode,
        },
        isDemo: service.isDemo || false,
      });
    }

    // Automatic incident lifecycle
    if (service.monitoringEnabled && transition.nextHealth === 'down') {
      await createAutomaticIncident({
        ownerId: service.ownerId,
        service: updatedService || service,
        reason: checkResult.errorMessage
          ? `Consecutive failure #${transition.consecutiveFailures}: ${checkResult.errorMessage}`
          : undefined,
      });
    } else if (
      service.monitoringEnabled &&
      previousHealth === 'down' &&
      checkResult.success
    ) {
      await resolveAutomaticIncidentForService({
        ownerId: service.ownerId,
        service: updatedService || service,
      });
    }

    return {
      skipped: false,
      service: updatedService,
      healthCheck,
    };
  } catch (err) {
    logger.error({ err, serviceId: serviceKey }, 'Failed to execute service health check');
    throw err;
  } finally {
    activeServiceChecks.delete(serviceKey);
  }
}
