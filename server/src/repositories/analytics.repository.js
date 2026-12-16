import mongoose from 'mongoose';
import { HealthCheck } from '../models/HealthCheck.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';

export function getRangeStartDate(range = '24h') {
  const now = Date.now();
  switch (range) {
    case '7d':
      return new Date(now - 7 * 24 * 60 * 60 * 1000);
    case '30d':
      return new Date(now - 30 * 24 * 60 * 60 * 1000);
    case '24h':
    default:
      return new Date(now - 24 * 60 * 60 * 1000);
  }
}

export async function getDashboardSummary(ownerId, range = '24h') {
  const ownerObjId = new mongoose.Types.ObjectId(ownerId);
  const since = getRangeStartDate(range);

  const [serviceCounts, activeIncidents, checkStats, mttrStats] = await Promise.all([
    Service.aggregate([
      { $match: { ownerId: ownerObjId } },
      { $group: { _id: '$currentHealth', count: { $sum: 1 } } },
    ]),
    Incident.countDocuments({
      ownerId: ownerObjId,
      status: { $in: ['open', 'investigating'] },
    }),
    HealthCheck.aggregate([
      { $match: { ownerId: ownerObjId, checkedAt: { $gte: since } } },
      {
        $group: {
          _id: null,
          totalChecks: { $sum: 1 },
          successfulChecks: { $sum: { $cond: ['$success', 1, 0] } },
          avgLatencyMs: { $avg: '$latencyMs' },
        },
      },
    ]),
    Incident.aggregate([
      {
        $match: {
          ownerId: ownerObjId,
          status: 'resolved',
          resolvedAt: { $ne: null },
          startedAt: { $gte: since },
        },
      },
      {
        $project: {
          resolutionMs: { $subtract: ['$resolvedAt', '$startedAt'] },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionMs: { $avg: '$resolutionMs' },
          resolvedCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const healthMap = {
    operational: 0,
    degraded: 0,
    down: 0,
    paused: 0,
    unknown: 0,
  };
  let totalServices = 0;
  for (const row of serviceCounts) {
    if (row._id in healthMap) {
      healthMap[row._id] = row.count;
    }
    totalServices += row.count;
  }

  const stats = checkStats[0];
  const observedUptimePercent =
    stats && stats.totalChecks > 0
      ? Number(((stats.successfulChecks / stats.totalChecks) * 100).toFixed(2))
      : null;

  const avgResponseTimeMs =
    stats && stats.totalChecks > 0 && stats.avgLatencyMs != null
      ? Math.round(stats.avgLatencyMs)
      : null;

  const mttr = mttrStats[0];
  const mttrMinutes =
    mttr && mttr.resolvedCount > 0 && mttr.avgResolutionMs != null
      ? Math.round(mttr.avgResolutionMs / 60000)
      : null;

  return {
    range,
    totalServices,
    operationalServices: healthMap.operational,
    degradedServices: healthMap.degraded,
    downServices: healthMap.down,
    pausedServices: healthMap.paused,
    unknownServices: healthMap.unknown,
    activeIncidents,
    observedUptimePercent,
    avgResponseTimeMs,
    mttrMinutes,
    totalChecksInRange: stats?.totalChecks || 0,
  };
}

export async function getDashboardAnalytics(ownerId, range = '24h') {
  const ownerObjId = new mongoose.Types.ObjectId(ownerId);
  const since = getRangeStartDate(range);
  const dateFormat = range === '24h' ? '%Y-%m-%dT%H:00:00Z' : '%Y-%m-%d';

  const [latencyAndUptimeTrend, incidentTrend, severityDist, healthDist] = await Promise.all([
    HealthCheck.aggregate([
      { $match: { ownerId: ownerObjId, checkedAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$checkedAt' } },
          avgLatencyMs: { $avg: '$latencyMs' },
          totalChecks: { $sum: 1 },
          successfulChecks: { $sum: { $cond: ['$success', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          timestamp: '$_id',
          avgLatencyMs: { $round: ['$avgLatencyMs', 0] },
          totalChecks: 1,
          uptimePercent: {
            $cond: [
              { $gt: ['$totalChecks', 0] },
              { $round: [{ $multiply: [{ $divide: ['$successfulChecks', '$totalChecks'] }, 100] }, 2] },
              null,
            ],
          },
        },
      },
    ]),
    Incident.aggregate([
      { $match: { ownerId: ownerObjId, startedAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$startedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, timestamp: '$_id', count: 1 } },
    ]),
    Incident.aggregate([
      { $match: { ownerId: ownerObjId, startedAt: { $gte: since } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
      { $project: { _id: 0, severity: '$_id', count: 1 } },
    ]),
    Service.aggregate([
      { $match: { ownerId: ownerObjId } },
      { $group: { _id: '$currentHealth', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
  ]);

  return {
    range,
    responseTimeTrend: latencyAndUptimeTrend,
    incidentTrend,
    incidentSeverityDistribution: severityDist,
    serviceHealthDistribution: healthDist,
  };
}

export async function getServiceAnalytics(ownerId, serviceId, range = '24h') {
  const ownerObjId = new mongoose.Types.ObjectId(ownerId);
  const serviceObjId = new mongoose.Types.ObjectId(serviceId);
  const since = getRangeStartDate(range);
  const dateFormat = range === '24h' ? '%Y-%m-%dT%H:00:00Z' : '%Y-%m-%d';

  const [summaryStats, timeSeries] = await Promise.all([
    HealthCheck.aggregate([
      { $match: { ownerId: ownerObjId, serviceId: serviceObjId, checkedAt: { $gte: since } } },
      {
        $group: {
          _id: null,
          totalChecks: { $sum: 1 },
          successfulChecks: { $sum: { $cond: ['$success', 1, 0] } },
          avgLatencyMs: { $avg: '$latencyMs' },
          minLatencyMs: { $min: '$latencyMs' },
          maxLatencyMs: { $max: '$latencyMs' },
        },
      },
    ]),
    HealthCheck.aggregate([
      { $match: { ownerId: ownerObjId, serviceId: serviceObjId, checkedAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$checkedAt' } },
          avgLatencyMs: { $avg: '$latencyMs' },
          totalChecks: { $sum: 1 },
          successfulChecks: { $sum: { $cond: ['$success', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          timestamp: '$_id',
          avgLatencyMs: { $round: ['$avgLatencyMs', 0] },
          totalChecks: 1,
          uptimePercent: {
            $cond: [
              { $gt: ['$totalChecks', 0] },
              { $round: [{ $multiply: [{ $divide: ['$successfulChecks', '$totalChecks'] }, 100] }, 2] },
              null,
            ],
          },
        },
      },
    ]),
  ]);

  const stats = summaryStats[0];
  return {
    range,
    totalChecks: stats?.totalChecks || 0,
    successfulChecks: stats?.successfulChecks || 0,
    observedUptimePercent:
      stats && stats.totalChecks > 0
        ? Number(((stats.successfulChecks / stats.totalChecks) * 100).toFixed(2))
        : null,
    avgLatencyMs: stats?.avgLatencyMs != null ? Math.round(stats.avgLatencyMs) : null,
    minLatencyMs: stats?.minLatencyMs ?? null,
    maxLatencyMs: stats?.maxLatencyMs ?? null,
    timeSeries,
  };
}
