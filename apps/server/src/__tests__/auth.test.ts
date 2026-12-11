import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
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
  passwordHash: string;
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

const users = new Map<string, MockUser>();

vi.mock('../config/prisma.js', () => ({
  prisma: {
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
      create: vi.fn(async ({ data }: { data: any }) => {
        const id = `user_${users.size + 1}`;
        const now = new Date();
        const created: MockUser = {
          id,
          fullName: data.fullName,
          email: data.email,
          username: data.username ?? null,
          passwordHash: data.passwordHash,
          role: data.role ?? 'STUDENT',
          isActive: true,
          emailVerified: false,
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
        return created;
      }),
    },
  },
}));

const { createApp } = await import('../app.js');
const app = createApp();

async function getCsrfAgent() {
  const agent = request.agent(app);
  const res = await agent.get('/api/auth/csrf');
  const csrfToken = res.body.csrfToken as string;
  return { agent, csrfToken };
}

describe('Auth, RBAC, and Security API', () => {
  beforeEach(() => {
    users.clear();
  });

  it('registers student, strips injected role, normalizes email, and rejects duplicates', async () => {
    const { agent, csrfToken } = await getCsrfAgent();

    const res = await agent
      .post('/api/auth/register')
      .set('Origin', 'http://localhost:5173')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: '  Alex Student  ',
        email: '  Alex@University.EDU  ',
        username: 'Alex_Student',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        role: 'ADMIN', // Mass-assignment attempt must be stripped
      });

    expect(res.status).toBe(201);
    expect(res.body.user.fullName).toBe('Alex Student');
    expect(res.body.user.email).toBe('alex@university.edu');
    expect(res.body.user.username).toBe('alex_student');
    expect(res.body.user.role).toBe('STUDENT');
    expect(res.body.user.passwordHash).toBeUndefined();

    const dupEmail = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Alex Duplicate',
        email: 'alex@university.edu',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    expect(dupEmail.status).toBe(409);
    expect(dupEmail.body.error.code).toBe('EMAIL_EXISTS');

    const dupUsername = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Another User',
        email: 'another@university.edu',
        username: 'alex_student',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    expect(dupUsername.status).toBe(409);
    expect(dupUsername.body.error.code).toBe('USERNAME_EXISTS');
  });

  it('rejects invalid email, weak password, and >72 UTF-8 byte passwords', async () => {
    const { agent, csrfToken } = await getCsrfAgent();

    const badEmail = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Test User',
        email: 'not-an-email',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    expect(badEmail.status).toBe(400);

    const weakPass = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Test User',
        email: 'test@university.edu',
        password: 'short',
        confirmPassword: 'short',
      });
    expect(weakPass.status).toBe(400);

    // 25 4-byte emojis = length 50 (<=72 UTF-16 chars) but 100 UTF-8 bytes (>72 bcrypt limit)
    const emojiPassword = '🔐'.repeat(25);
    const overByteLimit = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Test User',
        email: 'emoji@university.edu',
        password: emojiPassword,
        confirmPassword: emojiPassword,
      });
    expect(overByteLimit.status).toBe(400);
  });

  it('logs in with HTTP-only cookie, validates /me tokens, and clears cookie on logout', async () => {
    const { agent, csrfToken } = await getCsrfAgent();

    await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Sam Student',
        email: 'sam@university.edu',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });

    // Missing / wrong credentials return uniform error
    const badLogin = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'sam@university.edu', password: 'WrongPassword' });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    const unknownLogin = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'missing@university.edu', password: 'WrongPassword' });
    expect(unknownLogin.status).toBe(401);
    expect(unknownLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'sam@university.edu', password: 'Password123!' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('sam@university.edu');
    const rawCookies = loginRes.headers['set-cookie'];
    const cookies = Array.isArray(rawCookies) ? rawCookies : rawCookies ? [rawCookies] : [];
    const setCookieHeader = cookies.find((c) => c.startsWith('student_wellbeing_token='));
    expect(setCookieHeader).toContain('HttpOnly');
    expect(setCookieHeader).toContain('SameSite=Lax');

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('sam@university.edu');

    // Missing, tampered, expired, and deleted-user cookies on /me
    const noCookie = await request(app).get('/api/auth/me');
    expect(noCookie.status).toBe(401);
    expect(noCookie.body.error.code).toBe('UNAUTHORIZED');

    const tamperedCookie = await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'student_wellbeing_token=tampered.jwt.token');
    expect(tamperedCookie.status).toBe(401);
    expect(tamperedCookie.body.error.code).toBe('INVALID_TOKEN');

    const expiredJwt = jwt.sign({ sub: 'user_1', role: 'STUDENT' }, process.env.JWT_SECRET!, {
      algorithm: 'HS256',
      expiresIn: -10,
    });
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `student_wellbeing_token=${expiredJwt}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error.code).toBe('TOKEN_EXPIRED');

    // Logout clears cookie
    const logoutRes = await agent.post('/api/auth/logout').set('X-CSRF-Token', csrfToken);
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);

    // Deleted / deactivated user cookie is rejected immediately
    await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'sam@university.edu', password: 'Password123!' });
    users.clear();
    const deletedUserMe = await agent.get('/api/auth/me');
    expect(deletedUserMe.status).toBe(401);
    expect(deletedUserMe.body.error.code).toBe('UNAUTHORIZED');
  });

  it('enforces RBAC for student, support staff, and admin routes', async () => {
    const { agent, csrfToken } = await getCsrfAgent();

    await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Role User',
        email: 'role@university.edu',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });

    await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'role@university.edu', password: 'Password123!' });

    // Student can access student route, not staff or admin
    expect((await agent.get('/api/student/overview')).status).toBe(200);
    expect((await agent.get('/api/staff/overview')).status).toBe(403);
    expect((await agent.get('/api/admin/overview')).status).toBe(403);

    // Promote to SUPPORT_STAFF
    const user = Array.from(users.values())[0]!;
    user.role = 'SUPPORT_STAFF';
    expect((await agent.get('/api/staff/overview')).status).toBe(200);
    expect((await agent.get('/api/admin/overview')).status).toBe(403);

    // Promote to ADMIN
    user.role = 'ADMIN';
    expect((await agent.get('/api/admin/overview')).status).toBe(200);
  });

  it('blocks CSRF attacks, cross-origin/null/spoofed referers, malformed JSON, and unknown routes', async () => {
    const { agent, csrfToken } = await getCsrfAgent();

    const missingCsrf = await request(app).post('/api/auth/login').send({
      email: 'sam@university.edu',
      password: 'Password123!',
    });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe('CSRF_TOKEN_MISSING');

    const mismatchedCsrf = await agent
      .post('/api/auth/logout')
      .set('X-CSRF-Token', 'wrong-csrf-token');
    expect(mismatchedCsrf.status).toBe(403);
    expect(mismatchedCsrf.body.error.code).toBe('CSRF_TOKEN_INVALID');

    const evilOrigin = await agent
      .post('/api/auth/logout')
      .set('Origin', 'http://evil-site.com')
      .set('X-CSRF-Token', csrfToken);
    expect(evilOrigin.status).toBe(403);
    expect(evilOrigin.body.error.code).toBe('CSRF_INVALID_ORIGIN');

    const nullOrigin = await agent
      .post('/api/auth/logout')
      .set('Origin', 'null')
      .set('X-CSRF-Token', csrfToken);
    expect(nullOrigin.status).toBe(403);
    expect(nullOrigin.body.error.code).toBe('CSRF_INVALID_ORIGIN');

    const spoofedReferer = await agent
      .post('/api/auth/logout')
      .set('Referer', 'http://localhost:5173.evil.com/attack')
      .set('X-CSRF-Token', csrfToken);
    expect(spoofedReferer.status).toBe(403);
    expect(spoofedReferer.body.error.code).toBe('CSRF_INVALID_REFERER');

    const badJson = await agent
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .set('X-CSRF-Token', csrfToken)
      .send('{invalid-json');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error.code).toBe('INVALID_JSON');

    const unknownRoute = await request(app).get('/api/does-not-exist');
    expect(unknownRoute.status).toBe(404);
    expect(unknownRoute.body.error.code).toBe('NOT_FOUND');
  });

  it('enforces rate limiting on authentication endpoints', async () => {
    const { agent, csrfToken } = await getCsrfAgent();

    let hitRateLimit = false;
    for (let i = 0; i < 30; i++) {
      const res = await agent
        .post('/api/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'sam@university.edu', password: 'WrongPassword' });
      if (res.status === 429) {
        expect(res.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
        hitRateLimit = true;
        break;
      }
    }

    expect(hitRateLimit).toBe(true);
  });
});
