import crypto from 'node:crypto';
import { AuthProvider, Prisma } from '@prisma/client';
import { DEFAULT_REGISTRATION_ROLE, type Role, type SafeUser } from '@student-wellbeing/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import {
  type OAuthProviderKey,
  signAccessToken,
  signOAuthStateToken,
  verifyOAuthStateToken,
} from '../../utils/jwt.js';
import { toSafeUser } from './auth.service.js';

export type OAuthErrorCode =
  | 'oauth_not_configured'
  | 'oauth_denied'
  | 'oauth_invalid_state'
  | 'oauth_unverified_email'
  | 'oauth_failed';

export class OAuthFlowError extends Error {
  public readonly errorCode: OAuthErrorCode;

  constructor(errorCode: OAuthErrorCode, message: string) {
    super(message);
    this.errorCode = errorCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

interface ProviderConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

interface NormalizedOAuthProfile {
  provider: AuthProvider;
  providerAccountId: string;
  email: string;
  fullName: string;
  usernameHint: string;
  avatarUrl?: string;
}

export interface OAuthCallbackInput {
  provider: OAuthProviderKey;
  code?: string;
  queryState?: string;
  errorParam?: string;
  stateToken?: string;
}

const FETCH_TIMEOUT_MS = 10_000;

function getProviderConfig(_provider: OAuthProviderKey): ProviderConfig | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI?.trim() || `${env.CLIENT_ORIGIN}/api/auth/google/callback`;
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret, redirectUri };
}

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function sanitizeUsernameHint(hint: string): string {
  const cleaned = hint
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '_')
    .replace(/^[_.-]+|[_.-]+$/g, '')
    .slice(0, 14);

  if (cleaned.length >= 3) {
    return cleaned;
  }
  return `user_${crypto.randomBytes(2).toString('hex')}`;
}

async function generateUniqueUsername(
  tx: Prisma.TransactionClient,
  hint: string,
): Promise<string> {
  const base = sanitizeUsernameHint(hint);
  const existingBase = await tx.user.findUnique({
    where: { username: base },
    select: { id: true },
  });
  if (!existingBase) return base;

  for (let i = 0; i < 10; i++) {
    const suffix = crypto.randomBytes(2).toString('hex');
    const candidate = `${base.slice(0, 20)}_${suffix}`;
    const existing = await tx.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }

  return `student_${crypto.randomBytes(4).toString('hex')}`;
}

export function createOAuthAuthorizationRequest(provider: OAuthProviderKey): {
  authorizationUrl: string;
  stateToken: string;
} {
  const config = getProviderConfig(provider);
  if (!config) {
    throw new OAuthFlowError(
      'oauth_not_configured',
      `${provider} OAuth credentials are not configured`,
    );
  }

  const state = crypto.randomBytes(24).toString('base64url');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  const stateToken = signOAuthStateToken({
    provider: 'google',
    state,
    codeVerifier,
  });

  return {
    authorizationUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    stateToken,
  };
}

async function fetchGoogleProfile(
  code: string,
  codeVerifier: string,
  config: ProviderConfig,
): Promise<NormalizedOAuthProfile> {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: codeVerifier,
    }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!tokenRes.ok) {
    throw new OAuthFlowError('oauth_failed', 'Failed to exchange Google authorization code');
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new OAuthFlowError('oauth_failed', 'Google token response missing access_token');
  }

  const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!userInfoRes.ok) {
    throw new OAuthFlowError('oauth_failed', 'Failed to fetch Google user profile');
  }

  const profile = (await userInfoRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (!profile.sub || !profile.email) {
    throw new OAuthFlowError('oauth_failed', 'Google profile missing required identifiers');
  }

  if (profile.email_verified !== true) {
    throw new OAuthFlowError('oauth_unverified_email', 'Google account email must be verified');
  }

  const normalizedEmail = profile.email.trim().toLowerCase();
  const hint = normalizedEmail.split('@')[0] || profile.name || 'google_user';

  return {
    provider: AuthProvider.GOOGLE,
    providerAccountId: profile.sub,
    email: normalizedEmail,
    fullName: profile.name?.trim() || hint,
    usernameHint: hint,
    ...(typeof profile.picture === 'string' && profile.picture.length > 0
      ? { avatarUrl: profile.picture }
      : {}),
  };
}

async function resolveOAuthUser(
  profile: NormalizedOAuthProfile,
): Promise<{ user: SafeUser; token: string }> {
  const dbUser = await prisma.$transaction(async (tx) => {
    const existingAccount = await tx.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      },
      include: { user: { include: { studentProfile: true } } },
    });

    if (existingAccount) {
      if (!existingAccount.user.avatarUrl && profile.avatarUrl) {
        return tx.user.update({
          where: { id: existingAccount.user.id },
          data: { avatarUrl: profile.avatarUrl },
          include: { studentProfile: true },
        });
      }
      return existingAccount.user;
    }

    const existingUserByEmail = await tx.user.findUnique({
      where: { email: profile.email },
      include: { studentProfile: true },
    });

    if (existingUserByEmail) {
      await tx.account.create({
        data: {
          userId: existingUserByEmail.id,
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      });

      const userUpdates: { avatarUrl?: string; emailVerified?: boolean } = {};
      if (!existingUserByEmail.avatarUrl && profile.avatarUrl) {
        userUpdates.avatarUrl = profile.avatarUrl;
      }
      if (!existingUserByEmail.emailVerified) {
        userUpdates.emailVerified = true;
      }

      if (Object.keys(userUpdates).length > 0) {
        return tx.user.update({
          where: { id: existingUserByEmail.id },
          data: userUpdates,
          include: { studentProfile: true },
        });
      }
      return existingUserByEmail;
    }

    const username = await generateUniqueUsername(tx, profile.usernameHint);
    return tx.user.create({
      data: {
        fullName: profile.fullName,
        email: profile.email,
        username,
        passwordHash: null,
        avatarUrl: profile.avatarUrl ?? null,
        emailVerified: true,
        role: DEFAULT_REGISTRATION_ROLE,
        studentProfile: {
          create: {},
        },
        accounts: {
          create: {
            provider: profile.provider,
            providerAccountId: profile.providerAccountId,
          },
        },
      },
      include: { studentProfile: true },
    });
  });

  if (!dbUser.isActive) {
    throw new OAuthFlowError('oauth_denied', 'Account is deactivated');
  }

  const token = signAccessToken({ sub: dbUser.id, role: dbUser.role as Role });
  return { user: toSafeUser(dbUser), token };
}

export async function completeOAuthCallback(
  input: OAuthCallbackInput,
): Promise<{ user: SafeUser; token: string }> {
  const config = getProviderConfig(input.provider);
  if (!config) {
    throw new OAuthFlowError(
      'oauth_not_configured',
      `${input.provider} OAuth credentials are not configured`,
    );
  }

  if (input.errorParam) {
    throw new OAuthFlowError('oauth_denied', `OAuth provider returned error: ${input.errorParam}`);
  }

  if (!input.stateToken || !input.queryState) {
    throw new OAuthFlowError('oauth_invalid_state', 'Missing OAuth CSRF state verification token');
  }

  let verifiedState;
  try {
    verifiedState = verifyOAuthStateToken(input.stateToken);
  } catch {
    throw new OAuthFlowError('oauth_invalid_state', 'Invalid or expired OAuth state cookie');
  }

  if (
    verifiedState.provider !== input.provider ||
    !timingSafeEqualString(input.queryState, verifiedState.state)
  ) {
    throw new OAuthFlowError('oauth_invalid_state', 'OAuth state mismatch detected');
  }

  if (!input.code) {
    throw new OAuthFlowError('oauth_failed', 'Missing authorization code in OAuth callback');
  }

  if (!verifiedState.codeVerifier) {
    throw new OAuthFlowError(
      'oauth_invalid_state',
      'Missing PKCE code_verifier for Google callback',
    );
  }

  const profile = await fetchGoogleProfile(input.code, verifiedState.codeVerifier, config);
  return resolveOAuthUser(profile);
}
