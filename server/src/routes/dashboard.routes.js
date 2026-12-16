import { Router } from 'express';
import { analytics, summary } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { timeRangeQuerySchema } from '../validators/common.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', validate({ query: timeRangeQuerySchema }), summary);
router.get('/analytics', validate({ query: timeRangeQuerySchema }), analytics);

export default router;
