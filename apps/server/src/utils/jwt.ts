import jwt, { type JwtPayload as BaseJwtPayload, type SignOptions } from 'jsonwebtoken';
import { ALL_ROLES, type Role } from '@student-wellbeing/shared';
import { env } from '../config/env.js';
import { OAUTH_STATE_TTL_SECONDS } from './cookies.js';

export type OAuthProviderKey = 'google';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export interface OAuthStatePayload {
  purpose: 'oauth_state';
  provider: OAuthProviderKey;
  state: string;
  codeVerifier?: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const signOptions: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_SECRET, signOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as BaseJwtPayload;

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    decoded.sub.length === 0 ||
    !ALL_ROLES.includes(decoded.role as Role)
  ) {
    throw new jwt.JsonWebTokenError('Malformed JWT payload claims');
  }

  return {
    sub: decoded.sub,
    role: decoded.role as Role,
  };
}

export function signOAuthStateToken(payload: Omit<OAuthStatePayload, 'purpose'>): string {
  return jwt.sign(
    {
      purpose: 'oauth_state',
      ...payload,
    },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: OAUTH_STATE_TTL_SECONDS,
    },
  );
}

export function verifyOAuthStateToken(token: string): OAuthStatePayload {
  const decoded = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  }) as BaseJwtPayload;

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    decoded.purpose !== 'oauth_state' ||
    decoded.provider !== 'google' ||
    typeof decoded.state !== 'string' ||
    decoded.state.length < 16 ||
    (decoded.codeVerifier !== undefined && typeof decoded.codeVerifier !== 'string')
  ) {
    throw new jwt.JsonWebTokenError('Malformed OAuth state token');
  }

  return {
    purpose: 'oauth_state',
    provider: decoded.provider,
    state: decoded.state,
    ...(decoded.codeVerifier ? { codeVerifier: decoded.codeVerifier } : {}),
  };
}
