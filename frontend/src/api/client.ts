/** Typed API client generated from the backend's OpenAPI spec (`npm run api:generate`). */
import createClient from 'openapi-fetch';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { paths } from './schema';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
const TOKEN_KEY = 'dm-token';
const USER_KEY = 'dm-user';

export type StoredUser = { email?: string; name?: string };

// Login token: session storage on web (cleared when the tab closes), secure store on Android.
let memoryToken: string | null = null;
let memoryUser: StoredUser | null = null;

export async function loadUser(): Promise<StoredUser | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? window.sessionStorage.getItem(USER_KEY)
        : await SecureStore.getItemAsync(USER_KEY);
    memoryUser = raw ? JSON.parse(raw) : null;
  } catch {
    memoryUser = null;
  }
  return memoryUser;
}

export async function saveUser(user: StoredUser | null): Promise<void> {
  memoryUser = user;
  try {
    const raw = user ? JSON.stringify(user) : null;
    if (Platform.OS === 'web') {
      if (raw) window.sessionStorage.setItem(USER_KEY, raw);
      else window.sessionStorage.removeItem(USER_KEY);
    } else if (raw) await SecureStore.setItemAsync(USER_KEY, raw);
    else await SecureStore.deleteItemAsync(USER_KEY);
  } catch {
    /* ignore */
  }
}

export async function loadToken(): Promise<string | null> {
  try {
    memoryToken =
      Platform.OS === 'web'
        ? window.sessionStorage.getItem(TOKEN_KEY)
        : await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    memoryToken = null;
  }
  return memoryToken;
}

export async function saveToken(token: string | null): Promise<void> {
  memoryToken = token;
  try {
    if (Platform.OS === 'web') {
      if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
      else window.sessionStorage.removeItem(TOKEN_KEY);
    } else if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    /* the in-memory token still works for this session */
  }
}

/** Platform role from the login token ("MEMBER" or "ADMIN"). Moderator rights are per community and
 *  come from GET /auth/me. */
export function tokenRole(): string | null {
  if (!memoryToken) return null;
  try {
    const part = memoryToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(globalThis.atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '=')));
    return typeof json.role === 'string' ? json.role : null;
  } catch {
    return null;
  }
}

/**
 * Multipart photo upload (POST /items/{id}/photos, POST /transactions/{id}/photos).
 * `uri` comes from expo-image-picker: a file:// path on Android, a blob: or data: URL on the web.
 */
export async function uploadPhoto(path: string, uri: string, fields: Record<string, string> = {}) {
  const form = new FormData();
  const name = `photo-${Date.now()}.jpg`;
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, name);
  } else {
    form.append('file', { uri, name, type: 'image/jpeg' } as unknown as Blob);
  }
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    method: 'POST',
    headers: memoryToken ? { Authorization: `Bearer ${memoryToken}` } : {},
    body: form,
  });
  const body = await res.json().catch(() => null);
  if (res.status === 401) sessionLost();
  if (!res.ok) throw new ApiError(res.status, errorMessage(body));
  return body as { id: string; url: string; expires_at: number; mime_type: string };
}

export const api = createClient<paths>({ baseUrl: API_URL });

/** Called once when the server stops accepting the stored token (it expired or was revoked), so the
 *  app can sign out and say why instead of failing screen by screen. Set by AuthProvider. */
let onSessionLost: (() => void) | null = null;
export function setSessionLostHandler(fn: (() => void) | null) {
  onSessionLost = fn;
}
function sessionLost() {
  if (memoryToken) onSessionLost?.();
}

api.use({
  onRequest({ request }) {
    // A call that brings its own Authorization (the scheduled-jobs token) keeps it.
    if (memoryToken && !request.headers.has('Authorization')) request.headers.set('Authorization', `Bearer ${memoryToken}`);
    return request;
  },
  onResponse({ request, response }) {
    // A 401 on our own token means the session is over. Login, and calls with their own token, are not.
    if (response.status === 401 && !request.url.includes('/auth/login') && request.headers.get('Authorization') === `Bearer ${memoryToken}`)
      sessionLost();
    return response;
  },
});

/** Turns an openapi-fetch error body into a readable message. */
export function errorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'detail' in error) {
    const detail = (error as { detail: unknown }).detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) return detail.map((d) => d?.msg ?? String(d)).join('; ');
  }
  return 'Something went wrong. Please try again.';
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Unwraps `{ data, error, response }` from openapi-fetch, throwing ApiError on failure. */
export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.error !== undefined || result.data === undefined) {
    throw new ApiError(result.response.status, errorMessage(result.error));
  }
  return result.data;
}
