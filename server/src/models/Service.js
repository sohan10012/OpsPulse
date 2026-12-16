import mongoose from 'mongoose';

export const SERVICE_CATEGORIES = [
  'api',
  'web',
  'database',
  'auth',
  'payment',
  'worker',
  'integration',
  'other',
];

export const SERVICE_HEALTH_STATES = [
  'operational',
  'degraded',
  'down',
  'paused',
  'unknown',
];

const serviceSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Service name must be at least 2 characters'],
      maxlength: [100, 'Service name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    url: {
      type: String,
      required: [true, 'Endpoint URL is required'],
      trim: true,
      maxlength: [2048, 'URL cannot exceed 2048 characters'],
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      default: 'api',
    },
    intervalSeconds: {
      type: Number,
      required: true,
      min: [15, 'Monitoring interval must be at least 15 seconds'],
      max: [86400, 'Monitoring interval cannot exceed 86400 seconds'],
      default: 60,
    },
    timeoutMs: {
      type: Number,
      required: true,
      min: [500, 'Timeout must be at least 500 ms'],
      max: [30000, 'Timeout cannot exceed 30000 ms'],
      default: 5000,
    },
    expectedStatus: {
      type: Number,
      required: true,
      min: [100, 'Expected HTTP status must be between 100 and 599'],
      max: [599, 'Expected HTTP status must be between 100 and 599'],
      default: 200,
    },
    latencyWarningMs: {
      type: Number,
      required: true,
      min: [50, 'Latency warning threshold must be at least 50 ms'],
      max: [30000, 'Latency warning threshold cannot exceed 30000 ms'],
      default: 1000,
    },
    monitoringEnabled: {
      type: Boolean,
      default: true,
    },
    currentHealth: {
      type: String,
      enum: SERVICE_HEALTH_STATES,
      default: 'unknown',
    },
    consecutiveFailures: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    nextCheckAt: {
      type: Date,
      default: () => new Date(),
    },
    lastLatencyMs: {
      type: Number,
      default: null,
    },
    lastStatusCode: {
      type: Number,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
    },
    isSimulated: {
      type: Boolean,
      default: false,
    },
    simulatedBehavior: {
      type: String,
      enum: ['healthy', 'degraded', 'down', null],
      default: null,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes for ownership queries and scheduler due-service polling
serviceSchema.index({ ownerId: 1, name: 1 });
serviceSchema.index({ ownerId: 1, currentHealth: 1 });
serviceSchema.index({ monitoringEnabled: 1, nextCheckAt: 1 });

export const Service = mongoose.model('Service', serviceSchema);
