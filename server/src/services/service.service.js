import { HealthCheck } from '../models/HealthCheck.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/errors.js';
import { recordActivity } from './activity.service.js';
import { isCheckInFlight, runServiceCheck } from './monitor.service.js';

export async function listServices({
  ownerId,
  search,
  health,
  category,
  sortBy = 'createdAt',
  sortOrder = 'desc',
  page = 1,
  limit = 20,
}) {
  const filter = { ownerId };
  if (health) filter.currentHealth = health;
  if (category) filter.category = category;
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { url: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
    ];
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Service.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Service.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getServiceById(ownerId, serviceId) {
  const service = await Service.findOne({ _id: serviceId, ownerId }).lean();
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }
  return service;
}

export async function createService(ownerId, data) {
  const service = await Service.create({
    ...data,
    ownerId,
    currentHealth: data.monitoringEnabled === false ? 'paused' : 'unknown',
    nextCheckAt: new Date(),
  });

  await recordActivity({
    ownerId,
    eventType: 'service.created',
    entityType: 'service',
    entityId: service._id,
    entityName: service.name,
    description: `Registered monitored service ${service.name} (${service.url})`,
    metadata: { category: service.category, intervalSeconds: service.intervalSeconds },
  });

  return service.toJSON();
}

export async function updateService(ownerId, serviceId, data) {
  const service = await Service.findOne({ _id: serviceId, ownerId });
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }

  const allowedFields = [
    'name',
    'description',
    'url',
    'category',
    'intervalSeconds',
    'timeoutMs',
    'expectedStatus',
    'latencyWarningMs',
    'monitoringEnabled',
    'isSimulated',
    'simulatedBehavior',
  ];

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      service[field] = data[field];
    }
  }

  if (data.monitoringEnabled === false) {
    service.currentHealth = 'paused';
  } else if (data.monitoringEnabled === true && service.currentHealth === 'paused') {
    service.currentHealth = 'unknown';
    service.nextCheckAt = new Date();
  }

  await service.save();

  await recordActivity({
    ownerId,
    eventType: 'service.updated',
    entityType: 'service',
    entityId: service._id,
    entityName: service.name,
    description: `Updated configuration for ${service.name}`,
    metadata: Object.keys(data),
  });

  return service.toJSON();
}

export async function deleteService(ownerId, serviceId) {
  const service = await Service.findOne({ _id: serviceId, ownerId });
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }

  if (isCheckInFlight(service._id)) {
    throw new AppError(
      'Cannot delete service while a health check is in progress; please retry shortly',
      409,
      'CHECK_IN_FLIGHT'
    );
  }

  // Delete child telemetry and incidents before removing the parent service so a partial
  // failure leaves the service intact for retry rather than creating unreachable orphans.
  await Promise.all([
    HealthCheck.deleteMany({ serviceId: service._id, ownerId }),
    Incident.deleteMany({ serviceId: service._id, ownerId }),
  ]);

  await Service.deleteOne({ _id: service._id, ownerId });

  await recordActivity({
    ownerId,
    eventType: 'service.deleted',
    entityType: 'service',
    entityId: service._id,
    entityName: service.name,
    description: `Deleted service ${service.name} and its historical records`,
  });

  return { id: service._id };
}

export async function toggleServiceMonitoring(ownerId, serviceId, monitoringEnabled) {
  const service = await Service.findOne({ _id: serviceId, ownerId });
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }

  service.monitoringEnabled = monitoringEnabled;
  if (!monitoringEnabled) {
    service.currentHealth = 'paused';
    service.nextCheckAt = null;
    service.lastError = null;
  } else {
    service.currentHealth = 'unknown';
    service.consecutiveFailures = 0;
    service.nextCheckAt = new Date();
  }

  await service.save();

  await recordActivity({
    ownerId,
    eventType: 'service.monitoring_toggled',
    entityType: 'service',
    entityId: service._id,
    entityName: service.name,
    description: `${monitoringEnabled ? 'Resumed' : 'Paused'} monitoring for ${service.name}`,
    metadata: { monitoringEnabled },
  });

  return service.toJSON();
}

export async function triggerManualCheck(ownerId, serviceId, transport = null) {
  const service = await Service.findOne({ _id: serviceId, ownerId });
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }

  const result = await runServiceCheck(service, { source: 'manual', transport });
  if (result.skipped) {
    throw new AppError('A health check is already in progress for this service', 409, 'CHECK_IN_FLIGHT');
  }
  return result;
}

export async function listServiceChecks(ownerId, serviceId, { page = 1, limit = 25 } = {}) {
  const service = await Service.findOne({ _id: serviceId, ownerId }).select('_id').lean();
  if (!service) {
    throw new AppError('Service not found', 404, 'NOT_FOUND');
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    HealthCheck.find({ serviceId, ownerId })
      .sort({ checkedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    HealthCheck.countDocuments({ serviceId, ownerId }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}
