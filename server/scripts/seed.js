import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { HealthCheck } from '../src/models/HealthCheck.js';
import { Incident } from '../src/models/Incident.js';
import { Service } from '../src/models/Service.js';
import { User } from '../src/models/User.js';

export async function seedDemoData() {
  const demoEmail = 'demo@opspulse.dev';
  let user = await User.findOne({ email: demoEmail });

  if (!user) {
    const passwordHash = await bcrypt.hash('DemoPass123!', 12);
    user = await User.create({
      name: 'Demo SRE Operator',
      email: demoEmail,
      passwordHash,
    });
  }

  // Clear previous demo data for this user to ensure idempotency
  await Promise.all([
    Service.deleteMany({ ownerId: user._id, isDemo: true }),
    HealthCheck.deleteMany({ ownerId: user._id, isDemo: true }),
    Incident.deleteMany({ ownerId: user._id, isDemo: true }),
    ActivityLog.deleteMany({ ownerId: user._id, isDemo: true }),
  ]);

  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

  const services = await Service.insertMany([
    {
      ownerId: user._id,
      name: 'Auth Gateway API',
      description: 'Core OAuth2 and session verification gateway (Simulated Healthy)',
      url: 'https://api.example.com/health',
      category: 'auth',
      intervalSeconds: 60,
      timeoutMs: 5000,
      expectedStatus: 200,
      latencyWarningMs: 800,
      monitoringEnabled: true,
      currentHealth: 'operational',
      consecutiveFailures: 0,
      lastCheckedAt: hoursAgo(0.02),
      nextCheckAt: new Date(now + 45000),
      lastLatencyMs: 94,
      lastStatusCode: 200,
      isSimulated: true,
      simulatedBehavior: 'healthy',
      isDemo: true,
    },
    {
      ownerId: user._id,
      name: 'Billing Webhook Processor',
      description: 'Stripe & invoice webhook ingestion worker (Simulated High Latency)',
      url: 'https://billing.example.com/webhooks/health',
      category: 'payment',
      intervalSeconds: 60,
      timeoutMs: 5000,
      expectedStatus: 200,
      latencyWarningMs: 500,
      monitoringEnabled: true,
      currentHealth: 'degraded',
      consecutiveFailures: 0,
      lastCheckedAt: hoursAgo(0.03),
      nextCheckAt: new Date(now + 40000),
      lastLatencyMs: 1450,
      lastStatusCode: 200,
      isSimulated: true,
      simulatedBehavior: 'degraded',
      isDemo: true,
    },
    {
      ownerId: user._id,
      name: 'Legacy Inventory Sync',
      description: 'Warehouse ERP synchronization endpoint (Simulated Outage)',
      url: 'https://inventory.example.com/status',
      category: 'integration',
      intervalSeconds: 60,
      timeoutMs: 4000,
      expectedStatus: 200,
      latencyWarningMs: 1000,
      monitoringEnabled: true,
      currentHealth: 'down',
      consecutiveFailures: 3,
      lastCheckedAt: hoursAgo(0.05),
      nextCheckAt: new Date(now + 30000),
      lastLatencyMs: 320,
      lastStatusCode: 503,
      lastError: 'Simulated 503 Service Unavailable',
      isSimulated: true,
      simulatedBehavior: 'down',
      isDemo: true,
    },
    {
      ownerId: user._id,
      name: 'Search Indexer Cluster',
      description: 'Full-text catalog indexing API (Recovered from earlier outage)',
      url: 'https://search.example.com/ready',
      category: 'api',
      intervalSeconds: 120,
      timeoutMs: 5000,
      expectedStatus: 200,
      latencyWarningMs: 900,
      monitoringEnabled: true,
      currentHealth: 'operational',
      consecutiveFailures: 0,
      lastCheckedAt: hoursAgo(0.04),
      nextCheckAt: new Date(now + 90000),
      lastLatencyMs: 112,
      lastStatusCode: 200,
      isSimulated: true,
      simulatedBehavior: 'healthy',
      isDemo: true,
    },
    {
      ownerId: user._id,
      name: 'Staging Analytics Worker',
      description: 'Non-critical batch reporting pipeline (Paused)',
      url: 'https://analytics.example.com/ping',
      category: 'worker',
      intervalSeconds: 300,
      timeoutMs: 5000,
      expectedStatus: 200,
      latencyWarningMs: 1500,
      monitoringEnabled: false,
      currentHealth: 'paused',
      consecutiveFailures: 0,
      lastCheckedAt: hoursAgo(6),
      nextCheckAt: null,
      lastLatencyMs: 210,
      lastStatusCode: 200,
      isSimulated: true,
      simulatedBehavior: 'healthy',
      isDemo: true,
    },
  ]);

  const [authSvc, billingSvc, inventorySvc, searchSvc] = services;

  // Deterministic historical health checks over the past 24 hours
  const checks = [];
  for (let h = 23; h >= 0; h--) {
    const ts = hoursAgo(h);
    checks.push({
      ownerId: user._id,
      serviceId: authSvc._id,
      statusCode: 200,
      latencyMs: 85 + ((h * 7) % 35),
      success: true,
      isDegraded: false,
      source: 'simulated',
      isDemo: true,
      checkedAt: ts,
    });

    const isBillingSlow = h <= 4;
    checks.push({
      ownerId: user._id,
      serviceId: billingSvc._id,
      statusCode: 200,
      latencyMs: isBillingSlow ? 1320 + ((h * 41) % 260) : 240 + ((h * 13) % 80),
      success: true,
      isDegraded: isBillingSlow,
      source: 'simulated',
      isDemo: true,
      checkedAt: ts,
    });

    const isInventoryDown = h <= 2;
    checks.push({
      ownerId: user._id,
      serviceId: inventorySvc._id,
      statusCode: isInventoryDown ? 503 : 200,
      latencyMs: isInventoryDown ? 320 : 180 + ((h * 11) % 60),
      success: !isInventoryDown,
      isDegraded: false,
      errorType: isInventoryDown ? 'SIMULATED_OUTAGE' : null,
      errorMessage: isInventoryDown ? 'Simulated 503 Service Unavailable' : null,
      source: 'simulated',
      isDemo: true,
      checkedAt: ts,
    });

    const isSearchOutage = h >= 10 && h <= 12;
    checks.push({
      ownerId: user._id,
      serviceId: searchSvc._id,
      statusCode: isSearchOutage ? 502 : 200,
      latencyMs: isSearchOutage ? 410 : 110 + ((h * 9) % 45),
      success: !isSearchOutage,
      isDegraded: false,
      errorType: isSearchOutage ? 'UNEXPECTED_STATUS' : null,
      errorMessage: isSearchOutage ? 'Expected HTTP 200, received 502' : null,
      source: 'simulated',
      isDemo: true,
      checkedAt: ts,
    });
  }
  await HealthCheck.insertMany(checks);

  // Incidents: 1 open automatic critical, 1 resolved automatic, 1 investigating manual
  const incidents = await Incident.insertMany([
    {
      ownerId: user._id,
      serviceId: inventorySvc._id,
      title: 'Legacy Inventory Sync is down',
      description: 'Automatic outage detected after 3 consecutive failed health checks (HTTP 503).',
      severity: 'critical',
      status: 'open',
      source: 'automatic',
      startedAt: hoursAgo(2),
      isDemo: true,
      timeline: [
        {
          type: 'created',
          message: 'Consecutive failure #3: Simulated 503 Service Unavailable',
          actorName: 'OpsPulse Monitor',
          createdAt: hoursAgo(2),
        },
      ],
    },
    {
      ownerId: user._id,
      serviceId: billingSvc._id,
      title: 'Elevated webhook processing latency',
      description: 'Billing webhook responses exceeding 1200ms p95 threshold.',
      severity: 'medium',
      status: 'investigating',
      source: 'manual',
      startedAt: hoursAgo(3),
      acknowledgedAt: hoursAgo(2.5),
      isDemo: true,
      timeline: [
        {
          type: 'created',
          message: 'Manual incident opened: Elevated webhook processing latency',
          actorName: 'Demo SRE Operator',
          createdAt: hoursAgo(3),
        },
        {
          type: 'acknowledged',
          message: 'Incident acknowledged and moved to investigating',
          actorName: 'Demo SRE Operator',
          createdAt: hoursAgo(2.5),
        },
        {
          type: 'note',
          message: 'Identified connection pool saturation on downstream invoice DB.',
          actorName: 'Demo SRE Operator',
          createdAt: hoursAgo(1.5),
        },
      ],
    },
    {
      ownerId: user._id,
      serviceId: searchSvc._id,
      title: 'Search Indexer Cluster is down',
      description: 'Automatic outage detected during shard rebalance.',
      severity: 'high',
      status: 'resolved',
      source: 'automatic',
      startedAt: hoursAgo(12),
      acknowledgedAt: hoursAgo(11.5),
      resolvedAt: hoursAgo(10),
      resolutionNotes: 'Automatically resolved after shard rebalance completed and health checks passed.',
      isDemo: true,
      timeline: [
        {
          type: 'created',
          message: 'Consecutive failure #3: Expected HTTP 200, received 502',
          actorName: 'OpsPulse Monitor',
          createdAt: hoursAgo(12),
        },
        {
          type: 'resolved',
          message: 'Service Search Indexer Cluster recovered; incident automatically resolved.',
          actorName: 'OpsPulse Monitor',
          createdAt: hoursAgo(10),
        },
      ],
    },
  ]);

  // Activity logs
  await ActivityLog.insertMany([
    {
      ownerId: user._id,
      eventType: 'incident.created',
      entityType: 'incident',
      entityId: incidents[0]._id,
      entityName: incidents[0].title,
      description: 'Automatic critical incident created for Legacy Inventory Sync',
      isDemo: true,
      createdAt: hoursAgo(2),
    },
    {
      ownerId: user._id,
      eventType: 'service.health_changed',
      entityType: 'service',
      entityId: inventorySvc._id,
      entityName: inventorySvc.name,
      description: 'Legacy Inventory Sync health changed from degraded to down',
      isDemo: true,
      createdAt: hoursAgo(2),
    },
    {
      ownerId: user._id,
      eventType: 'incident.note_added',
      entityType: 'incident',
      entityId: incidents[1]._id,
      entityName: incidents[1].title,
      description: 'Investigation note added to "Elevated webhook processing latency"',
      isDemo: true,
      createdAt: hoursAgo(1.5),
    },
    {
      ownerId: user._id,
      eventType: 'incident.resolved',
      entityType: 'incident',
      entityId: incidents[2]._id,
      entityName: incidents[2].title,
      description: 'Automatic incident resolved upon recovery of Search Indexer Cluster',
      isDemo: true,
      createdAt: hoursAgo(10),
    },
  ]);

  return { user, servicesCount: services.length, checksCount: checks.length, incidentsCount: incidents.length };
}

// Run when invoked directly via CLI
if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  connectDB(env.MONGODB_URI)
    .then(() => seedDemoData())
    .then((summary) => {
      console.log('Demo seed completed:', {
        email: summary.user.email,
        services: summary.servicesCount,
        checks: summary.checksCount,
        incidents: summary.incidentsCount,
      });
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
