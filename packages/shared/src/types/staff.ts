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

