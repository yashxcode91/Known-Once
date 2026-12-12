import type {
  CreateAppointmentInput,
  CreateSupportRequestInput,
  GuidanceResourcesResponse,
  SafeAppointment,
  SafeSupportRequest,
  StudentDirectoryResponse,
  StudentPortalOverview,
  StudentProfileResponse,
  UpdateStudentProfileInput,
} from '@student-wellbeing/shared';
import { apiFetch } from '@/lib/api';

export async function fetchStudentPortalOverview(): Promise<StudentPortalOverview> {
  return apiFetch<StudentPortalOverview>('/api/student/portal');
}

export async function updateStudentProfile(
  input: UpdateStudentProfileInput,
): Promise<StudentProfileResponse> {
  return apiFetch<StudentProfileResponse>('/api/student/profile', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export async function fetchSupportRequests(): Promise<SafeSupportRequest[]> {
  const data = await apiFetch<{ requests: SafeSupportRequest[] }>('/api/student/support-requests');
  return data.requests;
}

export async function createSupportRequest(
  input: CreateSupportRequestInput,
): Promise<SafeSupportRequest> {
  const data = await apiFetch<{ request: SafeSupportRequest }>('/api/student/support-requests', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.request;
}

export async function cancelSupportRequest(id: string): Promise<SafeSupportRequest> {
  const data = await apiFetch<{ request: SafeSupportRequest }>(
    `/api/student/support-requests/${id}/cancel`,
    { method: 'POST' },
  );
  return data.request;
}

export async function fetchAppointments(): Promise<SafeAppointment[]> {
  const data = await apiFetch<{ appointments: SafeAppointment[] }>('/api/student/appointments');
  return data.appointments;
}

export async function createAppointment(
  input: CreateAppointmentInput,
): Promise<SafeAppointment> {
  const data = await apiFetch<{ appointment: SafeAppointment }>('/api/student/appointments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.appointment;
}

export async function cancelAppointment(id: string): Promise<SafeAppointment> {
  const data = await apiFetch<{ appointment: SafeAppointment }>(
    `/api/student/appointments/${id}/cancel`,
    { method: 'POST' },
  );
  return data.appointment;
}

export async function fetchStudentDirectory(): Promise<StudentDirectoryResponse['services']> {
  const data = await apiFetch<StudentDirectoryResponse>('/api/student/directory');
  return data.services;
}

export async function fetchGuidanceResources(): Promise<GuidanceResourcesResponse['resources']> {
  const data = await apiFetch<GuidanceResourcesResponse>('/api/student/resources');
  return data.resources;
}
