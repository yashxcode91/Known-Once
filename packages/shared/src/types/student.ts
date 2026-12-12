import type { SafeStudentProfile, SafeUser } from './auth.js';
import type {
  AppointmentMode,
  AppointmentStatus,
  GuidanceResource,
  SupportRequestCategory,
  SupportRequestStatus,
  SupportRequestUrgency,
  SupportService,
} from '../constants/studentCatalog.js';

export interface SafeSupportRequest {
  id: string;
  title: string;
  description: string;
  category: SupportRequestCategory;
  serviceId: string | null;
  serviceName: string | null;
  urgency: SupportRequestUrgency;
  status: SupportRequestStatus;
  preferredContact: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SafeAppointment {
  id: string;
  serviceId: string;
  serviceName: string;
  scheduledAt: string;
  mode: AppointmentMode;
  notes: string | null;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StudentPortalOverview {
  scope: 'student';
  userId: string;
  role: string;
  message: string;
  counts: {
    activeSupportCircles: number;
    openHelpRequests: number;
    upcomingAppointments: number;
  };
  profile: {
    department: string | null;
    yearOfStudy: number | null;
    studentIdentifier: string | null;
    completed: boolean;
  };
  upcomingAppointments: SafeAppointment[];
  recentRequests: SafeSupportRequest[];
  services: SupportService[];
}

export interface StudentDirectoryResponse {
  services: SupportService[];
}

export interface GuidanceResourcesResponse {
  resources: GuidanceResource[];
}

export interface StudentProfileResponse {
  user: SafeUser;
  studentProfile: SafeStudentProfile;
}
