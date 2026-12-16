import { Router } from 'express';
import accountRoutes from './account.routes.js';
import activityRoutes from './activity.routes.js';
import authRoutes from './auth.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import incidentRoutes from './incident.routes.js';
import serviceRoutes from './service.routes.js';
import systemRoutes from './system.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/services', serviceRoutes);
router.use('/incidents', incidentRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/activity', activityRoutes);
router.use('/account', accountRoutes);
router.use('/', systemRoutes);

export default router;
