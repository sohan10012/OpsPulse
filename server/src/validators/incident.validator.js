import { z } from 'zod';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';
import { objectIdSchema } from './common.validator.js';

export const createIncidentSchema = z.object({
  serviceId: objectIdSchema,
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().max(2000).optional().default(''),
  severity: z.enum(INCIDENT_SEVERITIES).default('high'),
});

export const updateIncidentSchema = z
  .object({
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().max(2000).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addIncidentNoteSchema = z.object({
  message: z.string().trim().min(1, 'Note message is required').max(1000),
});

export const resolveIncidentSchema = z.object({
  resolutionNotes: z.string().trim().max(2000).optional().default(''),
});

export const listIncidentsQuerySchema = z.object({
  serviceId: objectIdSchema.optional(),
  severity: z.enum(INCIDENT_SEVERITIES).optional(),
  status: z.enum(INCIDENT_STATUSES).optional(),
  source: z.enum(['automatic', 'manual']).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
