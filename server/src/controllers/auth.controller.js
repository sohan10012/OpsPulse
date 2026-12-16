import { env } from '../config/env.js';
import { getAuthCookieOptions, loginUser, registerUser } from '../services/auth.service.js';
import { asyncHandler } from '../utils/errors.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  res.status(201).json({ success: true, data: { user } });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
  res.status(200).json({ success: true, data: { user } });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(env.COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
  res.status(200).json({ success: true, data: { message: 'Logged out successfully' } });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user } });
});
