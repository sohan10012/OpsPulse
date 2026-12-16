import { updatePassword, updateProfile } from '../services/auth.service.js';
import { asyncHandler } from '../utils/errors.js';

export const patchProfile = asyncHandler(async (req, res) => {
  const user = await updateProfile(req.user._id, req.body);
  res.status(200).json({ success: true, data: { user } });
});

export const patchPassword = asyncHandler(async (req, res) => {
  await updatePassword(req.user._id, req.body);
  res.status(200).json({ success: true, data: { message: 'Password updated successfully' } });
});
