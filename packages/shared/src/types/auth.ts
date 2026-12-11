import type { Role } from '../constants/roles.js';

export interface SafeStudentProfile {
  id: string;
  studentIdentifier: string | null;
  department: string | null;
  yearOfStudy: number | null;
}

export interface SafeUser {
  id: string;
  fullName: string;
  email: string;
  username: string | null;
  avatarUrl?: string | null;
  role: Role;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  studentProfile?: SafeStudentProfile | null;
}

export interface AuthResponse {
  user: SafeUser;
}

export interface ApiErrorResponse {
  error: {
    message: string;
    code: string;
    details?: unknown;
  };
}
