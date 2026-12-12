import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { Prisma } from '@prisma/client';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://wellbeing:wellbeing_dev_pass@localhost:5432/student_wellbeing';
process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-characters-long';
process.env.COOKIE_NAME = 'student_wellbeing_token';
process.env.CSRF_COOKIE_NAME = 'XSRF-TOKEN';

type MockProfile = {
  id: string;
  userId: string;
  studentIdentifier: string | null;
  department: string | null;
  yearOfStudy: number | null;
  departmentId: string | null;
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
  departmentId: string | null;
  createdAt: Date;
  updatedAt: Date;
  studentProfile: MockProfile | null;
};

type MockDepartment = {
  id: string;
  name: string;
  code: string;
  category: string | null;
  description: string | null;
  location: string | null;
  leadName: string | null;
  capacityPercent: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const users = new Map<string, MockUser>();
const supportRequests = new Map<string, any>();
const appointments = new Map<string, any>();
const departments = new Map<string, MockDepartment>();
const supportServices = new Map<string, any>();

function uniqueError(field: string) {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '6.19.3',
    meta: { target: [field] },
  });
}

function findUser(where: { id?: string; email?: string; username?: string }): MockUser | null {
  for (const u of users.values()) {
    if (where.id && u.id === where.id) return u;
    if (where.email && u.email === where.email) return u;
    if (where.username && u.username === where.username) return u;
  }
  return null;
}

function withRelations(user: MockUser) {
  return {
    ...user,
    department: user.departmentId ? (departments.get(user.departmentId) ?? null) : null,
  };
}

function withUser(row: any) {
  const user = users.get(row.userId);
  return { ...row, user: user ? { ...user, department: null } : null };
}

function matchesUserWhere(user: MockUser, where: any): boolean {
  if (!where) return true;
  if (where.role && user.role !== where.role) return false;
  if (where.isActive !== undefined && user.isActive !== where.isActive) return false;
  if (where.departmentId === null && user.departmentId !== null) return false;
  if (where.departmentId?.not === null && user.departmentId === null) return false;
  if (typeof where.departmentId === 'string' && user.departmentId !== where.departmentId) return false;
  return true;
}

function matchesRequestWhere(row: any, where: any): boolean {
  if (!where) return true;
  if (where.userId && row.userId !== where.userId) return false;
  if (where.category && row.category !== where.category) return false;
  if (where.serviceId && row.serviceId !== where.serviceId) return false;
  if (where.status?.in && !where.status.in.includes(row.status)) return false;
  if (typeof where.status === 'string' && row.status !== where.status) return false;
  return true;
}

vi.mock('../config/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(async ({ where }: { where: any }) => {
        const user = findUser(where);
        return user ? withRelations(user) : null;
      }),
      findMany: vi.fn(async ({ take }: { take?: number } = {}) => {
        const rows = Array.from(users.values()).map(withRelations);
        return take ? rows.slice(0, take) : rows;
      }),
      count: vi.fn(async ({ where }: { where?: any } = {}) => {
        return Array.from(users.values()).filter((u) => matchesUserWhere(u, where)).length;
      }),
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
          departmentId: null,
          createdAt: now,
          updatedAt: now,
          studentProfile: data.studentProfile
            ? {
                id: `profile_${id}`,
                userId: id,
                studentIdentifier: null,
                department: null,
                yearOfStudy: null,
                departmentId: null,
              }
            : null,
        };
        users.set(id, created);
        return withRelations(created);
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const user = users.get(where.id)!;
        if (data.fullName !== undefined) user.fullName = data.fullName;
        if (data.username !== undefined) user.username = data.username;
        if (data.role !== undefined) user.role = data.role;
        if (data.isActive !== undefined) user.isActive = data.isActive;
        const upsert = data.studentProfile?.upsert;
        if (upsert) {
          if (!user.studentProfile) {
            user.studentProfile = {
              id: `profile_${user.id}`,
              userId: user.id,
              studentIdentifier: upsert.create?.studentIdentifier ?? null,
              department: upsert.create?.department ?? null,
              yearOfStudy: upsert.create?.yearOfStudy ?? null,
              departmentId: upsert.create?.departmentId ?? null,
            };
          } else {
            if (upsert.update.studentIdentifier !== undefined) {
              user.studentProfile.studentIdentifier = upsert.update.studentIdentifier;
            }
            if (upsert.update.department !== undefined) {
              user.studentProfile.department = upsert.update.department;
            }
            if (upsert.update.departmentId !== undefined) {
              user.studentProfile.departmentId = upsert.update.departmentId;
            }
            if (upsert.update.yearOfStudy !== undefined) {
              user.studentProfile.yearOfStudy = upsert.update.yearOfStudy;
            }
          }
        }
        user.updatedAt = new Date();
        return withRelations(user);
      }),
    },
    studentProfile: {
      count: vi.fn(async ({ where }: { where?: any } = {}) => {
        const profiles = Array.from(users.values())
          .map((u) => u.studentProfile)
          .filter(Boolean) as MockProfile[];
        return profiles.filter((p) => {
          if (!where) return true;
          if (where.departmentId === null) return p.departmentId === null;
          if (where.departmentId?.not === null) return p.departmentId !== null;
          if (typeof where.departmentId === 'string') return p.departmentId === where.departmentId;
          return true;
        }).length;
      }),
      findMany: vi.fn(async () => {
        return Array.from(users.values())
          .map((u) => u.studentProfile)
          .filter(Boolean) as MockProfile[];
      }),
    },
    supportRequest: {
      count: vi.fn(async ({ where }: { where?: any } = {}) => {
        return Array.from(supportRequests.values()).filter((r) => matchesRequestWhere(r, where)).length;
      }),
      findMany: vi.fn(async ({ where, take, include }: { where?: any; take?: number; include?: any } = {}) => {
        let rows = Array.from(supportRequests.values()).filter((r) => matchesRequestWhere(r, where));
        rows.sort((a, b) => +b.createdAt - +a.createdAt);
        if (take) rows = rows.slice(0, take);
        return include?.user ? rows.map(withUser) : rows;
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const id = `request_${supportRequests.size + 1}`;
        const now = new Date();
        const row: any = { id, resolvedAt: null, ...data, createdAt: now, updatedAt: now };
        supportRequests.set(id, row);
        return row;
      }),
      findFirst: vi.fn(async ({ where }: { where: { id: string; userId: string } }) => {
        const row = supportRequests.get(where.id);
        return row && row.userId === where.userId ? withUser(row) : null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const row = supportRequests.get(where.id);
        return row ? withUser(row) : null;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const row = supportRequests.get(where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return withUser(row);
      }),
    },
    appointment: {
      count: vi.fn(async ({ where }: { where?: any } = {}) => {
        return Array.from(appointments.values()).filter((a) => {
          if (where?.serviceId && a.serviceId !== where.serviceId) return false;
          if (where?.userId && a.userId !== where.userId) return false;
          if (where?.status && a.status !== where.status) return false;
          return true;
        }).length;
      }),
      findMany: vi.fn(async ({ where, take }: { where?: any; take?: number } = {}) => {
        let rows = Array.from(appointments.values());
        if (where?.userId) rows = rows.filter((a) => a.userId === where.userId);
        if (where?.status) rows = rows.filter((a) => a.status === where.status);
        rows.sort((a, b) => +a.scheduledAt - +b.scheduledAt);
        return take ? rows.slice(0, take) : rows;
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        const id = `appointment_${appointments.size + 1}`;
        const now = new Date();
        const row: any = { id, ...data, createdAt: now, updatedAt: now };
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
    department: {
      findMany: vi.fn(async () => Array.from(departments.values())),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        return departments.get(where.id) ?? null;
      }),
      findFirst: vi.fn(async ({ where }: { where: any }) => {
        const wanted = String(where?.name?.equals ?? '').toLowerCase();
        for (const dept of departments.values()) {
          if (dept.name.toLowerCase() === wanted) return dept;
        }
        return null;
      }),
      create: vi.fn(async ({ data }: { data: any }) => {
        for (const dept of departments.values()) {
          if (dept.name === data.name) throw uniqueError('name');
          if (dept.code === data.code) throw uniqueError('code');
        }
        const id = `dept_${departments.size + 1}`;
        const now = new Date();
        const row: MockDepartment = { id, ...data, createdAt: now, updatedAt: now };
        departments.set(id, row);
        return row;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: any }) => {
        const row = departments.get(where.id)!;
        for (const dept of departments.values()) {
          if (dept.id === row.id) continue;
          if (data.name !== undefined && dept.name === data.name) throw uniqueError('name');
          if (data.code !== undefined && dept.code === data.code) throw uniqueError('code');
        }
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      }),
      count: vi.fn(async ({ where }: { where?: any } = {}) => {
        return Array.from(departments.values()).filter((d) => {
          if (where?.isActive !== undefined) return d.isActive === where.isActive;
          return true;
        }).length;
      }),
    },
    supportService: {
      upsert: vi.fn(async ({ where, create }: { where: { slug: string }; create: any }) => {
        const existing = supportServices.get(where.slug);
        if (existing) return existing;
        const row = { id: `svc_${where.slug}`, createdAt: new Date(), updatedAt: new Date(), ...create };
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
      create: vi.fn(async ({ data }: { data: any }) => {
        const row = {
          id: `svc_${data.slug}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        supportServices.set(data.slug, row);
        return row;
      }),
      update: vi.fn(async ({ where, data }: { where: { slug: string }; data: any }) => {
        const row = supportServices.get(where.slug)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      }),
      delete: vi.fn(async ({ where }: { where: { slug: string } }) => {
        const row = supportServices.get(where.slug)!;
        supportServices.delete(where.slug);
        return row;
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

async function registerAndLogin(email: string, fullName = 'Admin Test User', role?: 'ADMIN') {
  const { agent, csrfToken } = await getCsrfAgent();
  const registerRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', csrfToken)
    .send({ fullName, email, password: 'Password123!', confirmPassword: 'Password123!' });
  expect(registerRes.status).toBe(201);
  if (role === 'ADMIN') {
    const user = Array.from(users.values()).find((u) => u.email === email)!;
    user.role = 'ADMIN';
  }
  const loginRes = await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', csrfToken)
    .send({ email, password: 'Password123!' });
  expect(loginRes.status).toBe(200);
  return { agent, csrfToken, userId: loginRes.body.user.id as string };
}

describe('Admin portal API', () => {
  beforeEach(() => {
    users.clear();
    supportRequests.clear();
    appointments.clear();
    departments.clear();
    supportServices.clear();
  });

  it('requires an administrator for admin endpoints', async () => {
    expect((await request(app).get('/api/admin/departments')).status).toBe(401);

    const student = await registerAndLogin('student@university.edu', 'Plain Student');
    expect((await student.agent.get('/api/admin/departments')).status).toBe(403);
    expect((await student.agent.get('/api/admin/reports')).status).toBe(403);

    const admin = await registerAndLogin('admin@university.edu', 'Root Admin', 'ADMIN');
    expect((await admin.agent.get('/api/admin/departments')).status).toBe(200);
  });

  it('manages departments with real linked-student counts', async () => {
    const admin = await registerAndLogin('dept-admin@university.edu', 'Dept Admin', 'ADMIN');

    const created = await admin.agent
      .post('/api/admin/departments')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ name: 'Computer Science', code: 'cs', category: 'ACADEMIC', capacityPercent: 40 });
    expect(created.status).toBe(201);
    expect(created.body.department.code).toBe('CS');
    const deptId = created.body.department.id as string;

    const duplicate = await admin.agent
      .post('/api/admin/departments')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ name: 'Other Dept', code: 'CS', capacityPercent: 10 });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('DEPARTMENT_CODE_EXISTS');

    // Student links themselves to the department by (case-insensitive) name
    const student = await registerAndLogin('dept-student@university.edu', 'Linked Student');
    const profileUpdate = await student.agent
      .put('/api/student/profile')
      .set('X-CSRF-Token', student.csrfToken)
      .send({ department: 'computer science', yearOfStudy: 2, studentIdentifier: 'STU-1' });
    expect(profileUpdate.status).toBe(200);

    const list = await admin.agent.get('/api/admin/departments');
    expect(list.status).toBe(200);
    const dept = list.body.departments.find((d: any) => d.id === deptId);
    expect(dept.stats.students).toBe(1);
    expect(list.body.summary.assignedStudents).toBe(1);

    const updated = await admin.agent
      .put(`/api/admin/departments/${deptId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ capacityPercent: 75 });
    expect(updated.status).toBe(200);
    expect(updated.body.department.capacityPercent).toBe(75);

    const deactivated = await admin.agent
      .delete(`/api/admin/departments/${deptId}`)
      .set('X-CSRF-Token', admin.csrfToken);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.department.isActive).toBe(false);
  });

  it('oversee referrals: list, update status with resolvedAt, student forbidden', async () => {
    const admin = await registerAndLogin('ref-admin@university.edu', 'Ref Admin', 'ADMIN');
    const student = await registerAndLogin('ref-student@university.edu', 'Ref Student');

    const created = await student.agent
      .post('/api/student/support-requests')
      .set('X-CSRF-Token', student.csrfToken)
      .send({
        title: 'Need counselling',
        description: 'I would like to talk to the counselling desk.',
        category: 'MENTAL_WELLBEING',
        serviceId: 'counselling-desk',
        urgency: 'NORMAL',
      });
    expect(created.status).toBe(201);
    const requestId = created.body.request.id as string;

    const list = await admin.agent.get('/api/admin/referrals');
    expect(list.status).toBe(200);
    expect(list.body.referrals).toHaveLength(1);
    expect(list.body.referrals[0].student.email).toBe('ref-student@university.edu');
    expect(list.body.referrals[0].serviceName).toBe('Counselling desk');

    const forbidden = await student.agent
      .put(`/api/admin/referrals/${requestId}`)
      .set('X-CSRF-Token', student.csrfToken)
      .send({ status: 'RESOLVED' });
    expect(forbidden.status).toBe(403);

    const resolved = await admin.agent
      .put(`/api/admin/referrals/${requestId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'RESOLVED' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.referral.resolvedAt).not.toBeNull();

    const reopened = await admin.agent
      .put(`/api/admin/referrals/${requestId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'IN_REVIEW' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.referral.resolvedAt).toBeNull();
  });

  it('governance: role changes work, self-demotion and self-deactivation are blocked', async () => {
    const admin = await registerAndLogin('gov-admin@university.edu', 'Gov Admin', 'ADMIN');
    const student = await registerAndLogin('gov-student@university.edu', 'Gov Student');

    const list = await admin.agent.get('/api/admin/users');
    expect(list.status).toBe(200);
    expect(list.body.stats.totalUsers).toBe(2);
    expect(list.body.stats.administrators).toBe(1);

    const promoted = await admin.agent
      .put(`/api/admin/users/${student.userId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ role: 'SUPPORT_STAFF' });
    expect(promoted.status).toBe(200);
    expect(promoted.body.user.role).toBe('SUPPORT_STAFF');

    const selfDemote = await admin.agent
      .put(`/api/admin/users/${admin.userId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ role: 'STUDENT' });
    expect(selfDemote.status).toBe(400);
    expect(selfDemote.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');

    const selfDeactivate = await admin.agent
      .put(`/api/admin/users/${admin.userId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);
    expect(selfDeactivate.body.error.code).toBe('CANNOT_DEACTIVATE_SELF');

    const deactivated = await admin.agent
      .put(`/api/admin/users/${student.userId}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ isActive: false });
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.user.isActive).toBe(false);
  });

  it('service configuration is database-backed and reflected in the student directory', async () => {
    const admin = await registerAndLogin('svc-admin@university.edu', 'Svc Admin', 'ADMIN');
    const student = await registerAndLogin('svc-student@university.edu', 'Svc Student');

    const seeded = await admin.agent.get('/api/admin/services');
    expect(seeded.status).toBe(200);
    expect(seeded.body.services.length).toBeGreaterThanOrEqual(6);
    expect(seeded.body.services.some((s: any) => s.slug === 'counselling-desk')).toBe(true);

    const created = await admin.agent
      .post('/api/admin/services')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        name: 'Writing Centre',
        category: 'ACADEMIC',
        description: 'One-to-one writing feedback for essays and reports.',
        location: 'Library Level 2',
        contact: 'writing@university.edu',
        capacityPercent: 20,
      });
    expect(created.status).toBe(201);
    expect(created.body.service.slug).toBe('writing-centre');

    const directory = await student.agent.get('/api/student/directory');
    expect(directory.body.services.some((s: any) => s.id === 'writing-centre')).toBe(true);

    const request = await student.agent
      .post('/api/student/support-requests')
      .set('X-CSRF-Token', student.csrfToken)
      .send({
        title: 'Counselling needed',
        description: 'Please connect me with the counselling desk.',
        category: 'MENTAL_WELLBEING',
        serviceId: 'counselling-desk',
        urgency: 'NORMAL',
      });
    expect(request.status).toBe(201);

    const deleteInUse = await admin.agent
      .delete('/api/admin/services/counselling-desk')
      .set('X-CSRF-Token', admin.csrfToken);
    expect(deleteInUse.status).toBe(400);
    expect(deleteInUse.body.error.code).toBe('SERVICE_IN_USE');

    const updated = await admin.agent
      .put('/api/admin/services/writing-centre')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ capacityPercent: 55 });
    expect(updated.status).toBe(200);
    expect(updated.body.service.capacityPercent).toBe(55);

    const deleted = await admin.agent
      .delete('/api/admin/services/writing-centre')
      .set('X-CSRF-Token', admin.csrfToken);
    expect(deleted.status).toBe(200);
  });

  it('reports reflect real requests, appointments, and students', async () => {
    const admin = await registerAndLogin('rep-admin@university.edu', 'Rep Admin', 'ADMIN');
    const student = await registerAndLogin('rep-student@university.edu', 'Rep Student');

    const created = await student.agent
      .post('/api/student/support-requests')
      .set('X-CSRF-Token', student.csrfToken)
      .send({
        title: 'Report seed request',
        description: 'Seed data for the outcomes report.',
        category: 'FINANCIAL',
        urgency: 'NORMAL',
      });
    expect(created.status).toBe(201);

    const resolved = await admin.agent
      .put(`/api/admin/referrals/${created.body.request.id}`)
      .set('X-CSRF-Token', admin.csrfToken)
      .send({ status: 'RESOLVED' });
    expect(resolved.status).toBe(200);

    const appointment = await student.agent
      .post('/api/student/appointments')
      .set('X-CSRF-Token', student.csrfToken)
      .send({
        serviceId: 'peer-guidance',
        scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        mode: 'IN_PERSON',
      });
    expect(appointment.status).toBe(201);

    const reports = await admin.agent.get('/api/admin/reports?days=30');
    expect(reports.status).toBe(200);
    expect(reports.body.totals.totalRequests).toBeGreaterThanOrEqual(1);
    expect(reports.body.totals.resolvedRequests).toBeGreaterThanOrEqual(1);
    expect(reports.body.totals.resolutionRatePercent).toBeGreaterThan(0);
    expect(reports.body.window.trend).toHaveLength(30);
    expect(
      reports.body.window.byCategory.some((c: any) => c.key === 'FINANCIAL' && c.count >= 1),
    ).toBe(true);
    expect(reports.body.appointments.total).toBeGreaterThanOrEqual(1);
    expect(reports.body.students.totalStudents).toBeGreaterThanOrEqual(1);
  });
});
