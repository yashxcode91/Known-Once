import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { getCsrfCookieOptions } from '../utils/cookies.js';
import { ForbiddenError } from '../utils/errors.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function issueCsrfToken(_req: Request, res: Response): string {
  const token = crypto.randomBytes(32).toString('hex');
  res.cookie(env.CSRF_COOKIE_NAME, token, getCsrfCookieOptions());
  return token;
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  // 1. Defense-in-depth Origin / Referer validation when browser headers are present
  const originHeader = req.get('origin');
  if (originHeader !== undefined) {
    if (originHeader === 'null' || originHeader !== env.CLIENT_ORIGIN) {
      next(new ForbiddenError('Request origin is not allowed', 'CSRF_INVALID_ORIGIN'));
      return;
    }
  } else {
    const refererHeader = req.get('referer');
    if (refererHeader !== undefined) {
      try {
        const refererOrigin = new URL(refererHeader).origin;
        if (refererOrigin !== env.CLIENT_ORIGIN) {
          next(new ForbiddenError('Request referer is not allowed', 'CSRF_INVALID_REFERER'));
          return;
        }
      } catch {
        next(new ForbiddenError('Invalid request referer header', 'CSRF_INVALID_REFERER'));
        return;
      }
    }
  }

  // 2. Double-submit CSRF token verification (cookie + X-CSRF-Token header)
  const cookieToken = req.cookies?.[env.CSRF_COOKIE_NAME] as string | undefined;
  const headerToken = req.headers['x-csrf-token'] as string | undefined;

  if (!cookieToken || !headerToken) {
    next(new ForbiddenError('Missing CSRF token', 'CSRF_TOKEN_MISSING'));
    return;
  }

  const cookieBuf = Buffer.from(cookieToken);
  const headerBuf = Buffer.from(headerToken);

  if (cookieBuf.length !== headerBuf.length || !crypto.timingSafeEqual(cookieBuf, headerBuf)) {
    next(new ForbiddenError('Invalid CSRF token', 'CSRF_TOKEN_INVALID'));
    return;
  }

  next();
}
