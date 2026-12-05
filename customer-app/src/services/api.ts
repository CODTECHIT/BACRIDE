export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://18.60.98.148';

export interface CustomerUser {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  preferredLang?: string;
  referralCode?: string;
  avatarUrl?: string | null;
  walletBalance?: number;
}

const TOKEN_KEY = 'bacride_access_token';
const REFRESH_KEY = 'bacride_refresh_token';
const USER_KEY = 'bacride_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): CustomerUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CustomerUser;
  } catch {
    return null;
  }
}

export function saveAuthSession(data: {
  accessToken: string;
  refreshToken: string;
  user: CustomerUser;
}) {
  localStorage.setItem(TOKEN_KEY, data.accessToken);
  localStorage.setItem(REFRESH_KEY, data.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

export function updateStoredUser(user: CustomerUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const message = json?.error?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return json.data as T;
}
