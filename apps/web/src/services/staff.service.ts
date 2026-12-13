import type { QueryClient } from '@tanstack/react-query';
import type {
  AdminDepartmentsResponse,
  AdminReferral,
  AdminServiceConfig,
  StaffAppointment,
  StaffDashboardOverview,
  StaffStudentRow,
  UpdateReferralInput,
  UpdateStaffAppointmentInput,
} from '@student-wellbeing/shared';
import { apiFetch } from '@/lib/api';

export async function fetchStaffDashboard(): Promise<StaffDashboardOverview> {
  return apiFetch<StaffDashboardOverview>('/api/staff/dashboard');
}

export async function fetchStaffReferrals(): Promise<AdminReferral[]> {
  const data = await apiFetch<{ referrals: AdminReferral[] }>('/api/staff/referrals');
  return data.referrals;
}

export async function updateStaffReferral(
  id: string,
  input: UpdateReferralInput,
): Promise<AdminReferral> {
  const data = await apiFetch<{ referral: AdminReferral }>(`/api/staff/referrals/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.referral;
}

export async function fetchStaffAppointments(): Promise<StaffAppointment[]> {
  const data = await apiFetch<{ appointments: StaffAppointment[] }>('/api/staff/appointments');
  return data.appointments;
}

export async function updateStaffAppointment(
  id: string,
  input: UpdateStaffAppointmentInput,
): Promise<StaffAppointment> {
  const data = await apiFetch<{ appointment: StaffAppointment }>(`/api/staff/appointments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.appointment;
}

export async function fetchStaffDepartments(): Promise<AdminDepartmentsResponse> {
  return apiFetch<AdminDepartmentsResponse>('/api/staff/departments');
}

export async function fetchStaffServices(): Promise<AdminServiceConfig[]> {
  const data = await apiFetch<{ services: AdminServiceConfig[] }>('/api/staff/services');
  return data.services;
}

export async function fetchStaffStudents(): Promise<StaffStudentRow[]> {
  const data = await apiFetch<{ students: StaffStudentRow[] }>('/api/staff/students');
  return data.students;
}

export async function invalidateCrossPortalQueries(queryClient: QueryClient): Promise<void> {
  const keys = [
    'staff-dashboard',
    'staff-referrals',
    'staff-appointments',
    'staff-departments',
    'staff-services',
    'staff-students',
    'admin-referrals',
    'admin-reports',
    'admin-departments',
    'admin-services',
    'admin-users',
    'student-portal-overview',
    'student-support-requests',
    'student-appointments',
    'student-directory',
  ];
  await Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
}
