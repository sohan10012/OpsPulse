import mongoose from 'mongoose';
import { env } from '../config/env.js';

export const CHECK_SOURCES = ['scheduled', 'manual', 'simulated'];

const healthCheckSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    latencyMs: {
      type: Number,
      required: true,
      min: 0,
    },
    success: {
      type: Boolean,
      required: true,
    },
    isDegraded: {
      type: Boolean,
      default: false,
    },
    errorType: {
      type: String,
      default: null,
      maxlength: 100,
    },
    errorMessage: {
      type: String,
      default: null,
      maxlength: 500,
    },
    source: {
      type: String,
      enum: CHECK_SOURCES,
      default: 'scheduled',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    checkedAt: {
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

// Historical & per-service analytics query indexes
healthCheckSchema.index({ ownerId: 1, serviceId: 1, checkedAt: -1 });
healthCheckSchema.index({ ownerId: 1, checkedAt: -1 });

// TTL index for automatic retention cleanup
healthCheckSchema.index(
  { checkedAt: 1 },
  { expireAfterSeconds: env.HEALTHCHECK_RETENTION_DAYS * 24 * 60 * 60 }
);

export const HealthCheck = mongoose.model('HealthCheck', healthCheckSchema);
