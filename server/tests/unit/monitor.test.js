import { describe, expect, it } from 'vitest';
import { evaluateHealthTransition } from '../../src/services/monitor.service.js';
import { validateIncidentTransition } from '../../src/services/incident.service.js';

describe('Health transition & consecutive failure logic', () => {
  const baseService = {
    consecutiveFailures: 0,
    latencyWarningMs: 1000,
  };

  it('marks service operational on fast successful check', () => {
    const res = evaluateHealthTransition(baseService, { success: true, latencyMs: 120 });
    expect(res).toEqual({
      nextHealth: 'operational',
      consecutiveFailures: 0,
      isDegraded: false,
    });
  });

  it('marks service degraded on high latency successful check', () => {
    const res = evaluateHealthTransition(baseService, { success: true, latencyMs: 1400 });
    expect(res).toEqual({
      nextHealth: 'degraded',
      consecutiveFailures: 0,
      isDegraded: true,
    });
  });

  it('treats latency exactly at the warning threshold as operational', () => {
    const atThreshold = evaluateHealthTransition(baseService, {
      success: true,
      latencyMs: 1000,
    });
    expect(atThreshold).toEqual({
      nextHealth: 'operational',
      consecutiveFailures: 0,
      isDegraded: false,
    });

    const justAbove = evaluateHealthTransition(baseService, {
      success: true,
      latencyMs: 1001,
    });
    expect(justAbove.nextHealth).toBe('degraded');
    expect(justAbove.isDegraded).toBe(true);
  });

  it('marks service degraded on 1st and 2nd consecutive failures, then down on 3rd', () => {
    const first = evaluateHealthTransition({ ...baseService, consecutiveFailures: 0 }, { success: false, latencyMs: 200 });
    expect(first.nextHealth).toBe('degraded');
    expect(first.consecutiveFailures).toBe(1);

    const second = evaluateHealthTransition({ ...baseService, consecutiveFailures: 1 }, { success: false, latencyMs: 200 });
    expect(second.nextHealth).toBe('degraded');
    expect(second.consecutiveFailures).toBe(2);

    const third = evaluateHealthTransition({ ...baseService, consecutiveFailures: 2 }, { success: false, latencyMs: 200 });
    expect(third.nextHealth).toBe('down');
    expect(third.consecutiveFailures).toBe(3);
  });

  it('resets consecutive failures on recovery check', () => {
    const recovered = evaluateHealthTransition({ ...baseService, consecutiveFailures: 3 }, { success: true, latencyMs: 100 });
    expect(recovered).toEqual({
      nextHealth: 'operational',
      consecutiveFailures: 0,
      isDegraded: false,
    });
  });
});

describe('Incident state transition validation', () => {
  it('allows valid transitions', () => {
    expect(validateIncidentTransition('open', 'investigating')).toBe(true);
    expect(validateIncidentTransition('open', 'resolved')).toBe(true);
    expect(validateIncidentTransition('investigating', 'resolved')).toBe(true);
    expect(validateIncidentTransition('resolved', 'open')).toBe(true);
  });

  it('rejects unknown target states', () => {
    expect(validateIncidentTransition('open', 'archived')).toBe(false);
    expect(validateIncidentTransition('invalid', 'open')).toBe(false);
  });
});
