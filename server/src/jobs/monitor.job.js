import cron from 'node-cron';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { Service } from '../models/Service.js';
import { runServiceCheck } from '../services/monitor.service.js';

let scheduledTask = null;
let isTickRunning = false;

async function processWithConcurrency(items, limit, worker) {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) break;
      try {
        await worker(item);
      } catch (err) {
        logger.error({ err, serviceId: item._id }, 'Monitoring worker failed for service');
      }
    }
  });
  await Promise.all(workers);
}

export async function runMonitorTick() {
  if (isTickRunning) {
    return { skipped: true };
  }

  isTickRunning = true;
  try {
    const now = new Date();
    const dueServices = await Service.find({
      monitoringEnabled: true,
      $or: [{ nextCheckAt: { $lte: now } }, { nextCheckAt: null }],
    })
      .sort({ nextCheckAt: 1 })
      .limit(50);

    if (dueServices.length === 0) {
      return { checked: 0 };
    }

    await processWithConcurrency(dueServices, env.MONITOR_CONCURRENCY_LIMIT, async (service) => {
      await runServiceCheck(service, { source: 'scheduled' });
    });

    return { checked: dueServices.length };
  } catch (err) {
    logger.error({ err }, 'Error in monitoring scheduler tick');
    return { error: err.message };
  } finally {
    isTickRunning = false;
  }
}

export function startMonitorJob() {
  if (scheduledTask) return;

  const intervalSec = env.MONITOR_TICK_INTERVAL_SECONDS;
  const cronExpr = intervalSec < 60 ? `*/${intervalSec} * * * * *` : '* * * * *';

  scheduledTask = cron.schedule(cronExpr, () => {
    runMonitorTick();
  });

  logger.info({ intervalSec, cronExpr }, 'Monitoring scheduler started');
}

export async function stopMonitorJob() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    logger.info('Monitoring scheduler stopped');
  }
}
