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

