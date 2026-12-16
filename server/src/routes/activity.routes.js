import { Router } from 'express';
import { z } from 'zod';
import { getActivity } from '../controllers/activity.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { ACTIVITY_EVENT_TYPES } from '../models/ActivityLog.js';

const activityQuerySchema = z.object({
  eventType: z.enum(ACTIVITY_EVENT_TYPES).optional(),
  entityType: z.enum(['service', 'incident']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const router = Router();

router.use(requireAuth);
router.get('/', validate({ query: activityQuerySchema }), getActivity);

export default router;
