import type { AuthResponse, LoginInput, RegisterInput, SafeUser } from '@student-wellbeing/shared';
import { apiFetch } from '@/lib/api';

export async function fetchCurrentUser(): Promise<SafeUser> {
  const data = await apiFetch<AuthResponse>('/api/auth/me');
  return data.user;
}

export async function loginRequest(input: LoginInput): Promise<SafeUser> {
  const data = await apiFetch<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function registerRequest(input: RegisterInput): Promise<SafeUser> {
  const data = await apiFetch<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  await apiFetch('/api/auth/logout', {
    method: 'POST',
  });
}
