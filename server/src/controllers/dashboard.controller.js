import {
  getDashboardAnalytics,
  getDashboardSummary,
} from '../repositories/analytics.repository.js';
import { asyncHandler } from '../utils/errors.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await getDashboardSummary(req.user._id, req.validatedQuery.range);
  res.status(200).json({ success: true, data });
});

export const analytics = asyncHandler(async (req, res) => {
  const data = await getDashboardAnalytics(req.user._id, req.validatedQuery.range);
  res.status(200).json({ success: true, data });
});
