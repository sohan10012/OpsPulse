import { ActivityLog } from '../models/ActivityLog.js';

export async function recordActivity({
  ownerId,
  eventType,
  entityType,
  entityId,
  entityName,
  description,
  metadata = {},
  isDemo = false,
}) {
  return ActivityLog.create({
    ownerId,
    eventType,
    entityType,
    entityId,
    entityName,
    description,
    metadata,
    isDemo,
  });
}

export async function listActivities({
  ownerId,
  eventType,
  entityType,
  page = 1,
  limit = 20,
}) {
  const filter = { ownerId };
  if (eventType) filter.eventType = eventType;
  if (entityType) filter.entityType = entityType;

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ActivityLog.countDocuments(filter),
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
