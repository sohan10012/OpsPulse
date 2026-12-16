import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/errors.js';
import { recordActivity } from './activity.service.js';

const VALID_TRANSITIONS = {
  open: ['investigating', 'resolved'],
  investigating: ['open', 'resolved'],
  resolved: ['open', 'investigating'],
};

export function validateIncidentTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

export async function listIncidents({
  ownerId,
  serviceId,
  severity,
  status,
  source,
  from,
  to,
  page = 1,
  limit = 20,
}) {
  const filter = { ownerId };
  if (serviceId) filter.serviceId = serviceId;
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (source) filter.source = source;
  if (from || to) {
    filter.startedAt = {};
    if (from) filter.startedAt.$gte = new Date(from);
    if (to) filter.startedAt.$lte = new Date(to);
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate('serviceId', 'name url category currentHealth')
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter),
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

export async function getIncidentById(ownerId, incidentId) {
  const incident = await Incident.findOne({ _id: incidentId, ownerId })
    .populate('serviceId', 'name url category currentHealth')
    .lean();

  if (!incident) {
    throw new AppError('Incident not found', 404, 'NOT_FOUND');
  }
  return incident;
}

export async function createManualIncident({ ownerId, actorName, serviceId, title, description, severity }) {
  const service = await Service.findOne({ _id: serviceId, ownerId });
  if (!service) {
    throw new AppError('Associated service not found', 404, 'NOT_FOUND');
  }

  const incident = await Incident.create({
    ownerId,
    serviceId,
    title,
    description,
    severity,
    status: 'open',
    source: 'manual',
    startedAt: new Date(),
    timeline: [
      {
        type: 'created',
        message: `Manual incident opened: ${title}`,
        actorName: actorName || 'Operator',
        createdAt: new Date(),
      },
    ],
  });

  await recordActivity({
    ownerId,
    eventType: 'incident.created',
    entityType: 'incident',
    entityId: incident._id,
    entityName: incident.title,
    description: `Manual ${severity} incident opened for ${service.name}`,
    metadata: { serviceId: service._id, severity, source: 'manual' },
  });

  return incident.populate('serviceId', 'name url category currentHealth');
}

export async function createAutomaticIncident({ ownerId, service, reason }) {
  const existing = await Incident.findOne({
    ownerId,
    serviceId: service._id,
    source: 'automatic',
    status: { $in: ['open', 'investigating'] },
  });
  if (existing) {
    return existing;
  }

  try {
    const title = `${service.name} is down`;
    const incident = await Incident.create({
      ownerId,
      serviceId: service._id,
      title,
      description: reason || `Automatic outage detected after 3 consecutive failed health checks on ${service.url}.`,
      severity: 'critical',
      status: 'open',
      source: 'automatic',
      startedAt: new Date(),
      isDemo: service.isDemo || false,
      timeline: [
        {
          type: 'created',
          message: reason || 'Automatic outage detected after 3 consecutive failed checks',
          actorName: 'OpsPulse Monitor',
          createdAt: new Date(),
        },
      ],
    });

    await recordActivity({
      ownerId,
      eventType: 'incident.created',
      entityType: 'incident',
      entityId: incident._id,
      entityName: incident.title,
      description: `Automatic critical incident created for ${service.name}`,
      metadata: { serviceId: service._id, severity: 'critical', source: 'automatic' },
      isDemo: service.isDemo || false,
    });

    return incident;
  } catch (err) {
    // Handle race condition with partial unique index gracefully
    if (err.code === 11000) {
      return Incident.findOne({
        ownerId,
        serviceId: service._id,
        source: 'automatic',
        status: { $in: ['open', 'investigating'] },
      });
    }
    throw err;
  }
}

export async function resolveAutomaticIncidentForService({ ownerId, service }) {
  const activeIncident = await Incident.findOne({
    ownerId,
    serviceId: service._id,
    source: 'automatic',
    status: { $in: ['open', 'investigating'] },
  });

  if (!activeIncident) return null;

  const now = new Date();
  activeIncident.status = 'resolved';
  activeIncident.resolvedAt = now;
  activeIncident.resolutionNotes =
    activeIncident.resolutionNotes || 'Automatically resolved after service recovered.';
  activeIncident.timeline.push({
    type: 'resolved',
    message: `Service ${service.name} recovered; incident automatically resolved.`,
    actorName: 'OpsPulse Monitor',
    createdAt: now,
  });

  await activeIncident.save();

  await recordActivity({
    ownerId,
    eventType: 'incident.resolved',
    entityType: 'incident',
    entityId: activeIncident._id,
    entityName: activeIncident.title,
    description: `Automatic incident resolved upon recovery of ${service.name}`,
    metadata: { serviceId: service._id, automatic: true },
    isDemo: service.isDemo || false,
  });

  return activeIncident;
}

export async function acknowledgeIncident(ownerId, incidentId, actorName) {
  const incident = await Incident.findOne({ _id: incidentId, ownerId });
  if (!incident) {
    throw new AppError('Incident not found', 404, 'NOT_FOUND');
  }

  if (incident.status === 'resolved') {
    throw new AppError('Cannot acknowledge a resolved incident', 400, 'INVALID_STATE_TRANSITION');
  }

  if (incident.acknowledgedAt && incident.status === 'investigating') {
    return incident.populate('serviceId', 'name url category currentHealth');
  }

  const now = new Date();
  if (!incident.acknowledgedAt) {
    incident.acknowledgedAt = now;
  }
  if (incident.status === 'open') {
    incident.status = 'investigating';
  }
  incident.timeline.push({
    type: 'acknowledged',
    message: 'Incident acknowledged and moved to investigating',
    actorName: actorName || 'Operator',
    createdAt: now,
  });

  await incident.save();

  await recordActivity({
    ownerId,
    eventType: 'incident.acknowledged',
    entityType: 'incident',
    entityId: incident._id,
    entityName: incident.title,
    description: `Incident "${incident.title}" acknowledged`,
  });

  return incident.populate('serviceId', 'name url category currentHealth');
}

export async function updateIncident(ownerId, incidentId, actorName, updates) {
  const incident = await Incident.findOne({ _id: incidentId, ownerId });
  if (!incident) {
    throw new AppError('Incident not found', 404, 'NOT_FOUND');
  }

  const now = new Date();

  if (updates.status && updates.status !== incident.status) {
    if (!validateIncidentTransition(incident.status, updates.status)) {
      throw new AppError(
        `Invalid status transition from ${incident.status} to ${updates.status}`,
        400,
        'INVALID_STATE_TRANSITION'
      );
    }

    const prevStatus = incident.status;
    incident.status = updates.status;

    if (updates.status === 'resolved') {
      incident.resolvedAt = now;
    } else if (prevStatus === 'resolved') {
      incident.resolvedAt = null;
      if (updates.status === 'open') {
        incident.acknowledgedAt = null;
      }
    }

    if (updates.status === 'investigating' && !incident.acknowledgedAt) {
      incident.acknowledgedAt = now;
    }

    incident.timeline.push({
      type: 'status_changed',
      message: `Status changed from ${prevStatus} to ${updates.status}`,
      actorName: actorName || 'Operator',
      createdAt: now,
    });
  }

  if (updates.severity && updates.severity !== incident.severity) {
    const prevSeverity = incident.severity;
    incident.severity = updates.severity;
    incident.timeline.push({
      type: 'severity_changed',
      message: `Severity changed from ${prevSeverity} to ${updates.severity}`,
      actorName: actorName || 'Operator',
      createdAt: now,
    });
  }

  if (updates.title !== undefined) incident.title = updates.title;
  if (updates.description !== undefined) incident.description = updates.description;

  await incident.save();

  await recordActivity({
    ownerId,
    eventType: 'incident.updated',
    entityType: 'incident',
    entityId: incident._id,
    entityName: incident.title,
    description: `Incident "${incident.title}" updated`,
    metadata: updates,
  });

  return incident.populate('serviceId', 'name url category currentHealth');
}

export async function addIncidentNote(ownerId, incidentId, actorName, message) {
  const incident = await Incident.findOne({ _id: incidentId, ownerId });
  if (!incident) {
    throw new AppError('Incident not found', 404, 'NOT_FOUND');
  }

  incident.timeline.push({
    type: 'note',
    message,
    actorName: actorName || 'Operator',
    createdAt: new Date(),
  });

  await incident.save();

  await recordActivity({
    ownerId,
    eventType: 'incident.note_added',
    entityType: 'incident',
    entityId: incident._id,
    entityName: incident.title,
    description: `Investigation note added to "${incident.title}"`,
  });

  return incident.populate('serviceId', 'name url category currentHealth');
}

export async function resolveIncident(ownerId, incidentId, actorName, resolutionNotes = '') {
  const incident = await Incident.findOne({ _id: incidentId, ownerId });
  if (!incident) {
    throw new AppError('Incident not found', 404, 'NOT_FOUND');
  }

  if (incident.status === 'resolved') {
    throw new AppError('Incident is already resolved', 400, 'INVALID_STATE_TRANSITION');
  }

  const now = new Date();
  incident.status = 'resolved';
  incident.resolvedAt = now;
  if (resolutionNotes) {
    incident.resolutionNotes = resolutionNotes;
  }
  incident.timeline.push({
    type: 'resolved',
    message: resolutionNotes ? `Resolved: ${resolutionNotes}` : 'Incident marked as resolved',
    actorName: actorName || 'Operator',
    createdAt: now,
  });

  await incident.save();

  await recordActivity({
    ownerId,
    eventType: 'incident.resolved',
    entityType: 'incident',
    entityId: incident._id,
    entityName: incident.title,
    description: `Incident "${incident.title}" resolved`,
  });

  return incident.populate('serviceId', 'name url category currentHealth');
}
