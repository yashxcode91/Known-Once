import type { CookieOptions } from 'express';
import { env } from '../config/env.js';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
export const OAUTH_STATE_COOKIE_NAME = 'student_wellbeing_oauth_state';
export const OAUTH_STATE_TTL_SECONDS = 10 * 60;

export function getAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    maxAge: FIFTEEN_MINUTES_MS,
  };
}

export function getClearAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
}

export function getOAuthStateCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/auth',
    maxAge: OAUTH_STATE_TTL_SECONDS * 1000,
  };
}

export function getClearOAuthStateCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/api/auth',
  };
}

export function getCsrfCookieOptions(): CookieOptions {
  return {
    httpOnly: false, // Must be readable by frontend JS to send in X-CSRF-Token header
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}
