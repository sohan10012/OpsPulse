import { getServiceAnalytics } from '../repositories/analytics.repository.js';
import {
  createService,
  deleteService,
  getServiceById,
  listServiceChecks,
  listServices,
  toggleServiceMonitoring,
  triggerManualCheck,
  updateService,
} from '../services/service.service.js';
import { asyncHandler } from '../utils/errors.js';

export const getServices = asyncHandler(async (req, res) => {
  const data = await listServices({ ownerId: req.user._id, ...req.validatedQuery });
  res.status(200).json({ success: true, data });
});

export const create = asyncHandler(async (req, res) => {
  const service = await createService(req.user._id, req.body);
  res.status(201).json({ success: true, data: { service } });
});

export const getById = asyncHandler(async (req, res) => {
  const service = await getServiceById(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { service } });
});

export const update = asyncHandler(async (req, res) => {
  const service = await updateService(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { service } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await deleteService(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: result });
});

export const manualCheck = asyncHandler(async (req, res) => {
  const result = await triggerManualCheck(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: result });
});

export const toggleMonitoring = asyncHandler(async (req, res) => {
  const service = await toggleServiceMonitoring(
    req.user._id,
    req.params.id,
    req.body.monitoringEnabled
  );
  res.status(200).json({ success: true, data: { service } });
});

export const getChecks = asyncHandler(async (req, res) => {
  const data = await listServiceChecks(req.user._id, req.params.id, req.validatedQuery);
  res.status(200).json({ success: true, data });
});

export const getAnalytics = asyncHandler(async (req, res) => {
  await getServiceById(req.user._id, req.params.id);
  const analytics = await getServiceAnalytics(
    req.user._id,
    req.params.id,
    req.validatedQuery.range
  );
  res.status(200).json({ success: true, data: analytics });
});
