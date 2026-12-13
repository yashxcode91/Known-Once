import {
  CATEGORY_LABELS,
  SUPPORT_REQUEST_CATEGORIES,
  type AppointmentMode,
  type AppointmentStatus,
  type StaffAppointment,
  type StaffCategoryBreakdown,
  type StaffDashboardOverview,
  type StaffStudentRow,
  type SupportRequestCategory,
  type UpdateReferralInput,
  type UpdateStaffAppointmentInput,
} from '@student-wellbeing/shared';
import { prisma } from '../../config/prisma.js';
import { NotFoundError } from '../../utils/errors.js';
import {
  listAdminServices,
  listDepartments,
  listReferrals,
  updateReferral,
} from '../admin/admin.service.js';

type AppointmentWithStudent = {
  id: string;
  serviceId: string;
  serviceName: string;
  scheduledAt: Date;
  mode: string;
  notes: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    fullName: string;
    email: string;
    username: string | null;
    studentProfile: {
      department: string | null;
      yearOfStudy: number | null;
    } | null;
  };
};

function toStaffAppointment(row: AppointmentWithStudent): StaffAppointment {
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

export async function getStaffDashboardOverview(userId: string): Promise<StaffDashboardOverview> {
  const [staffUser, referrals, allServices, deptResponse, appointments, totalStudents] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        include: { department: true },
      }),
      listReferrals(),
      listAdminServices(),
      listDepartments(),
      prisma.appointment.findMany({
        include: { user: { include: { studentProfile: true } } },
        orderBy: { scheduledAt: 'asc' },
        take: 200,
      }),
      prisma.user.count({ where: { role: 'STUDENT' } }),
    ]);

  if (!staffUser) {
    throw new NotFoundError('Staff user account not found', 'USER_NOT_FOUND');
  }

  const activeReferrals = referrals.filter((r) => r.status === 'OPEN' || r.status === 'IN_REVIEW');
  const openRequests = referrals.filter((r) => r.status === 'OPEN').length;
  const inReviewRequests = referrals.filter((r) => r.status === 'IN_REVIEW').length;
  const resolvedRequests = referrals.filter((r) => r.status === 'RESOLVED').length;
  const urgentOrHighRequests = activeReferrals.filter(
    (r) => r.urgency === 'URGENT' || r.urgency === 'HIGH',
  ).length;
  const unassignedRequests = activeReferrals.filter((r) => !r.serviceId).length;
  const overdueRequests = activeReferrals.filter((r) => r.isOverdue).length;

  const activeCirclePairs = new Set<string>();
  for (const r of activeReferrals) {
    activeCirclePairs.add(`${r.student.id}:${r.serviceId ?? r.category}`);
  }

  const scheduledAppointmentsList = appointments.filter((a) => a.status === 'SCHEDULED');
  const completedAppointments = appointments.filter((a) => a.status === 'COMPLETED').length;

  const categoryCounts = new Map<SupportRequestCategory, number>();
  for (const cat of SUPPORT_REQUEST_CATEGORIES) {
    categoryCounts.set(cat, 0);
  }
  for (const r of activeReferrals) {
    categoryCounts.set(r.category, (categoryCounts.get(r.category) ?? 0) + 1);
  }

  const activeTotal = activeReferrals.length;
  const byCategory: StaffCategoryBreakdown[] = SUPPORT_REQUEST_CATEGORIES.map((key) => {
    const count = categoryCounts.get(key) ?? 0;
    return {
      key,
      label: CATEGORY_LABELS[key],
      count,
      percent: activeTotal > 0 ? Math.round((count / activeTotal) * 1000) / 10 : 0,
    };
  }).filter((item) => item.count > 0);

  const urgencyWeight = (urgency: string) =>
    urgency === 'URGENT' ? 4 : urgency === 'HIGH' ? 3 : urgency === 'NORMAL' ? 2 : 1;

  const priorityQueue = [...activeReferrals]
    .sort((a, b) => {
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
      const diff = urgencyWeight(b.urgency) - urgencyWeight(a.urgency);
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 8);

  const now = Date.now();
  const upcomingAppointments = scheduledAppointmentsList
    .filter((a) => a.scheduledAt.getTime() >= now - 24 * 60 * 60 * 1000)
    .slice(0, 8)
    .map(toStaffAppointment);

  return {
    staffMember: {
      id: staffUser.id,
      fullName: staffUser.fullName,
      email: staffUser.email,
      role: staffUser.role as StaffDashboardOverview['staffMember']['role'],
      departmentId: staffUser.departmentId,
      departmentName: staffUser.department?.name ?? null,
    },
    counts: {
      activeSupportCircles: activeCirclePairs.size,
      openRequests,
      inReviewRequests,
      resolvedRequests,
      urgentOrHighRequests,
      unassignedRequests,
      overdueRequests,
      scheduledAppointments: scheduledAppointmentsList.length,
      completedAppointments,
      totalStudents,
      departmentCount: deptResponse.departments.filter((d) => d.isActive).length,
    },
    byCategory,
    services: allServices.filter((s) => s.isActive),
    departments: deptResponse.departments,
    priorityQueue,
    upcomingAppointments,
  };
}

export async function listStaffReferrals() {
  return listReferrals();
}

export async function updateStaffReferral(id: string, input: UpdateReferralInput) {
  return updateReferral(id, input);
}

export async function listStaffAppointments(): Promise<StaffAppointment[]> {
  const rows = await prisma.appointment.findMany({
    include: {
      user: {
        include: { studentProfile: true },
      },
    },
    orderBy: [{ scheduledAt: 'asc' }],
    take: 500,
  });

  return rows.map(toStaffAppointment);
}

export async function updateStaffAppointment(
  id: string,
  input: UpdateStaffAppointmentInput,
): Promise<StaffAppointment> {
  const existing = await prisma.appointment.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Appointment not found', 'APPOINTMENT_NOT_FOUND');
  }

  const updated = await prisma.appointment.update({
    where: { id },
    data: {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    include: {
      user: {
        include: { studentProfile: true },
      },
    },
  });

  return toStaffAppointment(updated);
}

export async function listStaffDepartments() {
  return listDepartments();
}

export async function listStaffServices() {
  const services = await listAdminServices();
  return services.filter((s) => s.isActive);
}

export async function listStaffStudents(): Promise<StaffStudentRow[]> {
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: {
      studentProfile: {
        include: { departmentRecord: true },
      },
      supportRequests: {
        select: { status: true },
      },
      appointments: {
        select: { status: true },
      },
    },
    orderBy: { fullName: 'asc' },
    take: 500,
  });

  return students.map((student) => {
    const profile = student.studentProfile;
    const openRequests = student.supportRequests.filter(
      (r) => r.status === 'OPEN' || r.status === 'IN_REVIEW',
    ).length;
    const resolvedRequests = student.supportRequests.filter((r) => r.status === 'RESOLVED').length;
    const scheduledAppointments = student.appointments.filter((a) => a.status === 'SCHEDULED').length;
    const completedAppointments = student.appointments.filter((a) => a.status === 'COMPLETED').length;

    return {
      id: student.id,
      fullName: student.fullName,
      email: student.email,
      username: student.username,
      isActive: student.isActive,
      studentIdentifier: profile?.studentIdentifier ?? null,
      department: profile?.departmentRecord?.name ?? profile?.department ?? null,
      departmentId: profile?.departmentId ?? null,
      yearOfStudy: profile?.yearOfStudy ?? null,
      openRequests,
      resolvedRequests,
      scheduledAppointments,
      completedAppointments,
      createdAt: student.createdAt.toISOString(),
    };
  });
}
