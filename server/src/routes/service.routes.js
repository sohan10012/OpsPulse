import { Router } from 'express';
import {
  create,
  getAnalytics,
  getById,
  getChecks,
  getServices,
  manualCheck,
  remove,
  toggleMonitoring,
  update,
} from '../controllers/service.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { manualCheckRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  idParamSchema,
  paginationQuerySchema,
  timeRangeQuerySchema,
} from '../validators/common.validator.js';
import {
  createServiceSchema,
  listServicesQuerySchema,
  toggleMonitoringSchema,
  updateServiceSchema,
} from '../validators/service.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: listServicesQuerySchema }), getServices);
router.post('/', validate({ body: createServiceSchema }), create);
router.get('/:id', validate({ params: idParamSchema }), getById);
router.patch('/:id', validate({ params: idParamSchema, body: updateServiceSchema }), update);
router.delete('/:id', validate({ params: idParamSchema }), remove);
router.post('/:id/check', manualCheckRateLimiter, validate({ params: idParamSchema }), manualCheck);
router.patch(
  '/:id/monitoring',
  validate({ params: idParamSchema, body: toggleMonitoringSchema }),
  toggleMonitoring
);
router.get(
  '/:id/checks',
  validate({ params: idParamSchema, query: paginationQuerySchema }),
  getChecks
);
router.get(
  '/:id/analytics',
  validate({ params: idParamSchema, query: timeRangeQuerySchema }),
  getAnalytics
);

export default router;
