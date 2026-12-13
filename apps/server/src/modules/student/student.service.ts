import { Prisma } from '@prisma/client';
import {
  SUPPORT_SERVICES,
  getSupportServiceById,
  type AppointmentMode,
  type AppointmentStatus,
  type CreateAppointmentInput,
  type CreateSupportRequestInput,
  type SafeAppointment,
  type SafeSupportRequest,
  type StudentPortalOverview,
  type SupportRequestCategory,
  type SupportRequestStatus,
  type SupportRequestUrgency,
  type UpdateStudentProfileInput,
} from '@student-wellbeing/shared';
import { prisma } from '../../config/prisma.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/errors.js';
import { toSafeUser } from '../auth/auth.service.js';
import {
  getActiveServiceBySlug,
  getServiceNameMap,
  listAllServices,
  toStudentService,
} from '../services/serviceCatalog.service.js';

type SupportRequestRow = {
  id: string;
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

type AppointmentRow = {
  id: string;
  serviceId: string;
  serviceName: string;
  scheduledAt: Date;
  mode: string;
  notes: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

export function toSafeSupportRequest(
  row: SupportRequestRow,
  serviceNames?: Map<string, string>,
): SafeSupportRequest {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category as SupportRequestCategory,
    serviceId: row.serviceId,
    serviceName: row.serviceId
      ? (serviceNames?.get(row.serviceId) ?? getSupportServiceById(row.serviceId)?.name ?? null)
      : null,
    urgency: row.urgency as SupportRequestUrgency,
    status: row.status as SupportRequestStatus,
    preferredContact: row.preferredContact,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toSafeAppointment(row: AppointmentRow): SafeAppointment {
  return {
    id: row.id,
    serviceId: row.serviceId,
    serviceName: row.serviceName,
    scheduledAt: row.scheduledAt.toISOString(),
    mode: row.mode as AppointmentMode,
    notes: row.notes,
    status: row.status as AppointmentStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getStudentPortalOverview(userId: string): Promise<StudentPortalOverview> {
  const [user, openHelpRequests, upcoming, recentRequests] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: { studentProfile: true },
    }),
    prisma.supportRequest.count({
      where: { userId, status: { in: ['OPEN', 'IN_REVIEW'] } },
    }),
    prisma.appointment.findMany({
      where: { userId, status: 'SCHEDULED', scheduledAt: { gte: new Date() } },
      orderBy: { scheduledAt: 'asc' },
      take: 5,
    }),
    prisma.supportRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ]);

  if (!user) {
    throw new NotFoundError('Student account not found', 'USER_NOT_FOUND');
  }

  const connectedServiceIds = new Set<string>();
  for (const request of recentRequests) {
    if (request.serviceId && request.status !== 'CANCELLED') connectedServiceIds.add(request.serviceId);
  }
  for (const appointment of upcoming) {
    connectedServiceIds.add(appointment.serviceId);
  }

  const profile = user.studentProfile;
  const completed = Boolean(
    profile?.department && profile?.yearOfStudy && profile?.studentIdentifier,
  );

  const allServices = await listAllServices();
  const serviceNames = new Map<string, string>();
  for (const service of SUPPORT_SERVICES) {
    serviceNames.set(service.id, service.name);
  }
  for (const row of allServices) {
    serviceNames.set(row.slug, row.name);
  }
  const services = allServices.filter((row) => row.isActive).map(toStudentService);

  return {
    scope: 'student',
    userId: user.id,
    role: user.role as StudentPortalOverview['role'],
    message: 'Student wellbeing portal overview',
    counts: {
      activeSupportCircles: connectedServiceIds.size,
      openHelpRequests,
      upcomingAppointments: upcoming.length,
    },
    profile: {
      department: profile?.department ?? null,
      yearOfStudy: profile?.yearOfStudy ?? null,
      studentIdentifier: profile?.studentIdentifier ?? null,
      completed,
    },
    upcomingAppointments: upcoming.map(toSafeAppointment),
    recentRequests: recentRequests.map((row) => toSafeSupportRequest(row, serviceNames)),
    services,
  };
}

export async function updateStudentProfile(userId: string, input: UpdateStudentProfileInput) {
  if (input.username) {
    const existingUsername = await prisma.user.findUnique({
      where: { username: input.username },
      select: { id: true },
    });
    if (existingUsername && existingUsername.id !== userId) {
      throw new ConflictError('This username is already taken', 'USERNAME_EXISTS');
    }
  }

  // Link the free-text department to a real Department record when one matches.
  let linkedDepartmentId: string | null | undefined;
  if (input.department !== undefined) {
    if (input.department) {
      const matched = await prisma.department.findFirst({
        where: { name: { equals: input.department, mode: 'insensitive' } },
        select: { id: true },
      });
      linkedDepartmentId = matched?.id ?? null;
    } else {
      linkedDepartmentId = null;
    }
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.fullName ? { fullName: input.fullName } : {}),
        ...(input.username !== undefined ? { username: input.username } : {}),
        studentProfile: {
          upsert: {
            create: {
              studentIdentifier: input.studentIdentifier ?? null,
              department: input.department ?? null,
              yearOfStudy: input.yearOfStudy ?? null,
              departmentId: linkedDepartmentId ?? null,
            },
            update: {
              ...(input.studentIdentifier !== undefined ? { studentIdentifier: input.studentIdentifier ?? null } : {}),
              ...(input.department !== undefined ? { department: input.department ?? null } : {}),
              ...(linkedDepartmentId !== undefined ? { departmentId: linkedDepartmentId } : {}),
              ...(input.yearOfStudy !== undefined ? { yearOfStudy: input.yearOfStudy } : {}),
            },
          },
        },
      },
      include: { studentProfile: true },
    });

    return {
      user: toSafeUser(user),
      studentProfile: {
        id: user.studentProfile!.id,
        studentIdentifier: user.studentProfile!.studentIdentifier,
        department: user.studentProfile!.department,
        yearOfStudy: user.studentProfile!.yearOfStudy,
      },
    };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      const targets = Array.isArray(err.meta?.target) ? err.meta.target.map(String) : [];
      if (targets.includes('studentIdentifier')) {
        throw new ConflictError('This student ID is already in use', 'STUDENT_IDENTIFIER_EXISTS');
      }
      if (targets.includes('username')) {
        throw new ConflictError('This username is already taken', 'USERNAME_EXISTS');
      }
      throw new ConflictError('An account with these details already exists', 'PROFILE_CONFLICT');
    }
    throw err;
  }
}

export async function listSupportRequests(userId: string): Promise<SafeSupportRequest[]> {
  const [rows, serviceNames] = await Promise.all([
    prisma.supportRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    }),
    getServiceNameMap(),
  ]);
  return rows.map((row) => toSafeSupportRequest(row, serviceNames));
}

export async function createSupportRequest(
  userId: string,
  input: CreateSupportRequestInput,
): Promise<SafeSupportRequest> {
  if (input.serviceId && !(await getActiveServiceBySlug(input.serviceId))) {
    throw new BadRequestError('Selected service is not available', 'SERVICE_NOT_FOUND');
  }

  const row = await prisma.supportRequest.create({
    data: {
      userId,
      title: input.title,
      description: input.description,
      category: input.category,
      serviceId: input.serviceId ?? null,
      urgency: input.urgency,
      preferredContact: input.preferredContact ?? null,
      status: 'OPEN',
    },
  });
  return toSafeSupportRequest(row, await getServiceNameMap());
}

export async function cancelSupportRequest(
  userId: string,
  requestId: string,
): Promise<SafeSupportRequest> {
  const existing = await prisma.supportRequest.findFirst({
    where: { id: requestId, userId },
  });
  if (!existing) {
    throw new NotFoundError('Support request not found', 'SUPPORT_REQUEST_NOT_FOUND');
  }
  if (existing.status === 'CANCELLED' || existing.status === 'RESOLVED') {
    throw new BadRequestError('This request can no longer be cancelled', 'REQUEST_NOT_CANCELLABLE');
  }

  const row = await prisma.supportRequest.update({
    where: { id: requestId },
    data: { status: 'CANCELLED' },
  });
  return toSafeSupportRequest(row, await getServiceNameMap());
}

export async function listAppointments(userId: string): Promise<SafeAppointment[]> {
  const rows = await prisma.appointment.findMany({
    where: { userId },
    orderBy: { scheduledAt: 'asc' },
  });
  return rows.map(toSafeAppointment);
}

export async function createAppointment(
  userId: string,
  input: CreateAppointmentInput,
): Promise<SafeAppointment> {
  const service = await getActiveServiceBySlug(input.serviceId);
  if (!service) {
    throw new BadRequestError('Selected service is not available', 'SERVICE_NOT_FOUND');
  }

  const scheduledAt = new Date(input.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
    throw new BadRequestError('Appointments must be booked for a future date and time', 'VALIDATION_ERROR');
  }

  const row = await prisma.appointment.create({
    data: {
      userId,
      serviceId: service.slug,
      serviceName: service.name,
      scheduledAt,
      mode: input.mode,
      notes: input.notes ?? null,
      status: 'SCHEDULED',
    },
  });
  return toSafeAppointment(row);
}

export async function cancelAppointment(
  userId: string,
  appointmentId: string,
): Promise<SafeAppointment> {
  const existing = await prisma.appointment.findFirst({
    where: { id: appointmentId, userId },
  });
  if (!existing) {
    throw new NotFoundError('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }
  if (existing.status !== 'SCHEDULED') {
    throw new BadRequestError('This appointment can no longer be cancelled', 'APPOINTMENT_NOT_CANCELLABLE');
  }

  const row = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { status: 'CANCELLED' },
  });
  return toSafeAppointment(row);
}
