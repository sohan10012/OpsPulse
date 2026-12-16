import { Router } from 'express';
import { patchPassword, patchProfile } from '../controllers/account.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updatePasswordSchema, updateProfileSchema } from '../validators/auth.validator.js';

const router = Router();

router.use(requireAuth);

router.patch('/profile', validate({ body: updateProfileSchema }), patchProfile);
router.patch('/password', validate({ body: updatePasswordSchema }), patchPassword);

export default router;
