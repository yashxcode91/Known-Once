import type {
  AdminDepartmentsResponse,
  AdminReferral,
  AdminReports,
  AdminServiceConfig,
  AdminUserRow,
  AdminUsersResponse,
  CreateDepartmentInput,
  CreateServiceInput,
  UpdateAdminUserInput,
  UpdateDepartmentInput,
  UpdateReferralInput,
  UpdateServiceInput,
} from '@student-wellbeing/shared';
import { apiFetch } from '@/lib/api';

export async function fetchDepartments(): Promise<AdminDepartmentsResponse> {
  return apiFetch<AdminDepartmentsResponse>('/api/admin/departments');
}

export async function createDepartment(input: CreateDepartmentInput): Promise<void> {
  await apiFetch('/api/admin/departments', { method: 'POST', body: JSON.stringify(input) });
}

export async function updateDepartment(id: string, input: UpdateDepartmentInput): Promise<void> {
  await apiFetch(`/api/admin/departments/${id}`, { method: 'PUT', body: JSON.stringify(input) });
}

export async function deactivateDepartment(id: string): Promise<void> {
  await apiFetch(`/api/admin/departments/${id}`, { method: 'DELETE' });
}

export async function fetchReferrals(): Promise<AdminReferral[]> {
  const data = await apiFetch<{ referrals: AdminReferral[] }>('/api/admin/referrals');
  return data.referrals;
}

export async function updateReferral(id: string, input: UpdateReferralInput): Promise<AdminReferral> {
  const data = await apiFetch<{ referral: AdminReferral }>(`/api/admin/referrals/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.referral;
}

export async function fetchAdminUsers(): Promise<AdminUsersResponse> {
  return apiFetch<AdminUsersResponse>('/api/admin/users');
}

export async function updateAdminUser(id: string, input: UpdateAdminUserInput): Promise<AdminUserRow> {
  const data = await apiFetch<{ user: AdminUserRow }>(`/api/admin/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function fetchAdminServices(): Promise<AdminServiceConfig[]> {
  const data = await apiFetch<{ services: AdminServiceConfig[] }>('/api/admin/services');
  return data.services;
}

export async function createAdminService(input: CreateServiceInput): Promise<AdminServiceConfig> {
  const data = await apiFetch<{ service: AdminServiceConfig }>('/api/admin/services', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.service;
}

export async function updateAdminService(slug: string, input: UpdateServiceInput): Promise<AdminServiceConfig> {
  const data = await apiFetch<{ service: AdminServiceConfig }>(`/api/admin/services/${slug}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.service;
}

export async function deleteAdminService(slug: string): Promise<void> {
  await apiFetch(`/api/admin/services/${slug}`, { method: 'DELETE' });
}

export async function fetchAdminReports(days: number): Promise<AdminReports> {
  return apiFetch<AdminReports>(`/api/admin/reports?days=${days}`);
}
