import type { NextFunction, Request, Response } from 'express';
import type { LoginInput, RegisterInput } from '@student-wellbeing/shared';
import { env } from '../../config/env.js';
import { issueCsrfToken } from '../../middleware/csrf.js';
import {
  getAuthCookieOptions,
  getClearAuthCookieOptions,
  getClearOAuthStateCookieOptions,
  getOAuthStateCookieOptions,
  OAUTH_STATE_COOKIE_NAME,
} from '../../utils/cookies.js';
import type { OAuthProviderKey } from '../../utils/jwt.js';
import { getUserById, loginUser, registerUser } from './auth.service.js';
import {
  completeOAuthCallback,
  createOAuthAuthorizationRequest,
  OAuthFlowError,
} from './oauth.service.js';

export function getCsrfHandler(req: Request, res: Response): void {
  const csrfToken = issueCsrfToken(req, res);
  res.status(200).json({ csrfToken });
}

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await registerUser(req.body as RegisterInput);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { user, token } = await loginUser(req.body as LoginInput);
    res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export function logoutHandler(_req: Request, res: Response): void {
  res.clearCookie(env.COOKIE_NAME, getClearAuthCookieOptions());
  res.status(200).json({ message: 'Logged out successfully' });
}

export async function meHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await getUserById(req.user!.id);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

function asSingleQueryString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export function oauthStartHandler(provider: OAuthProviderKey) {
  return (_req: Request, res: Response): void => {
    try {
      const { authorizationUrl, stateToken } = createOAuthAuthorizationRequest(provider);
      res.cookie(OAUTH_STATE_COOKIE_NAME, stateToken, getOAuthStateCookieOptions());
      res.redirect(302, authorizationUrl);
    } catch (err) {
      const code = err instanceof OAuthFlowError ? err.errorCode : 'oauth_failed';
      res.redirect(302, `${env.CLIENT_ORIGIN}/login?error=${encodeURIComponent(code)}`);
    }
  };
}

export function oauthCallbackHandler(provider: OAuthProviderKey) {
  return async (req: Request, res: Response): Promise<void> => {
    const stateToken =
      typeof req.cookies?.[OAUTH_STATE_COOKIE_NAME] === 'string'
        ? (req.cookies[OAUTH_STATE_COOKIE_NAME] as string)
        : undefined;

    // Single-use state cookie: always clear on callback arrival before async token exchange
    res.clearCookie(OAUTH_STATE_COOKIE_NAME, getClearOAuthStateCookieOptions());

    try {
      const { token } = await completeOAuthCallback({
        provider,
        code: asSingleQueryString(req.query.code),
        queryState: asSingleQueryString(req.query.state),
        errorParam: asSingleQueryString(req.query.error),
        stateToken,
      });

      res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
      res.redirect(302, `${env.CLIENT_ORIGIN}/dashboard`);
    } catch (err) {
      if (!(err instanceof OAuthFlowError)) {
        console.error(`[OAuth ${provider} callback error]:`, err);
      }
      const code = err instanceof OAuthFlowError ? err.errorCode : 'oauth_failed';
      res.redirect(302, `${env.CLIENT_ORIGIN}/login?error=${encodeURIComponent(code)}`);
    }
  };
}
