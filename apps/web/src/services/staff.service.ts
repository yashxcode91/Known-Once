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

