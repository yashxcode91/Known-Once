import type {
  AppointmentMode,
  AppointmentStatus,
  SupportRequestCategory,
} from '../constants/studentCatalog.js';
import type { AdminDepartment, AdminReferral, AdminServiceConfig } from './admin.js';
import type { Role } from '../constants/roles.js';

export interface StaffAppointment {
  id: string;
  serviceId: string;
  serviceName: string;
  scheduledAt: string;
  mode: AppointmentMode;
  notes: string | null;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
  student: {
    id: string;
    fullName: string;
    email: string;
    username: string | null;
    department: string | null;
    yearOfStudy: number | null;
  };
}

export interface StaffStudentRow {
  id: string;
  fullName: string;
  email: string;
  username: string | null;
  isActive: boolean;
  studentIdentifier: string | null;
  department: string | null;
  departmentId: string | null;
  yearOfStudy: number | null;
  openRequests: number;
  resolvedRequests: number;
  scheduledAppointments: number;
  completedAppointments: number;
  createdAt: string;
}

export interface StaffCategoryBreakdown {
  key: SupportRequestCategory;
  label: string;
  count: number;
  percent: number;
}

export interface StaffDashboardOverview {
  staffMember: {
    id: string;
    fullName: string;
    email: string;
    role: Role;
    departmentId: string | null;
    departmentName: string | null;
  };
  counts: {
    activeSupportCircles: number;
    openRequests: number;
    inReviewRequests: number;
    resolvedRequests: number;
    urgentOrHighRequests: number;
    unassignedRequests: number;
    overdueRequests: number;
    scheduledAppointments: number;
    completedAppointments: number;
    totalStudents: number;
    departmentCount: number;
  };
  byCategory: StaffCategoryBreakdown[];
  services: AdminServiceConfig[];
  departments: AdminDepartment[];
  priorityQueue: AdminReferral[];
  upcomingAppointments: StaffAppointment[];
}
