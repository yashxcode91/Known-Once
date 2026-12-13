import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://wellbeing:wellbeing_dev_pass@localhost:5432/student_wellbeing';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.COOKIE_NAME = 'student_wellbeing_token';
process.env.CSRF_COOKIE_NAME = 'XSRF-TOKEN';

type MockUser = {
  id: string;
  fullName: string;
  email: string;
  username: string | null;
  passwordHash: string | null;
  avatarUrl: string | null;
  role: 'STUDENT' | 'SUPPORT_STAFF' | 'ADMIN';
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  studentProfile: {
    id: string;
    studentIdentifier: string | null;
    department: string | null;
    yearOfStudy: number | null;
  } | null;
};

type MockAccount = {
  id: string;
  userId: string;
  provider: 'GOOGLE';
  providerAccountId: string;
  createdAt: Date;
  updatedAt: Date;
};

const users = new Map<string, MockUser>();
const accounts = new Map<string, MockAccount>();

const txClient = {
  account: {
    findUnique: vi.fn(
      async ({
        where,
        include,
      }: {
        where: { provider_providerAccountId?: { provider: string; providerAccountId: string } };
        include?: { user?: boolean | { include?: { studentProfile?: boolean } } };
      }) => {
        const key = where.provider_providerAccountId;
        if (!key) return null;
        for (const acc of accounts.values()) {
          if (acc.provider === key.provider && acc.providerAccountId === key.providerAccountId) {
            const user = users.get(acc.userId);
            return include?.user ? { ...acc, user } : acc;
          }
        }
        return null;
      },
    ),
    create: vi.fn(async ({ data }: { data: any }) => {
      const id = `acc_${accounts.size + 1}`;
      const now = new Date();
      const created: MockAccount = {
        id,
        userId: data.userId,
        provider: data.provider,
        providerAccountId: data.providerAccountId,
        createdAt: now,
        updatedAt: now,
      };
      accounts.set(id, created);
      return created;
    }),
  },
  user: {
    findUnique: vi.fn(
      async ({ where }: { where: { id?: string; email?: string; username?: string } }) => {
        for (const u of users.values()) {
          if (where.id && u.id === where.id) return u;
          if (where.email && u.email === where.email) return u;
          if (where.username && u.username === where.username) return u;
        }
        return null;
      },
    ),
    update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
      const existing = users.get(where.id);
      if (!existing) throw new Error('User not found');
      const updated = { ...existing, ...data, updatedAt: new Date() };
      users.set(where.id, updated);
      return updated;
    }),
    create: vi.fn(async ({ data }: { data: any }) => {
      const id = `user_${users.size + 1}`;
      const now = new Date();
      const created: MockUser = {
        id,
        fullName: data.fullName,
        email: data.email,
        username: data.username ?? null,
        passwordHash: data.passwordHash ?? null,
        avatarUrl: data.avatarUrl ?? null,
        role: data.role ?? 'STUDENT',
        isActive: true,
        emailVerified: data.emailVerified ?? false,
        createdAt: now,
        updatedAt: now,
        studentProfile: data.studentProfile
          ? {
              id: `profile_${users.size + 1}`,
              studentIdentifier: null,
              department: null,
              yearOfStudy: null,
            }
          : null,
      };
      users.set(id, created);

      if (data.accounts?.create) {
        const accId = `acc_${accounts.size + 1}`;
        accounts.set(accId, {
          id: accId,
          userId: id,
          provider: data.accounts.create.provider,
          providerAccountId: data.accounts.create.providerAccountId,
          createdAt: now,
          updatedAt: now,
        });
      }

      return created;
    }),
  },
};

vi.mock('../config/prisma.js', () => ({
  prisma: {
    ...txClient,
    $transaction: vi.fn(async (fn: (tx: typeof txClient) => Promise<any>) => fn(txClient)),
  },
}));

const { createApp } = await import('../app.js');
const { sanitizeUsernameHint } = await import('../modules/auth/oauth.service.js');
const { OAUTH_STATE_COOKIE_NAME } = await import('../utils/cookies.js');
const app = createApp();

const originalFetch = globalThis.fetch;

describe('Google PKCE S256 OAuth 2.0', () => {
  beforeEach(() => {
    users.clear();
    accounts.clear();
    process.env.GOOGLE_CLIENT_ID = 'google-test-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'google-test-client-secret';
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('sanitizes provider handles into valid usernames', () => {
    expect(sanitizeUsernameHint('Alice.Smith+dev')).toBe('alice.smith_de');
    expect(sanitizeUsernameHint('a')).toMatch(/^user_[a-f0-9]{4}$/);
  });

  it('redirects cleanly when Google OAuth is not configured', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    const res = await request(app).get('/api/auth/google');
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('http://localhost:5173/login?error=oauth_not_configured');
  });

  it('initiates Google OAuth with PKCE S256 + HttpOnly state cookie and rejects tampered/reused state', async () => {
    const agent = request.agent(app);
    const startRes = await agent.get('/api/auth/google');
    expect(startRes.status).toBe(302);

    const redirectUrl = new URL(startRes.headers.location);
    expect(redirectUrl.origin).toBe('https://accounts.google.com');
    expect(redirectUrl.searchParams.get('code_challenge_method')).toBe('S256');
    expect(redirectUrl.searchParams.get('code_challenge')).toBeTruthy();

    const state = redirectUrl.searchParams.get('state');
    expect(state).toBeTruthy();

    const rawCookies = startRes.headers['set-cookie'];
    const cookies = Array.isArray(rawCookies) ? rawCookies : rawCookies ? [rawCookies] : [];
    expect(cookies[0]).toContain(`${OAUTH_STATE_COOKIE_NAME}=`);
    expect(cookies[0]).toContain('HttpOnly');
    expect(cookies[0]).toContain('SameSite=Lax');

    // Tampered state must fail and clear state cookie
    const mismatch = await agent
      .get('/api/auth/google/callback')
      .query({ code: 'auth-code-123', state: 'tampered-state-value' });
    expect(mismatch.status).toBe(302);
    expect(mismatch.headers.location).toBe('http://localhost:5173/login?error=oauth_invalid_state');

    // Reusing cleared state cookie even with original state must fail
    const replay = await agent
      .get('/api/auth/google/callback')
      .query({ code: 'auth-code-123', state });
    expect(replay.status).toBe(302);
    expect(replay.headers.location).toBe('http://localhost:5173/login?error=oauth_invalid_state');
  });

  it('completes Google callback, creates User + Account, and reuses idempotently', async () => {
    globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
      const href = url.toString();
      if (href.includes('oauth2.googleapis.com/token')) {
        return new Response(JSON.stringify({ access_token: 'google-access-token' }), { status: 200 });
      }
      if (href.includes('openidconnect.googleapis.com/v1/userinfo')) {
        return new Response(
          JSON.stringify({
            sub: 'google-sub-123',
            email: 'Google.Student@University.edu',
            email_verified: true,
            name: 'Google Student',
            picture: 'https://example.com/avatar.png',
          }),
          { status: 200 },
        );
      }
      throw new Error(`Unexpected fetch URL: ${href}`);
    }) as typeof fetch;

    const agent = request.agent(app);
    const start1 = await agent.get('/api/auth/google');
    const state1 = new URL(start1.headers.location).searchParams.get('state')!;

    const cb1 = await agent
      .get('/api/auth/google/callback')
      .query({ code: 'google-code-1', state: state1 });
    expect(cb1.status).toBe(302);
    expect(cb1.headers.location).toBe('http://localhost:5173/dashboard');

    const me1 = await agent.get('/api/auth/me');
    expect(me1.status).toBe(200);
    expect(me1.body.user.email).toBe('google.student@university.edu');
    expect(me1.body.user.role).toBe('STUDENT');
    const firstUserId = me1.body.user.id;

    // Second login reuses exact same user ID
    const start2 = await agent.get('/api/auth/google');
    const state2 = new URL(start2.headers.location).searchParams.get('state')!;
    const cb2 = await agent
      .get('/api/auth/google/callback')
      .query({ code: 'google-code-2', state: state2 });
    expect(cb2.status).toBe(302);

    const me2 = await agent.get('/api/auth/me');
    expect(me2.body.user.id).toBe(firstUserId);
    expect(users.size).toBe(1);
    expect(accounts.size).toBe(1);
  });

  it('rejects unverified Google email without creating a user row', async () => {
    globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
      const href = url.toString();
      if (href.includes('oauth2.googleapis.com/token')) {
        return new Response(JSON.stringify({ access_token: 'google-access-token' }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          sub: 'google-sub-unverified',
          email: 'unverified@university.edu',
          email_verified: false,
          name: 'Unverified User',
        }),
        { status: 200 },
      );
    }) as typeof fetch;

    const agent = request.agent(app);
    const start = await agent.get('/api/auth/google');
    const state = new URL(start.headers.location).searchParams.get('state')!;

    const cb = await agent
      .get('/api/auth/google/callback')
      .query({ code: 'google-code', state });
    expect(cb.status).toBe(302);
    expect(cb.headers.location).toBe('http://localhost:5173/login?error=oauth_unverified_email');
    expect(users.size).toBe(0);
  });

  it('links verified Google email to an existing local user and preserves local login', async () => {
    const agent = request.agent(app);
    const csrfRes = await agent.get('/api/auth/csrf');
    const csrfToken = csrfRes.body.csrfToken as string;

    await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Local Student',
        email: 'local.student@university.edu',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });

    globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
      const href = url.toString();
      if (href.includes('oauth2.googleapis.com/token')) {
        return new Response(JSON.stringify({ access_token: 'google-access-token' }), { status: 200 });
      }
      if (href.includes('openidconnect.googleapis.com/v1/userinfo')) {
        return new Response(
          JSON.stringify({
            sub: 'google-sub-linked',
            email: 'local.student@university.edu',
            email_verified: true,
            name: 'Local Student',
            picture: 'https://example.com/linked-avatar.png',
          }),
          { status: 200 },
        );
      }
      throw new Error(`Unexpected fetch URL: ${href}`);
    }) as typeof fetch;

    const start = await agent.get('/api/auth/google');
    const state = new URL(start.headers.location).searchParams.get('state')!;

    const cb = await agent
      .get('/api/auth/google/callback')
      .query({ code: 'google-code-link', state });
    expect(cb.status).toBe(302);
    expect(cb.headers.location).toBe('http://localhost:5173/dashboard');
    expect(users.size).toBe(1);
    expect(accounts.size).toBe(1);

    // Local password login still works after Google account linking and reflects verified email
    const localLogin = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'local.student@university.edu', password: 'Password123!' });
    expect(localLogin.status).toBe(200);
    expect(localLogin.body.user.emailVerified).toBe(true);
  });
});
