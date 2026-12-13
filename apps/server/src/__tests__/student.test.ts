import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://wellbeing:wellbeing_dev_pass@localhost:5432/student_wellbeing';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.COOKIE_NAME = 'student_wellbeing_token';
process.env.CSRF_COOKIE_NAME = 'XSRF-TOKEN';

type MockProfile = {
  id: string;
  studentIdentifier: string | null;
  department: string | null;
  yearOfStudy: number | null;
};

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
  studentProfile: MockProfile | null;
};

type MockSupportRequest = {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: string;
  serviceId: string | null;
  urgency: string;
  preferredContact: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

type MockAppointment = {
  id: string;
  userId: string;
  serviceId: string;
  serviceName: string;
  scheduledAt: Date;
  mode: string;
  notes: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

const users = new Map<string, MockUser>();
const supportRequests = new Map<string, MockSupportRequest>();
const appointments = new Map<string, MockAppointment>();
const supportServices = new Map<string, any>();

function findUser(where: { id?: string; email?: string; username?: string }): MockUser | null {
  for (const u of users.values()) {
    if (where.id && u.id === where.id) return u;
    if (where.email && u.email === where.email) return u;
    if (where.username && u.username === where.username) return u;
  }
  return null;
}

vi.mock('../config/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(
        async ({ where }: { where: { id?: string; email?: string; username?: string } }) =>
          findUser(where),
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
                id: `profile_${id}`,
                studentIdentifier: null,
                department: null,
                yearOfStudy: null,
              }
            : null,
        };
        users.set(id, created);
        return created;
      }),
      update: vi.fn(
        async ({ where, data }: { where: { id: string }; data: any }) => {
          const user = users.get(where.id)!;
          if (data.fullName !== undefined) user.fullName = data.fullName;
          if (data.username !== undefined) user.username = data.username;
          const upsert = data.studentProfile?.upsert;
          if (upsert) {
            if (!user.studentProfile) {
              user.studentProfile = {
                id: `profile_${user.id}`,
                studentIdentifier: upsert.create?.studentIdentifier ?? null,
                department: upsert.create?.department ?? null,
                yearOfStudy: upsert.create?.yearOfStudy ?? null,
              };
            } else {
              if (upsert.update.studentIdentifier !== undefined) {
                user.studentProfile.studentIdentifier = upsert.update.studentIdentifier;
              }
              if (upsert.update.department !== undefined) {
                user.studentProfile.department = upsert.update.department;
              }
              if (upsert.update.yearOfStudy !== undefined) {
                user.studentProfile.yearOfStudy = upsert.update.yearOfStudy;
              }
            }
          }
          user.updatedAt = new Date();
          return user;
        },
      ),
    },
    supportRequest: {
      count: vi.fn(async ({ where }: { where: any }) => {
        let n = 0;
        for (const r of supportRequests.values()) {
          if (where.userId && r.userId !== where.userId) continue;
          if (where.status?.in && !where.status.in.includes(r.status)) continue;
          if (where.status && typeof where.status === 'string' && r.status !== where.status) continue;
          n++;
        }
        return n;
      }),
      findMany: vi.fn(async ({ where, orderBy, take }: { where?: any; orderBy?: any; take?: number }) => {
        let rows = Array.from(supportRequests.values());
        if (where?.userId) rows = rows.filter((r) => r.userId === where.userId);
        if (orderBy?.createdAt === 'desc') rows.sort((a, b) => +b.createdAt - +a.createdAt);
        if (orderBy?.createdAt === 'asc') rows.sort((a, b) => +a.createdAt - +b.createdAt);
        return take ? rows.slice(0, take) : rows;
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const id = `request_${supportRequests.size + 1}`;
        const now = new Date();
        const row: MockSupportRequest = { id, ...data, createdAt: now, updatedAt: now };
        supportRequests.set(id, row);
        return row;
      }),
      findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) => {
        const row = supportRequests.get(where.id);
        return row && row.userId === where.userId ? row : null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const row = supportRequests.get(where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      }),
    },
    appointment: {
      findMany: vi.fn(
        async ({ where, orderBy, take }: { where?: any; orderBy?: any; take?: number }) => {
          let rows = Array.from(appointments.values());
          if (where?.userId) rows = rows.filter((a) => a.userId === where.userId);
          if (where?.status) rows = rows.filter((a) => a.status === where.status);
          if (where?.scheduledAt?.gte) {
            rows = rows.filter((a) => +a.scheduledAt >= +where.scheduledAt.gte);
          }
          if (orderBy?.scheduledAt === 'asc') rows.sort((a, b) => +a.scheduledAt - +b.scheduledAt);
          if (orderBy?.scheduledAt === 'desc') rows.sort((a, b) => +b.scheduledAt - +a.scheduledAt);
          return take ? rows.slice(0, take) : rows;
        },
      ),
      create: vi.fn(async ({ data }: { data: any }) => {
        const id = `appointment_${appointments.size + 1}`;
        const now = new Date();
        const row: MockAppointment = { id, ...data, createdAt: now, updatedAt: now };
        appointments.set(id, row);
        return row;
      }),
      findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) => {
        const row = appointments.get(where.id);
        return row && row.userId === where.userId ? row : null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const row = appointments.get(where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      }),
    },
    supportService: {
      upsert: vi.fn(async ({ where, create }: { where: { slug: string }; create: any }) => {
        const existing = supportServices.get(where.slug);
        if (existing) return existing;
        const row = {
          id: `svc_${where.slug}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...create,
        };
        supportServices.set(where.slug, row);
        return row;
      }),
      findMany: vi.fn(async ({ where }: { where?: any } = {}) => {
        let rows = Array.from(supportServices.values());
        if (where?.isActive !== undefined) rows = rows.filter((r) => r.isActive === where.isActive);
        return rows;
      }),
      findUnique: vi.fn(async ({ where }: { where: { slug: string } }) => {
        return supportServices.get(where.slug) ?? null;
      }),
    },
    department: {
      findFirst: vi.fn(async () => null),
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

async function registerAndLogin(email: string, fullName = 'Portal Student') {
  const { agent, csrfToken } = await getCsrfAgent();
  const registerRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', csrfToken)
    .send({
      fullName,
      email,
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
  expect(registerRes.status).toBe(201);
  const loginRes = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', csrfToken)
    .send({ email, password: 'Password123!' });
  expect(loginRes.status).toBe(200);
  return { agent, csrfToken };
}

describe('Student portal API', () => {
  beforeEach(() => {
    users.clear();
    supportRequests.clear();
    appointments.clear();
    supportServices.clear();
  });

  it('requires authentication for portal, directory, and resources', async () => {
    expect((await request(app).get('/api/student/portal')).status).toBe(401);
    expect((await request(app).get('/api/student/directory')).status).toBe(401);
    expect((await request(app).get('/api/student/resources')).status).toBe(401);
    expect((await request(app).get('/api/student/support-requests')).status).toBe(401);
    expect((await request(app).get('/api/student/appointments')).status).toBe(401);
  });

  it('returns an empty portal overview and keeps the legacy overview working', async () => {
    const { agent } = await registerAndLogin('portal@university.edu');

    const portal = await agent.get('/api/student/portal');
    expect(portal.status).toBe(200);
    expect(portal.body.counts).toEqual({
      activeSupportCircles: 0,
      openHelpRequests: 0,
      upcomingAppointments: 0,
    });
    expect(portal.body.profile.completed).toBe(false);
    expect(portal.body.services.length).toBeGreaterThan(0);

    const legacy = await agent.get('/api/student/overview');
    expect(legacy.status).toBe(200);
    expect(legacy.body.scope).toBe('student');
  });

  it('updates the student profile and reflects completion in the overview', async () => {
    const { agent, csrfToken } = await registerAndLogin('profile@university.edu');

    const update = await agent
      .put('/api/student/profile')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Updated Name',
        department: 'Computer Science',
        yearOfStudy: 2,
        studentIdentifier: 'STU-2026-001',
      });
    expect(update.status).toBe(200);
    expect(update.body.user.fullName).toBe('Updated Name');
    expect(update.body.studentProfile.department).toBe('Computer Science');
    expect(update.body.studentProfile.yearOfStudy).toBe(2);

    const me = await agent.get('/api/auth/me');
    expect(me.body.user.studentProfile.department).toBe('Computer Science');

    const portal = await agent.get('/api/student/portal');
    expect(portal.body.profile.completed).toBe(true);
    expect(portal.body.profile.department).toBe('Computer Science');

    // Clearing optional fields sets them to null and updates completion
    const cleared = await agent
      .put('/api/student/profile')
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Updated Name',
        department: null,
        studentIdentifier: '',
        yearOfStudy: null,
      });
    expect(cleared.status).toBe(200);
    expect(cleared.body.studentProfile.department).toBeNull();
    expect(cleared.body.studentProfile.studentIdentifier).toBeNull();
    expect(cleared.body.studentProfile.yearOfStudy).toBeNull();

    const portalAfterClear = await agent.get('/api/student/portal');
    expect(portalAfterClear.body.profile.completed).toBe(false);
  });

  it('creates, lists, and cancels support requests with ownership checks', async () => {
    const { agent, csrfToken } = await registerAndLogin('requests@university.edu', 'Request Owner');

    const created = await agent
      .post('/api/student/support-requests')
      .set('X-CSRF-Token', csrfToken)
      .send({
        title: 'Feeling overwhelmed',
        description: 'I need help managing stress during coursework.',
        category: 'MENTAL_WELLBEING',
        serviceId: 'counselling-desk',
        urgency: 'HIGH',
      });
    expect(created.status).toBe(201);
    expect(created.body.request.status).toBe('OPEN');
    expect(created.body.request.serviceName).toBe('Counselling desk');
    const requestId = created.body.request.id as string;

    const invalid = await agent
      .post('/api/student/support-requests')
      .set('X-CSRF-Token', csrfToken)
      .send({ title: 'Hi', description: 'short', category: 'MENTAL_WELLBEING', urgency: 'NORMAL' });
    expect(invalid.status).toBe(400);

    const list = await agent.get('/api/student/support-requests');
    expect(list.status).toBe(200);
    expect(list.body.requests).toHaveLength(1);

    const portalAfterCreate = await agent.get('/api/student/portal');
    expect(portalAfterCreate.body.counts.openHelpRequests).toBe(1);
    expect(portalAfterCreate.body.counts.activeSupportCircles).toBe(1);

    // Empty select values from the web form ("No preference") must be accepted as unset
    const emptyOptionalFields = await agent
      .post('/api/student/support-requests')
      .set('X-CSRF-Token', csrfToken)
      .send({
        title: 'Empty optional fields',
        description: 'No service or contact preference selected in the form.',
        category: 'ACADEMIC',
        serviceId: '',
        urgency: 'NORMAL',
        preferredContact: '',
      });
    expect(emptyOptionalFields.status).toBe(201);
    expect(emptyOptionalFields.body.request.preferredContact).toBeNull();

    // Another student cannot cancel this request
    const { agent: otherAgent, csrfToken: otherCsrf } = await registerAndLogin(
      'other@university.edu',
      'Other Student',
    );
    const stolenCancel = await otherAgent
      .post(`/api/student/support-requests/${requestId}/cancel`)
      .set('X-CSRF-Token', otherCsrf);
    expect(stolenCancel.status).toBe(404);

    const cancelled = await agent
      .post(`/api/student/support-requests/${requestId}/cancel`)
      .set('X-CSRF-Token', csrfToken);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.request.status).toBe('CANCELLED');

    const cancelAgain = await agent
      .post(`/api/student/support-requests/${requestId}/cancel`)
      .set('X-CSRF-Token', csrfToken);
    expect(cancelAgain.status).toBe(400);
  });

  it('books, lists, and cancels appointments and rejects past or unknown-service bookings', async () => {
    const { agent, csrfToken } = await registerAndLogin('appointments@university.edu');

    const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const created = await agent
      .post('/api/student/appointments')
      .set('X-CSRF-Token', csrfToken)
      .send({ serviceId: 'counselling-desk', scheduledAt: future, mode: 'VIDEO', notes: 'First visit' });
    expect(created.status).toBe(201);
    expect(created.body.appointment.status).toBe('SCHEDULED');
    expect(created.body.appointment.serviceName).toBe('Counselling desk');
    const appointmentId = created.body.appointment.id as string;

    const past = await agent
      .post('/api/student/appointments')
      .set('X-CSRF-Token', csrfToken)
      .send({
        serviceId: 'peer-guidance',
        scheduledAt: new Date(Date.now() - 60_000).toISOString(),
        mode: 'IN_PERSON',
      });
    expect(past.status).toBe(400);

    const unknownService = await agent
      .post('/api/student/appointments')
      .set('X-CSRF-Token', csrfToken)
      .send({ serviceId: 'not-a-service', scheduledAt: future, mode: 'IN_PERSON' });
    expect(unknownService.status).toBe(400);
    expect(unknownService.body.error.code).toBe('SERVICE_NOT_FOUND');

    const list = await agent.get('/api/student/appointments');
    expect(list.status).toBe(200);
    expect(list.body.appointments).toHaveLength(1);

    const portal = await agent.get('/api/student/portal');
    expect(portal.body.counts.upcomingAppointments).toBe(1);
    expect(portal.body.upcomingAppointments[0].serviceName).toBe('Counselling desk');

    const cancelled = await agent
      .post(`/api/student/appointments/${appointmentId}/cancel`)
      .set('X-CSRF-Token', csrfToken);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.appointment.status).toBe('CANCELLED');

    const cancelAgain = await agent
      .post(`/api/student/appointments/${appointmentId}/cancel`)
      .set('X-CSRF-Token', csrfToken);
    expect(cancelAgain.status).toBe(400);
  });

  it('serves the support directory and guidance resources to students', async () => {
    const { agent } = await registerAndLogin('directory@university.edu');

    const directory = await agent.get('/api/student/directory');
    expect(directory.status).toBe(200);
    expect(directory.body.services.length).toBeGreaterThan(0);
    expect(directory.body.services.some((s: { id: string }) => s.id === 'counselling-desk')).toBe(true);

    const resources = await agent.get('/api/student/resources');
    expect(resources.status).toBe(200);
    expect(resources.body.resources.length).toBeGreaterThan(0);
    expect(resources.body.resources[0].body.length).toBeGreaterThan(0);
  });
});
