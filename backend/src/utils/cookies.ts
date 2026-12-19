import type { CookieOptions } from 'express';
import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'dineflow_refresh';

// Shared options for setting and clearing the cross-site refresh cookie.
export const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? 'none' : 'lax',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
