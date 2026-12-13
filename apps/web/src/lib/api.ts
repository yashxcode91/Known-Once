import type { ApiErrorResponse } from '@student-wellbeing/shared';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, message: string, code: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : undefined;
}

async function fetchFreshCsrfToken(): Promise<string> {
  const res = await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'include',
  });

  if (!res.ok) {
    throw new Error('Failed to initialize CSRF protection');
  }

  const data = (await res.json()) as { csrfToken: string };
  return data.csrfToken;
}

async function ensureCsrfToken(): Promise<string> {
  const existing = getCookie('XSRF-TOKEN');
  if (existing) return existing;
  return fetchFreshCsrfToken();
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_RETRY_CODES = new Set(['CSRF_TOKEN_INVALID', 'CSRF_TOKEN_MISSING']);

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const isMutating = MUTATING_METHODS.has(method);
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (isMutating) {
    const csrfToken = await ensureCsrfToken();
    headers.set('X-CSRF-Token', csrfToken);
  }

  let response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    let errorData: ApiErrorResponse | null = null;
    try {
      errorData = (await response.json()) as ApiErrorResponse;
    } catch {
      // Non-JSON error response
    }

    // Recover once if the client holds a stale CSRF cookie from an older session.
    if (isMutating && response.status === 403 && errorData?.error?.code && CSRF_RETRY_CODES.has(errorData.error.code)) {
      const freshToken = await fetchFreshCsrfToken();
      headers.set('X-CSRF-Token', freshToken);
      response = await fetch(path, {
        ...options,
        method,
        headers,
        credentials: 'include',
      });
      if (!response.ok) {
        let retryErrorData: ApiErrorResponse | null = null;
        try {
          retryErrorData = (await response.json()) as ApiErrorResponse;
        } catch {
          // Non-JSON error response
        }
        throw new ApiError(
          response.status,
          retryErrorData?.error?.message ?? 'Request failed',
          retryErrorData?.error?.code ?? 'REQUEST_FAILED',
          retryErrorData?.error?.details,
        );
      }
      if (response.status === 204) {
        return undefined as T;
      }
      return (await response.json()) as T;
    }

    throw new ApiError(
      response.status,
      errorData?.error?.message ?? 'Request failed',
      errorData?.error?.code ?? 'REQUEST_FAILED',
      errorData?.error?.details,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
