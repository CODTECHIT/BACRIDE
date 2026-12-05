export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://18.60.98.148';

const TOKEN_KEY = 'bacride_admin_access_token';
const USER_KEY = 'bacride_admin_user';

export interface AdminUser {
  id: string;
  name: string | null;
  email?: string | null;
  role: 'CUSTOMER' | 'RIDER' | 'ADMIN' | 'SUBADMIN';
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AdminUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export function saveAuthSession(data: { accessToken: string; user: AdminUser }) {
  localStorage.setItem(TOKEN_KEY, data.accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: { message?: string };
  };

  if (!res.ok || payload.success === false) {
    if (res.status === 401) {
      clearAuthSession();
    }
    throw new Error(payload.error?.message || `Request failed (${res.status})`);
  }

  return (payload.data !== undefined ? payload.data : payload) as T;
}
