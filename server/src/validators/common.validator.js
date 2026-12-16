import mongoose from 'mongoose';
import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: 'Invalid resource identifier',
  });

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export const timeRangeQuerySchema = z.object({
  range: z.enum(['24h', '7d', '30d']).default('24h'),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
