import { Prisma } from '@prisma/client';
import {
  CATEGORY_LABELS,
  REQUEST_STATUS_LABELS,
  ROLES,
  SUPPORT_REQUEST_CATEGORIES,
  SUPPORT_REQUEST_STATUSES,
  type AdminDepartment,
  type AdminReferral,
  type AdminReports,
  type AdminServiceConfig,
  type AdminUserRow,
  type CreateDepartmentInput,
  type CreateServiceInput,
  type ReportBreakdownItem,
  type SupportRequestCategory,
  type UpdateAdminUserInput,
  type UpdateDepartmentInput,
  type UpdateReferralInput,
  type UpdateServiceInput,
} from '@student-wellbeing/shared';
import { prisma } from '../../config/prisma.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/errors.js';
import { toSafeUser } from '../auth/auth.service.js';
import {
  getActiveServiceBySlug,
  getServiceCategoryMap,
  getServiceNameMap,
  listAllServices,
  type DbSupportService,
} from '../services/serviceCatalog.service.js';

const OVERDUE_MS = 7 * 24 * 60 * 60 * 1000;

type DepartmentRow = {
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

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'service';
}

function throwConflictFor(err: unknown, fieldMessages: Record<string, { message: string; code: string }>): never {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    const targets = Array.isArray(err.meta?.target) ? err.meta.target.map(String) : [];
    for (const field of targets) {
      const mapped = fieldMessages[field];
      if (mapped) throw new ConflictError(mapped.message, mapped.code);
    }
    throw new ConflictError('A record with these details already exists', 'CONFLICT');
  }
  throw err;
}

// ---------------------------------------------------------------------------
// Departments & capacity
// ---------------------------------------------------------------------------

function toAdminDepartment(row: DepartmentRow, stats: AdminDepartment['stats']): AdminDepartment {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    category: (row.category as SupportRequestCategory | null) ?? null,
    description: row.description,
    location: row.location,
    leadName: row.leadName,
    capacityPercent: row.capacityPercent,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    stats,
  };
}

export async function listDepartments() {
  const [
    categoryMap,
    departments,
    scheduledAppointments,
    studentProfiles,
    linkedStaffUsers,
    openRequests,
  ] = await Promise.all([
    getServiceCategoryMap(),
    prisma.department.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] }),
    prisma.appointment.findMany({
      where: { status: 'SCHEDULED' },
      select: { serviceId: true },
    }),
    prisma.studentProfile.findMany({
      select: { departmentId: true },
    }),
    prisma.user.findMany({
      where: { departmentId: { not: null }, role: 'SUPPORT_STAFF' },
      select: { departmentId: true, role: true },
    }),
    prisma.supportRequest.findMany({
      where: { status: { in: ['OPEN', 'IN_REVIEW'] } },
      select: { category: true },
    }),
  ]);

  const appointmentsByCategory = new Map<string, number>();
  for (const appointment of scheduledAppointments) {
    const category = categoryMap.get(appointment.serviceId);
    if (category) {
      appointmentsByCategory.set(category, (appointmentsByCategory.get(category) ?? 0) + 1);
    }
  }

  const studentsByDeptId = new Map<string, number>();
  let assignedStudents = 0;
  let unassignedStudents = 0;
  for (const profile of studentProfiles) {
    if (profile.departmentId) {
      studentsByDeptId.set(profile.departmentId, (studentsByDeptId.get(profile.departmentId) ?? 0) + 1);
      assignedStudents += 1;
    } else {
      unassignedStudents += 1;
    }
  }

  const staffByDeptId = new Map<string, number>();
  let linkedSupportStaff = 0;
  for (const staff of linkedStaffUsers) {
    if (staff.role === 'SUPPORT_STAFF' && staff.departmentId) {
      staffByDeptId.set(staff.departmentId, (staffByDeptId.get(staff.departmentId) ?? 0) + 1);
      linkedSupportStaff += 1;
    }
  }

  const openReferralsByCategory = new Map<string, number>();
  for (const req of openRequests) {
    openReferralsByCategory.set(req.category, (openReferralsByCategory.get(req.category) ?? 0) + 1);
  }

  const enriched = departments.map((row) =>
    toAdminDepartment(row, {
      students: studentsByDeptId.get(row.id) ?? 0,
      supportStaff: staffByDeptId.get(row.id) ?? 0,
      openReferrals: row.category ? (openReferralsByCategory.get(row.category) ?? 0) : 0,
      scheduledAppointments: row.category ? (appointmentsByCategory.get(row.category) ?? 0) : 0,
    }),
  );

  return {
    departments: enriched,
    summary: {
      totalDepartments: departments.length,
      activeDepartments: departments.filter((d) => d.isActive).length,
      assignedStudents,
      unassignedStudents,
      linkedSupportStaff,
    },
  };
}

export async function createDepartment(input: CreateDepartmentInput): Promise<AdminDepartment> {
  try {
    const row = await prisma.department.create({
      data: {
        name: input.name,
        code: input.code,
        category: input.category ?? null,
        description: input.description ?? null,
        location: input.location ?? null,
        leadName: input.leadName ?? null,
        capacityPercent: input.capacityPercent,
        isActive: input.isActive,
      },
    });
    return toAdminDepartment(row, {
      students: 0,
      supportStaff: 0,
      openReferrals: 0,
      scheduledAppointments: 0,
    });
  } catch (err) {
    throwConflictFor(err, {
      name: { message: 'A department with this name already exists', code: 'DEPARTMENT_NAME_EXISTS' },
      code: { message: 'A department with this code already exists', code: 'DEPARTMENT_CODE_EXISTS' },
    });
  }
}

export async function updateDepartment(id: string, input: UpdateDepartmentInput): Promise<AdminDepartment> {
  const existing = await prisma.department.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Department not found', 'DEPARTMENT_NOT_FOUND');
  }

  try {
    const row = await prisma.department.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.code !== undefined ? { code: input.code } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.description !== undefined ? { description: input.description ?? null } : {}),
        ...(input.location !== undefined ? { location: input.location ?? null } : {}),
        ...(input.leadName !== undefined ? { leadName: input.leadName ?? null } : {}),
        ...(input.capacityPercent !== undefined ? { capacityPercent: input.capacityPercent } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    const [students, supportStaff, openReferrals, categoryMap, scheduledAppointments] =
      await Promise.all([
        prisma.studentProfile.count({ where: { departmentId: row.id } }),
        prisma.user.count({ where: { departmentId: row.id, role: 'SUPPORT_STAFF' } }),
        row.category
          ? prisma.supportRequest.count({
              where: { category: row.category, status: { in: ['OPEN', 'IN_REVIEW'] } },
            })
          : Promise.resolve(0),
        row.category ? getServiceCategoryMap() : Promise.resolve(new Map<string, string>()),
        row.category
          ? prisma.appointment.findMany({
              where: { status: 'SCHEDULED' },
              select: { serviceId: true },
            })
          : Promise.resolve([]),
      ]);

    const scheduledForCategory = row.category
      ? scheduledAppointments.filter((a) => categoryMap.get(a.serviceId) === row.category).length
      : 0;

    return toAdminDepartment(row, {
      students,
      supportStaff,
      openReferrals,
      scheduledAppointments: scheduledForCategory,
    });
  } catch (err) {
    throwConflictFor(err, {
      name: { message: 'A department with this name already exists', code: 'DEPARTMENT_NAME_EXISTS' },
      code: { message: 'A department with this code already exists', code: 'DEPARTMENT_CODE_EXISTS' },
    });
  }
}

export async function deactivateDepartment(id: string): Promise<AdminDepartment> {
  return updateDepartment(id, { isActive: false });
}

// ---------------------------------------------------------------------------
// Referral oversight
// ---------------------------------------------------------------------------

export async function listReferrals(): Promise<AdminReferral[]> {
  const [rows, serviceNames] = await Promise.all([
    prisma.supportRequest.findMany({
      include: {
        user: {
          include: { studentProfile: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 500,
    }),
    getServiceNameMap(),
  ]);

  const now = Date.now();
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as SupportRequestCategory,
    serviceId: row.serviceId,
    serviceName: row.serviceId ? (serviceNames.get(row.serviceId) ?? null) : null,
    urgency: row.urgency,
    status: row.status,
    preferredContact: row.preferredContact,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    isOverdue:
      (row.status === 'OPEN' || row.status === 'IN_REVIEW') &&
      now - row.createdAt.getTime() > OVERDUE_MS,
    student: {
      id: row.user.id,
      fullName: row.user.fullName,
      email: row.user.email,
      username: row.user.username,
      department: row.user.studentProfile?.department ?? null,
      yearOfStudy: row.user.studentProfile?.yearOfStudy ?? null,
    },
  }));
}

export async function updateReferral(id: string, input: UpdateReferralInput): Promise<AdminReferral> {
  const existing = await prisma.supportRequest.findUnique({
    where: { id },
    include: { user: { include: { studentProfile: true } } },
  });
  if (!existing) {
    throw new NotFoundError('Referral not found', 'REFERRAL_NOT_FOUND');
  }

  if (typeof input.serviceId === 'string') {
    const service = await getActiveServiceBySlug(input.serviceId);
    if (!service) {
      throw new BadRequestError('Selected service is not available', 'SERVICE_NOT_FOUND');
    }
  }

  const status = input.status ?? existing.status;
  const row = await prisma.supportRequest.update({
    where: { id },
    data: {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.serviceId !== undefined ? { serviceId: input.serviceId } : {}),
      resolvedAt:
        status === 'RESOLVED'
          ? (existing.resolvedAt ?? new Date())
          : status === 'OPEN' || status === 'IN_REVIEW'
            ? null
            : existing.resolvedAt,
    },
    include: { user: { include: { studentProfile: true } } },
  });

  const serviceNames = await getServiceNameMap();
  const now = Date.now();
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as SupportRequestCategory,
    serviceId: row.serviceId,
    serviceName: row.serviceId ? (serviceNames.get(row.serviceId) ?? null) : null,
    urgency: row.urgency,
    status: row.status,
    preferredContact: row.preferredContact,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    isOverdue:
      (row.status === 'OPEN' || row.status === 'IN_REVIEW') &&
      now - row.createdAt.getTime() > OVERDUE_MS,
    student: {
      id: row.user.id,
      fullName: row.user.fullName,
      email: row.user.email,
      username: row.user.username,
      department: row.user.studentProfile?.department ?? null,
      yearOfStudy: row.user.studentProfile?.yearOfStudy ?? null,
    },
  };
}

// ---------------------------------------------------------------------------
// Governance & access (users)
// ---------------------------------------------------------------------------

export async function listAdminUsers() {
  const users = await prisma.user.findMany({
    include: { studentProfile: true, department: true },
    orderBy: { createdAt: 'desc' },
    take: 500,
  });

  const rows: AdminUserRow[] = users.map((user) => ({
    ...toSafeUser(user),
    departmentId: user.departmentId,
    departmentName: user.department?.name ?? user.studentProfile?.department ?? null,
  }));

  return {
    users: rows,
    stats: {
      totalUsers: users.length,
      students: users.filter((u) => u.role === 'STUDENT').length,
      supportStaff: users.filter((u) => u.role === 'SUPPORT_STAFF').length,
      administrators: users.filter((u) => u.role === 'ADMIN').length,
      activeUsers: users.filter((u) => u.isActive).length,
      inactiveUsers: users.filter((u) => !u.isActive).length,
      unverifiedEmails: users.filter((u) => !u.emailVerified).length,
    },
  };
}

export async function updateAdminUser(actorId: string, targetId: string, input: UpdateAdminUserInput) {
  const target = await prisma.user.findUnique({
    where: { id: targetId },
    include: { studentProfile: true, department: true },
  });
  if (!target) {
    throw new NotFoundError('User not found', 'USER_NOT_FOUND');
  }

  const isSelf = actorId === targetId;
  if (isSelf && input.role !== undefined && input.role !== ROLES.ADMIN) {
    throw new BadRequestError('You cannot change your own administrator role', 'CANNOT_CHANGE_OWN_ROLE');
  }
  if (isSelf && input.isActive === false) {
    throw new BadRequestError('You cannot deactivate your own account', 'CANNOT_DEACTIVATE_SELF');
  }

  const removingLastAdmin =
    target.role === 'ADMIN' &&
    target.isActive &&
    ((input.role !== undefined && input.role !== 'ADMIN') || input.isActive === false);
  if (removingLastAdmin) {
    const activeAdmins = await prisma.user.count({
      where: { role: 'ADMIN', isActive: true },
    });
    if (activeAdmins <= 1) {
      throw new BadRequestError(
        'Cannot remove the last active administrator account',
        'LAST_ADMIN_PROTECTED',
      );
    }
  }

  const user = await prisma.user.update({
    where: { id: targetId },
    data: {
      ...(input.role !== undefined ? { role: input.role } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: { studentProfile: true, department: true },
  });

  return {
    ...toSafeUser(user),
    departmentId: user.departmentId,
    departmentName: user.department?.name ?? user.studentProfile?.department ?? null,
  } satisfies AdminUserRow;
}

// ---------------------------------------------------------------------------
// Service configuration
// ---------------------------------------------------------------------------

function toAdminService(row: DbSupportService): AdminServiceConfig {
  return {
    id: row.slug,
    slug: row.slug,
    name: row.name,
    category: row.category as SupportRequestCategory,
    description: row.description,
    location: row.location,
    contact: row.contact,
    capacityPercent: row.capacityPercent,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAdminServices(): Promise<AdminServiceConfig[]> {
  const rows = await listAllServices();
  return rows.map(toAdminService);
}

export async function createAdminService(input: CreateServiceInput): Promise<AdminServiceConfig> {
  const baseSlug = slugify(input.name).slice(0, 64) || 'service';
  let slug = baseSlug;
  let suffix = 2;
  while (await prisma.supportService.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const row = await prisma.supportService.create({
        data: {
          slug,
          name: input.name,
          category: input.category,
          description: input.description,
          location: input.location,
          contact: input.contact,
          capacityPercent: input.capacityPercent,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
        },
      });
      return toAdminService(row);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002' && attempt < 2) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
        continue;
      }
      throwConflictFor(err, {
        slug: { message: 'A service with this slug already exists', code: 'SERVICE_SLUG_EXISTS' },
      });
    }
  }
  throw new ConflictError('A service with this slug already exists', 'SERVICE_SLUG_EXISTS');
}

export async function updateAdminService(slug: string, input: UpdateServiceInput): Promise<AdminServiceConfig> {
  const existing = await prisma.supportService.findUnique({ where: { slug } });
  if (!existing) {
    throw new NotFoundError('Service not found', 'SERVICE_NOT_FOUND');
  }

  const row = await prisma.supportService.update({
    where: { slug },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.contact !== undefined ? { contact: input.contact } : {}),
      ...(input.capacityPercent !== undefined ? { capacityPercent: input.capacityPercent } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
  });
  return toAdminService(row);
}

export async function deleteAdminService(slug: string): Promise<{ slug: string }> {
  const existing = await prisma.supportService.findUnique({ where: { slug } });
  if (!existing) {
    throw new NotFoundError('Service not found', 'SERVICE_NOT_FOUND');
  }

  const [appointmentRefs, requestRefs] = await Promise.all([
    prisma.appointment.count({ where: { serviceId: slug } }),
    prisma.supportRequest.count({ where: { serviceId: slug } }),
  ]);
  if (appointmentRefs > 0 || requestRefs > 0) {
    throw new BadRequestError(
      'This service is referenced by existing requests or appointments. Deactivate it instead.',
      'SERVICE_IN_USE',
    );
  }

  await prisma.supportService.delete({ where: { slug } });
  return { slug };
}

// ---------------------------------------------------------------------------
// Outcomes & reports
// ---------------------------------------------------------------------------

function breakdown(counts: Map<string, number>, labels: Record<string, string>, total: number): ReportBreakdownItem[] {
  return Array.from(counts.entries())
    .map(([key, count]) => ({
      key,
      label: labels[key] ?? key,
      count,
      percent: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

export async function getAdminReports(daysRaw: number): Promise<AdminReports> {
  const days = Number.isFinite(daysRaw) ? Math.min(365, Math.max(1, Math.trunc(daysRaw))) : 30;
  const now = new Date();
  const windowStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const trendDays = Math.min(days, 31);
  const trendStart = new Date(now.getTime() - (trendDays - 1) * 24 * 60 * 60 * 1000);
  trendStart.setUTCHours(0, 0, 0, 0);

  const [allRequests, allAppointments, totalStudents, profiles, departmentCounts, services] =
    await Promise.all([
      prisma.supportRequest.findMany({
        select: { status: true, category: true, serviceId: true, userId: true, createdAt: true, resolvedAt: true },
      }),
      prisma.appointment.findMany({
        select: { status: true, serviceId: true, serviceName: true, scheduledAt: true },
      }),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.studentProfile.findMany({
        select: { department: true, yearOfStudy: true, studentIdentifier: true },
      }),
      prisma.department.findMany({ select: { isActive: true } }).then((rows) => ({
        total: rows.length,
        active: rows.filter((d) => d.isActive).length,
      })),
      listAllServices(),
    ]);

  const windowRequests = allRequests.filter((r) => r.createdAt >= windowStart);
  const trendRequests = allRequests.filter((r) => r.createdAt >= trendStart);

  const categoryCounts = new Map<string, number>();
  for (const category of SUPPORT_REQUEST_CATEGORIES) categoryCounts.set(category, 0);
  for (const request of windowRequests) {
    categoryCounts.set(request.category, (categoryCounts.get(request.category) ?? 0) + 1);
  }

  const statusCounts = new Map<string, number>();
  for (const status of SUPPORT_REQUEST_STATUSES) statusCounts.set(status, 0);
  for (const request of windowRequests) {
    statusCounts.set(request.status, (statusCounts.get(request.status) ?? 0) + 1);
  }

  const trendByDate = new Map<string, number>();
  for (const request of trendRequests) {
    const key = request.createdAt.toISOString().slice(0, 10);
    trendByDate.set(key, (trendByDate.get(key) ?? 0) + 1);
  }
  const trend = Array.from({ length: trendDays }, (_, index) => {
    const date = new Date(trendStart.getTime() + index * 24 * 60 * 60 * 1000);
    const key = date.toISOString().slice(0, 10);
    return {
      date: key,
      label: date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }),
      count: trendByDate.get(key) ?? 0,
    };
  });

  const resolvedDurations = allRequests
    .filter((r) => r.status === 'RESOLVED' && r.resolvedAt)
    .map((r) => (r.resolvedAt!.getTime() - r.createdAt.getTime()) / (24 * 60 * 60 * 1000))
    .sort((a, b) => a - b);
  const medianResolutionDays =
    resolvedDurations.length === 0
      ? null
      : Math.round(
          (resolvedDurations.length % 2 === 1
            ? resolvedDurations[Math.floor(resolvedDurations.length / 2)]
            : (resolvedDurations[resolvedDurations.length / 2 - 1] +
                resolvedDurations[resolvedDurations.length / 2]) /
              2) *
            10,
        ) / 10;

  const openStatuses = new Set<string>(['OPEN', 'IN_REVIEW']);
  const activeUsers = new Set(
    allRequests.filter((r) => openStatuses.has(r.status)).map((r) => r.userId),
  );

  const serviceCounts = new Map<string, number>();
  for (const appointment of allAppointments) {
    serviceCounts.set(appointment.serviceName, (serviceCounts.get(appointment.serviceName) ?? 0) + 1);
  }

  const profilesCompleted = profiles.filter(
    (p) => p.department && p.yearOfStudy && p.studentIdentifier,
  ).length;

  const totalRequests = allRequests.length;
  const resolvedCount = allRequests.filter((r) => r.status === 'RESOLVED').length;

  return {
    generatedDays: days,
    totals: {
      totalRequests,
      openRequests: allRequests.filter((r) => r.status === 'OPEN').length,
      inReviewRequests: allRequests.filter((r) => r.status === 'IN_REVIEW').length,
      resolvedRequests: resolvedCount,
      cancelledRequests: allRequests.filter((r) => r.status === 'CANCELLED').length,
      overdueRequests: allRequests.filter(
        (r) => openStatuses.has(r.status) && now.getTime() - r.createdAt.getTime() > OVERDUE_MS,
      ).length,
      unassignedRequests: allRequests.filter((r) => r.status === 'OPEN' && !r.serviceId).length,
      activeSupportCircles: activeUsers.size,
      resolutionRatePercent: totalRequests > 0 ? Math.round((resolvedCount / totalRequests) * 1000) / 10 : 0,
      medianResolutionDays,
    },
    window: {
      days,
      totalRequests: windowRequests.length,
      byCategory: breakdown(categoryCounts, CATEGORY_LABELS, windowRequests.length),
      byStatus: breakdown(statusCounts, REQUEST_STATUS_LABELS, windowRequests.length),
      trend,
    },
    appointments: {
      total: allAppointments.length,
      scheduled: allAppointments.filter((a) => a.status === 'SCHEDULED').length,
      upcoming: allAppointments.filter(
        (a) => a.status === 'SCHEDULED' && a.scheduledAt >= now,
      ).length,
      completed: allAppointments.filter((a) => a.status === 'COMPLETED').length,
      cancelled: allAppointments.filter((a) => a.status === 'CANCELLED').length,
      byService: breakdown(serviceCounts, {}, allAppointments.length).slice(0, 5),
    },
    students: {
      totalStudents,
      profilesCompleted,
      profileCompletionRatePercent:
        profiles.length > 0 ? Math.round((profilesCompleted / profiles.length) * 1000) / 10 : 0,
    },
    departments: departmentCounts,
    services: {
      total: services.length,
      active: services.filter((s) => s.isActive).length,
    },
  };
}
