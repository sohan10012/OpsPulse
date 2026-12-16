import { listActivities } from '../services/activity.service.js';
import { asyncHandler } from '../utils/errors.js';

export const getActivity = asyncHandler(async (req, res) => {
  const data = await listActivities({ ownerId: req.user._id, ...req.validatedQuery });
  res.status(200).json({ success: true, data });
});
