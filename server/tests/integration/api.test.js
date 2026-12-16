import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { ActivityLog } from '../../src/models/ActivityLog.js';
import { HealthCheck } from '../../src/models/HealthCheck.js';
import { Incident } from '../../src/models/Incident.js';
import { Service } from '../../src/models/Service.js';
import { runServiceCheck } from '../../src/services/monitor.service.js';

let mongod;
let app;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const col of collections) {
    await col.deleteMany({});
  }
});

async function registerAndLogin(email, name = 'Test User') {
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  expect(res.status).toBe(201);
  expect(res.body.data.user.passwordHash).toBeUndefined();
  return { agent, user: res.body.data.user };
}

describe('OpsPulse Backend Integration Tests', () => {
  it('supports auth lifecycle and enforces protected routes', async () => {
    const unauth = await request(app).get('/api/v1/services');
    expect(unauth.status).toBe(401);

    const { agent } = await registerAndLogin('alice@opspulse.dev', 'Alice');

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('alice@opspulse.dev');

    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice 2',
      email: 'alice@opspulse.dev',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);

    const logout = await agent.post('/api/v1/auth/logout');
    expect(logout.status).toBe(200);

    const afterLogout = await agent.get('/api/v1/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('isolates services and incidents between users', async () => {
    const userA = await registerAndLogin('usera@opspulse.dev', 'User A');
    const userB = await registerAndLogin('userb@opspulse.dev', 'User B');

    const created = await userA.agent.post('/api/v1/services').send({
      name: 'User A Service',
      url: 'https://example.com/health',
      category: 'api',
    });
    expect(created.status).toBe(201);
    const serviceId = created.body.data.service._id;

    // User B cannot access or delete User A's service
    const getByB = await userB.agent.get(`/api/v1/services/${serviceId}`);
    expect(getByB.status).toBe(404);

    const delByB = await userB.agent.delete(`/api/v1/services/${serviceId}`);
    expect(delByB.status).toBe(404);
  });

  it('triggers automatic incident after 3 consecutive failures and resolves on recovery', async () => {
    const { agent } = await registerAndLogin('sre@opspulse.dev', 'SRE');

    const created = await agent.post('/api/v1/services').send({
      name: 'Checkout API',
      url: 'https://checkout.example.com/health',
      category: 'payment',
      latencyWarningMs: 500,
    });
    const serviceId = created.body.data.service._id;

    const failTransport = async () => ({
      statusCode: 503,
      latencyMs: 250,
      success: false,
      errorType: 'UNEXPECTED_STATUS',
      errorMessage: 'Expected HTTP 200, received 503',
    });

    // 3 consecutive failures
    for (let i = 0; i < 3; i++) {
      const svc = await Service.findById(serviceId);
      await runServiceCheck(svc, { source: 'scheduled', transport: failTransport });
    }

    const afterDown = await agent.get(`/api/v1/services/${serviceId}`);
    expect(afterDown.body.data.service.currentHealth).toBe('down');
    expect(afterDown.body.data.service.consecutiveFailures).toBe(3);

    // Verify 1 automatic incident was created
    let incidentsRes = await agent.get('/api/v1/incidents');
    expect(incidentsRes.body.data.items).toHaveLength(1);
    expect(incidentsRes.body.data.items[0].source).toBe('automatic');
    expect(incidentsRes.body.data.items[0].status).toBe('open');

    // 4th failure must NOT create a duplicate automatic incident
    const svc4 = await Service.findById(serviceId);
    await runServiceCheck(svc4, { source: 'scheduled', transport: failTransport });
    incidentsRes = await agent.get('/api/v1/incidents');
    expect(incidentsRes.body.data.items).toHaveLength(1);

    // Recovery check
    const okTransport = async () => ({
      statusCode: 200,
      latencyMs: 110,
      success: true,
      errorType: null,
      errorMessage: null,
    });
    const svcRecover = await Service.findById(serviceId);
    await runServiceCheck(svcRecover, { source: 'scheduled', transport: okTransport });

    const afterRecover = await agent.get(`/api/v1/services/${serviceId}`);
    expect(afterRecover.body.data.service.currentHealth).toBe('operational');
    expect(afterRecover.body.data.service.consecutiveFailures).toBe(0);

    // Automatic incident should now be resolved
    incidentsRes = await agent.get('/api/v1/incidents');
    expect(incidentsRes.body.data.items[0].status).toBe('resolved');

    // Dashboard summary reflects real data
    const summaryRes = await agent.get('/api/v1/dashboard/summary?range=24h');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.totalServices).toBe(1);
    expect(summaryRes.body.data.observedUptimePercent).toBe(20); // 1 of 5 checks succeeded
  });

  it('supports manual incident lifecycle and activity logs', async () => {
    const { agent } = await registerAndLogin('ops@opspulse.dev', 'Ops');
    const svcRes = await agent.post('/api/v1/services').send({
      name: 'Auth Service',
      url: 'https://auth.example.com/health',
    });
    const serviceId = svcRes.body.data.service._id;

    const incRes = await agent.post('/api/v1/incidents').send({
      serviceId,
      title: 'Token signing latency spike',
      severity: 'high',
    });
    expect(incRes.status).toBe(201);
    const incId = incRes.body.data.incident._id;

    const ackRes = await agent.post(`/api/v1/incidents/${incId}/acknowledge`);
    expect(ackRes.status).toBe(200);
    expect(ackRes.body.data.incident.status).toBe('investigating');

    const noteRes = await agent
      .post(`/api/v1/incidents/${incId}/notes`)
      .send({ message: 'Restarted signing workers' });
    expect(noteRes.status).toBe(200);

    const resolveRes = await agent
      .post(`/api/v1/incidents/${incId}/resolve`)
      .send({ resolutionNotes: 'Latency returned to baseline' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.incident.status).toBe('resolved');

    const actRes = await agent.get('/api/v1/activity');
    expect(actRes.status).toBe(200);
    expect(actRes.body.data.items.length).toBeGreaterThanOrEqual(4);
  });

  it('clears acknowledgedAt and resolvedAt when reopening a resolved incident to open', async () => {
    const { agent } = await registerAndLogin('reopen@opspulse.dev', 'Reopen Ops');
    const svcRes = await agent.post('/api/v1/services').send({
      name: 'Edge Proxy',
      url: 'https://edge.example.com/health',
    });
    const serviceId = svcRes.body.data.service._id;

    const incRes = await agent.post('/api/v1/incidents').send({
      serviceId,
      title: 'Intermittent 502s',
      severity: 'medium',
    });
    const incId = incRes.body.data.incident._id;

    await agent.post(`/api/v1/incidents/${incId}/acknowledge`);
    const resolved = await agent.post(`/api/v1/incidents/${incId}/resolve`).send({
      resolutionNotes: 'Cleared cache',
    });
    expect(resolved.body.data.incident.acknowledgedAt).toBeTruthy();
    expect(resolved.body.data.incident.resolvedAt).toBeTruthy();

    const reopened = await agent.patch(`/api/v1/incidents/${incId}`).send({ status: 'open' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.incident.status).toBe('open');
    expect(reopened.body.data.incident.resolvedAt).toBeNull();
    expect(reopened.body.data.incident.acknowledgedAt).toBeNull();
    expect(reopened.body.data.incident.timeline.length).toBeGreaterThanOrEqual(4);
  });

  it('cascade-deletes checks and incidents while preserving activity logs and skipping deleted services in monitor', async () => {
    const { agent } = await registerAndLogin('cascade@opspulse.dev', 'Cascade Ops');
    const svcRes = await agent.post('/api/v1/services').send({
      name: 'Temp Service',
      url: 'https://temp.example.com/health',
    });
    const serviceId = svcRes.body.data.service._id;
    const svcSnapshot = await Service.findById(serviceId);

    await runServiceCheck(svcSnapshot, {
      source: 'scheduled',
      transport: async () => ({ statusCode: 200, latencyMs: 50, success: true }),
    });
    await agent.post('/api/v1/incidents').send({
      serviceId,
      title: 'Temp Incident',
      severity: 'low',
    });

    const delRes = await agent.delete(`/api/v1/services/${serviceId}`);
    expect(delRes.status).toBe(200);

    expect(await HealthCheck.countDocuments({ serviceId })).toBe(0);
    expect(await Incident.countDocuments({ serviceId })).toBe(0);
    const logs = await ActivityLog.find({ entityId: serviceId, eventType: 'service.deleted' });
    expect(logs).toHaveLength(1);

    // Running a check against a stale snapshot after deletion skips without creating orphans
    const staleCheck = await runServiceCheck(svcSnapshot, {
      source: 'scheduled',
      transport: async () => ({ statusCode: 200, latencyMs: 50, success: true }),
    });
    expect(staleCheck.skipped).toBe(true);
    expect(await HealthCheck.countDocuments({ serviceId })).toBe(0);
  });

  it('returns 400 INVALID_JSON without leaking parser internals on malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad-json');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains invalid JSON',
      },
    });
  });
});
