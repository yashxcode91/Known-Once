export const ROLES = {
  STUDENT: 'STUDENT',
  SUPPORT_STAFF: 'SUPPORT_STAFF',
  ADMIN: 'ADMIN',
  // Extensible future roles:
  // COUNSELLOR: 'COUNSELLOR',
  // ACADEMIC_MENTOR: 'ACADEMIC_MENTOR',
  // FINANCIAL_SUPPORT: 'FINANCIAL_SUPPORT',
  // CASE_MANAGER: 'CASE_MANAGER',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: Role[] = Object.values(ROLES);

export const DEFAULT_REGISTRATION_ROLE: Role = ROLES.STUDENT;

export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Student',
  SUPPORT_STAFF: 'Support Staff',
  ADMIN: 'Administrator',
};
