import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['critical', 'high', 'medium', 'low'];
export const INCIDENT_STATUSES = ['open', 'investigating', 'resolved'];
export const INCIDENT_SOURCES = ['automatic', 'manual'];

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['created', 'acknowledged', 'status_changed', 'severity_changed', 'note', 'resolved'],
      required: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    actorName: {
      type: String,
      default: 'System',
      maxlength: 100,
    },
    createdAt: {
      type: Date,
      default: () => new Date(),
    },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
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
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Incident title must be at least 3 characters'],
      maxlength: [200, 'Incident title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      default: 'high',
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'open',
    },
    source: {
      type: String,
      enum: INCIDENT_SOURCES,
      default: 'manual',
    },
    startedAt: {
      type: Date,
      default: () => new Date(),
      required: true,
    },
    acknowledgedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution notes cannot exceed 2000 characters'],
      default: '',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    timeline: {
      type: [timelineEntrySchema],
      default: [],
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

incidentSchema.index({ ownerId: 1, status: 1, startedAt: -1 });
incidentSchema.index({ ownerId: 1, serviceId: 1, startedAt: -1 });

// Prevent duplicate active automatically generated incidents for the same service
incidentSchema.index(
  { serviceId: 1, source: 1 },
  {
    unique: true,
    partialFilterExpression: {
      source: 'automatic',
      status: { $in: ['open', 'investigating'] },
    },
  }
);

export const Incident = mongoose.model('Incident', incidentSchema);
