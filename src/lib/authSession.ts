/**
 * HARA TROS - Client Auth Session & Authenticated Fetch Helper
 * Menyimpan token sesi hanya di memori JS (bukan localStorage/sessionStorage)
 * dan mengandalkan cookie HttpOnly server untuk persistensi sesi yang aman.
 */

const LEGACY_TOKEN_STORAGE_KEY = 'hara_tros_session_token_v1';
let inMemoryToken: string | null = null;
let legacyPurged = false;

function purgeLegacyStorageToken(): void {
  if (legacyPurged || typeof window === 'undefined') return;
  legacyPurged = true;
  try {
    sessionStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage access errors
  }
}

export function getAuthToken(): string | null {
  purgeLegacyStorageToken();
  return inMemoryToken;
}

export function setAuthToken(token: string | null | undefined, _persist = true): void {
  purgeLegacyStorageToken();
  inMemoryToken = token ? String(token).trim() || null : null;
}

export function clearAuthToken(): void {
  inMemoryToken = null;
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'HaraTROS',
    ...(extra || {}),
  };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const token = getAuthToken();
  const headers = new Headers(init?.headers || {});
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'HaraTROS');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(input, {
    ...init,
    credentials: init?.credentials ?? 'same-origin',
    headers,
  });
}
