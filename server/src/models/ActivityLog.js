import mongoose from 'mongoose';
import { env } from '../config/env.js';

export const ACTIVITY_EVENT_TYPES = [
  'service.created',
  'service.updated',
  'service.deleted',
  'service.monitoring_toggled',
  'service.health_changed',
  'incident.created',
  'incident.acknowledged',
  'incident.updated',
  'incident.note_added',
  'incident.resolved',
];

const activityLogSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    eventType: {
      type: String,
      enum: ACTIVITY_EVENT_TYPES,
      required: true,
    },
    entityType: {
      type: String,
      enum: ['service', 'incident'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    entityName: {
      type: String,
      required: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      maxlength: 500,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: () => new Date(),
      required: true,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

activityLogSchema.index({ ownerId: 1, createdAt: -1 });
activityLogSchema.index({ ownerId: 1, eventType: 1, createdAt: -1 });
activityLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: env.ACTIVITY_LOG_RETENTION_DAYS * 24 * 60 * 60 }
);

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
