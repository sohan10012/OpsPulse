import {
  acknowledgeIncident,
  addIncidentNote,
  createManualIncident,
  getIncidentById,
  listIncidents,
  resolveIncident,
  updateIncident,
} from '../services/incident.service.js';
import { asyncHandler } from '../utils/errors.js';

export const getIncidents = asyncHandler(async (req, res) => {
  const data = await listIncidents({ ownerId: req.user._id, ...req.validatedQuery });
  res.status(200).json({ success: true, data });
});

export const create = asyncHandler(async (req, res) => {
  const incident = await createManualIncident({
    ownerId: req.user._id,
    actorName: req.user.name,
    ...req.body,
  });
  res.status(201).json({ success: true, data: { incident } });
});

export const getById = asyncHandler(async (req, res) => {
  const incident = await getIncidentById(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { incident } });
});

export const update = asyncHandler(async (req, res) => {
  const incident = await updateIncident(req.user._id, req.params.id, req.user.name, req.body);
  res.status(200).json({ success: true, data: { incident } });
});

export const acknowledge = asyncHandler(async (req, res) => {
  const incident = await acknowledgeIncident(req.user._id, req.params.id, req.user.name);
  res.status(200).json({ success: true, data: { incident } });
});

export const addNote = asyncHandler(async (req, res) => {
  const incident = await addIncidentNote(
    req.user._id,
    req.params.id,
    req.user.name,
    req.body.message
  );
  res.status(200).json({ success: true, data: { incident } });
});

export const resolve = asyncHandler(async (req, res) => {
  const incident = await resolveIncident(
    req.user._id,
    req.params.id,
    req.user.name,
    req.body.resolutionNotes
  );
  res.status(200).json({ success: true, data: { incident } });
});
