import { Router } from 'express';
import {
  acknowledge,
  addNote,
  create,
  getById,
  getIncidents,
  resolve,
  update,
} from '../controllers/incident.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  addIncidentNoteSchema,
  createIncidentSchema,
  listIncidentsQuerySchema,
  resolveIncidentSchema,
  updateIncidentSchema,
} from '../validators/incident.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: listIncidentsQuerySchema }), getIncidents);
router.post('/', validate({ body: createIncidentSchema }), create);
router.get('/:id', validate({ params: idParamSchema }), getById);
router.patch('/:id', validate({ params: idParamSchema, body: updateIncidentSchema }), update);
router.post('/:id/acknowledge', validate({ params: idParamSchema }), acknowledge);
router.post('/:id/notes', validate({ params: idParamSchema, body: addIncidentNoteSchema }), addNote);
router.post('/:id/resolve', validate({ params: idParamSchema, body: resolveIncidentSchema }), resolve);

export default router;
