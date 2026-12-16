import { z } from 'zod';
import { SERVICE_CATEGORIES, SERVICE_HEALTH_STATES } from '../models/Service.js';
import { validateAndNormalizeUrl } from '../utils/ssrf.js';

const safeUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid HTTP or HTTPS URL')
  .max(2048)
  .superRefine((val, ctx) => {
    try {
      validateAndNormalizeUrl(val);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err.message || 'URL is not allowed by security policy',
      });
    }
  });

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(100),
  description: z.string().trim().max(500).optional().default(''),
  url: safeUrlSchema,
  category: z.enum(SERVICE_CATEGORIES).default('api'),
  intervalSeconds: z.coerce.number().int().min(15).max(86400).default(60),
  timeoutMs: z.coerce.number().int().min(500).max(30000).default(5000),
  expectedStatus: z.coerce.number().int().min(100).max(599).default(200),
  latencyWarningMs: z.coerce.number().int().min(50).max(30000).default(1000),
  monitoringEnabled: z.boolean().default(true),
  isSimulated: z.boolean().optional().default(false),
  simulatedBehavior: z.enum(['healthy', 'degraded', 'down']).nullable().optional().default(null),
});

export const updateServiceSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    url: safeUrlSchema.optional(),
    category: z.enum(SERVICE_CATEGORIES).optional(),
    intervalSeconds: z.coerce.number().int().min(15).max(86400).optional(),
    timeoutMs: z.coerce.number().int().min(500).max(30000).optional(),
    expectedStatus: z.coerce.number().int().min(100).max(599).optional(),
    latencyWarningMs: z.coerce.number().int().min(50).max(30000).optional(),
    monitoringEnabled: z.boolean().optional(),
    isSimulated: z.boolean().optional(),
    simulatedBehavior: z.enum(['healthy', 'degraded', 'down']).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const toggleMonitoringSchema = z.object({
  monitoringEnabled: z.boolean(),
});

export const listServicesQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  health: z.enum(SERVICE_HEALTH_STATES).optional(),
  category: z.enum(SERVICE_CATEGORIES).optional(),
  sortBy: z.enum(['name', 'currentHealth', 'lastCheckedAt', 'lastLatencyMs', 'createdAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
