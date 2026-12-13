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
  const userRequests = Array.from(supportRequests.values()).filter((r) => r.userId === user.id);
  const userAppointments = Array.from(appointments.values()).filter((a) => a.userId === user.id);
  const studentDept = user.studentProfile?.departmentId
    ? (departments.get(user.studentProfile.departmentId) ?? null)
    : null;
  return {
    ...user,
    department: user.departmentId ? (departments.get(user.departmentId) ?? null) : null,
    studentProfile: user.studentProfile
      ? { ...user.studentProfile, departmentRecord: studentDept }
      : null,
    supportRequests: userRequests,
    appointments: userAppointments,
  };
}

function withUser(row: any) {
  const user = users.get(row.userId);
  return { ...row, user: user ? withRelations(user) : null };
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
      findMany: vi.fn(async ({ where, take }: { where?: any; take?: number } = {}) => {
        const rows = Array.from(users.values())
          .filter((u) => matchesUserWhere(u, where))
          .map(withRelations);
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
      findMany: vi.fn(
        async ({ where, take, include }: { where?: any; take?: number; include?: any } = {}) => {
          let rows = Array.from(appointments.values());
          if (where?.userId) rows = rows.filter((a) => a.userId === where.userId);
          if (where?.status) rows = rows.filter((a) => a.status === where.status);
          rows.sort((a, b) => +a.scheduledAt - +b.scheduledAt);
          if (take) rows = rows.slice(0, take);
          return include?.user ? rows.map(withUser) : rows;
        },
      ),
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
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const row = appointments.get(where.id);
        return row ? withUser(row) : null;
      }),
      update: vi.fn(async ({ where, data, include }: { where: { id: string }; data: any; include?: any }) => {
        const row = appointments.get(where.id)!;
        Object.assign(row, data, { updatedAt: new Date() });
        return include?.user ? withUser(row) : row;
      }),
    },
    department: {
      findMany: vi.fn(async () => Array.from(departments.values())),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => departments.get(where.id) ?? null),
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
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      }),
      count: vi.fn(async () => departments.size),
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
      findUnique: vi.fn(async ({ where }: { where: { slug: string } }) => supportServices.get(where.slug) ?? null),
      create: vi.fn(async ({ data }: { data: any }) => {
        const row = { id: `svc_${data.slug}`, createdAt: new Date(), updatedAt: new Date(), ...data };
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
  return { agent, csrfToken: res.body.csrfToken as string };
}

async function registerAndPromote(role: 'STUDENT' | 'SUPPORT_STAFF' | 'ADMIN', email: string) {
  const { agent, csrfToken } = await getCsrfAgent();
  const regRes = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', csrfToken)
    .send({
      fullName: `User ${role}`,
      email,
      password: 'Password123!',
      confirmPassword: 'Password123!',
    });
  const userId = regRes.body.user.id as string;
  if (role !== 'STUDENT') {
    users.get(userId)!.role = role;
  }
  await agent
    .post('/api/auth/login')
    .set('X-CSRF-Token', csrfToken)
    .send({ email, password: 'Password123!' });
  return { agent, csrfToken, userId };
}

describe('Support Staff API & cross-portal sync', () => {
  beforeEach(() => {
    users.clear();
    supportRequests.clear();
    appointments.clear();
    departments.clear();
    supportServices.clear();
  });

  it('enforces SUPPORT_STAFF or ADMIN authorization on staff endpoints', async () => {
    const student = await registerAndPromote('STUDENT', 'student@university.edu');
    const staff = await registerAndPromote('SUPPORT_STAFF', 'staff@university.edu');
    const admin = await registerAndPromote('ADMIN', 'admin@university.edu');

    expect((await request(app).get('/api/staff/dashboard')).status).toBe(401);
    expect((await student.agent.get('/api/staff/dashboard')).status).toBe(403);
    expect((await student.agent.get('/api/staff/referrals')).status).toBe(403);

    expect((await staff.agent.get('/api/staff/dashboard')).status).toBe(200);
    expect((await admin.agent.get('/api/staff/dashboard')).status).toBe(200);
  });

  it('links student requests and appointments live across Student, Support Staff, and Admin dashboards', async () => {
    const student = await registerAndPromote('STUDENT', 'aria@university.edu');
    const staff = await registerAndPromote('SUPPORT_STAFF', 'elena@university.edu');
    const admin = await registerAndPromote('ADMIN', 'director@university.edu');

    // 1. Admin creates a department
    const deptRes = await admin.agent
      .post('/api/admin/departments')
      .set('X-CSRF-Token', admin.csrfToken)
      .send({
        name: 'Engineering',
        code: 'ENG',
        category: 'ACADEMIC',
        leadName: 'Dr. Elena Brooks',
        capacityPercent: 45,
      });
    expect(deptRes.status).toBe(201);

    // 2. Student updates profile + raises a request + books an appointment
    await student.agent
      .put('/api/student/profile')
      .set('X-CSRF-Token', student.csrfToken)
      .send({ department: 'Engineering', yearOfStudy: 2 });

    const reqRes = await student.agent
      .post('/api/student/support-requests')
      .set('X-CSRF-Token', student.csrfToken)
      .send({
        title: 'Midterm anxiety & mentoring',
        description: 'Need guidance balancing lab deadlines and wellbeing support.',
        category: 'MENTAL_WELLBEING',
        urgency: 'HIGH',
      });
    expect(reqRes.status).toBe(201);
    const requestId = reqRes.body.request.id as string;

    const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const apptRes = await student.agent
      .post('/api/student/appointments')
      .set('X-CSRF-Token', student.csrfToken)
      .send({
        serviceId: 'counselling-desk',
        scheduledAt: futureDate,
        mode: 'VIDEO',
        notes: 'Prefer morning slot',
      });
    expect(apptRes.status).toBe(201);
    const appointmentId = apptRes.body.appointment.id as string;

    // 3. Support Staff dashboard reflects student request, appointment, department, and student roster
    const staffDash = await staff.agent.get('/api/staff/dashboard');
    expect(staffDash.status).toBe(200);
    expect(staffDash.body.counts.openRequests).toBe(1);
    expect(staffDash.body.counts.scheduledAppointments).toBe(1);
    expect(staffDash.body.counts.departmentCount).toBe(1);
    expect(staffDash.body.priorityQueue[0].id).toBe(requestId);
    expect(staffDash.body.upcomingAppointments[0].id).toBe(appointmentId);

    const staffStudents = await staff.agent.get('/api/staff/students');
    expect(staffStudents.status).toBe(200);
    expect(staffStudents.body.students[0].department).toBe('Engineering');
    expect(staffStudents.body.students[0].openRequests).toBe(1);

    // 4. Support Staff routes & resolves referral, and completes appointment with coordination note
    const triageRes = await staff.agent
      .put(`/api/staff/referrals/${requestId}`)
      .set('X-CSRF-Token', staff.csrfToken)
      .send({ status: 'RESOLVED', serviceId: 'counselling-desk' });
    expect(triageRes.status).toBe(200);
    expect(triageRes.body.referral.status).toBe('RESOLVED');
    expect(triageRes.body.referral.serviceId).toBe('counselling-desk');
    expect(triageRes.body.referral.resolvedAt).toBeTruthy();

    const apptUpdateRes = await staff.agent
      .put(`/api/staff/appointments/${appointmentId}`)
      .set('X-CSRF-Token', staff.csrfToken)
      .send({ status: 'COMPLETED', notes: 'Follow-up study plan shared with student.' });
    expect(apptUpdateRes.status).toBe(200);
    expect(apptUpdateRes.body.appointment.status).toBe('COMPLETED');
    expect(apptUpdateRes.body.appointment.notes).toBe('Follow-up study plan shared with student.');

    // 5. Verify Student Portal immediately reflects both updates
    const studentReqs = await student.agent.get('/api/student/support-requests');
    expect(studentReqs.body.requests[0].status).toBe('RESOLVED');
    expect(studentReqs.body.requests[0].serviceName).toBe('Counselling desk');

    const studentAppts = await student.agent.get('/api/student/appointments');
    expect(studentAppts.body.appointments[0].status).toBe('COMPLETED');
    expect(studentAppts.body.appointments[0].notes).toBe('Follow-up study plan shared with student.');

    // 6. Verify Admin Referral Oversight & Reports reflect the same updates
    const adminRefs = await admin.agent.get('/api/admin/referrals');
    expect(adminRefs.body.referrals[0].status).toBe('RESOLVED');
    expect(adminRefs.body.referrals[0].serviceId).toBe('counselling-desk');

    const adminReports = await admin.agent.get('/api/admin/reports?days=30');
    expect(adminReports.body.totals.resolvedRequests).toBe(1);
    expect(adminReports.body.appointments.completed).toBe(1);
  });
});
