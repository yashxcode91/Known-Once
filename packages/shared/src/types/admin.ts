import type { SafeUser } from './auth.js';
import type {
  AppointmentStatus,
  SupportRequestCategory,
  SupportRequestStatus,
  SupportService,
} from '../constants/studentCatalog.js';

export interface AdminDepartment {
  id: string;
  name: string;
  code: string;
  category: SupportRequestCategory | null;
  description: string | null;
  location: string | null;
  leadName: string | null;
  capacityPercent: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  stats: {
    students: number;
    supportStaff: number;
    openReferrals: number;
    scheduledAppointments: number;
  };
}

export interface AdminDepartmentsResponse {
  departments: AdminDepartment[];
  summary: {
    totalDepartments: number;
    activeDepartments: number;
    assignedStudents: number;
    unassignedStudents: number;
    linkedSupportStaff: number;
  };
}

export interface AdminReferral {
  id: string;
  title: string;
  description: string;
  category: SupportRequestCategory;
  serviceId: string | null;
  serviceName: string | null;
  urgency: string;
  status: SupportRequestStatus;
  preferredContact: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  isOverdue: boolean;
  student: {
    id: string;
    fullName: string;
    email: string;
    username: string | null;
    department: string | null;
    yearOfStudy: number | null;
  };
}

export interface AdminReferralsResponse {
  referrals: AdminReferral[];
}

export interface AdminUserRow extends SafeUser {
  departmentId: string | null;
  departmentName: string | null;
}

export interface AdminUsersResponse {
  users: AdminUserRow[];
  stats: {
    totalUsers: number;
    students: number;
    supportStaff: number;
    administrators: number;
    activeUsers: number;
    inactiveUsers: number;
    unverifiedEmails: number;
  };
}

export interface AdminServiceConfig extends SupportService {
  slug: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReportBreakdownItem {
  key: string;
  label: string;
  count: number;
  percent: number;
}

export interface ReportTrendPoint {
  date: string;
  label: string;
  count: number;
}

export interface AdminReports {
  generatedDays: number;
  totals: {
    totalRequests: number;
    openRequests: number;
    inReviewRequests: number;
    resolvedRequests: number;
    cancelledRequests: number;
    overdueRequests: number;
    unassignedRequests: number;
    activeSupportCircles: number;
    resolutionRatePercent: number;
    medianResolutionDays: number | null;
  };
  window: {
    days: number;
    totalRequests: number;
    byCategory: ReportBreakdownItem[];
    byStatus: ReportBreakdownItem[];
    trend: ReportTrendPoint[];
  };
  appointments: {
    total: number;
    scheduled: number;
    upcoming: number;
    completed: number;
    cancelled: number;
    byService: ReportBreakdownItem[];
  };
  students: {
    totalStudents: number;
    profilesCompleted: number;
    profileCompletionRatePercent: number;
  };
  departments: {
    total: number;
    active: number;
  };
  services: {
    total: number;
    active: number;
  };
}

export type { AppointmentStatus };
