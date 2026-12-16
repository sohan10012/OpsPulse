import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { logger } from '../src/config/logger.js';
import { startMonitorJob, stopMonitorJob } from '../src/jobs/monitor.job.js';
import { seedDemoData } from './seed.js';

async function startDemo() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await connectDB(uri);

  const summary = await seedDemoData();
  logger.info(
    {
      email: summary.user.email,
      services: summary.servicesCount,
      checks: summary.checksCount,
      incidents: summary.incidentsCount,
    },
    'In-memory MongoDB seeded with demo data'
  );

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, 'OpsPulse Demo API listening');
  });

  startMonitorJob();

  const shutdown = async () => {
    await stopMonitorJob();
    server.close(async () => {
      await disconnectDB();
      await mongod.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startDemo().catch((err) => {
  console.error('Failed to start demo server:', err);
  process.exit(1);
});
