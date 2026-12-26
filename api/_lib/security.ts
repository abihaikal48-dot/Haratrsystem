import crypto from 'crypto';

export interface SessionUser {
  id: string;
  nama: string;
  email: string;
  role: string;
  kode_outlet: string;
  assigned_outlet_ids?: string[];
}

export interface SessionPayload extends SessionUser {
  iat: number;
  exp: number;
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari operasional lapangan

export const STAFF_ROLES = new Set([
  'Admin',
  'Trainer',
  'Onboarding',
  'RnD',
  'Kepala Outlet',
  'Area Supervisor',
  'SPV Rekrutmen',
]);

export const PUBLIC_EXAM_READ_TABLES = new Set([
  'outlets',
  'kru',
  'onboarding_batches',
  'exam_config',
  'settings',
]);

export const PUBLIC_EXAM_WRITE_TABLES = new Set([
  'hasil_ujian_mingguan',
  'tna',
]);

export const SETTINGS_EDITOR_ROLES = new Set([
  'Admin',
  'Trainer',
  'RnD',
]);

export const EXAM_SESSION_CREATOR_ROLES = new Set([
  'Admin',
  'Trainer',
  'Onboarding',
  'Kepala Outlet',
  'Area Supervisor',
]);

let processFallbackSecret: string | null = null;

function getSessionSecret(): string {
  const configured =
    process.env.SESSION_SECRET ||
    process.env.HARA_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_JWT_SECRET;
  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }
  if (!processFallbackSecret) {
    processFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return processFallbackSecret;
}

export function isHttpsRequest(req: any): boolean {
  const proto = String(req?.headers?.['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  if (req?.secure === true) return true;
  if (process.env.NODE_ENV === 'production') return true;
  return false;
}

export function buildSessionCookieHeader(
  req: any,
  token: string,
  maxAgeSeconds = SESSION_TTL_SECONDS
): string {
  const secure = isHttpsRequest(req);
  const encoded = maxAgeSeconds > 0 ? encodeURIComponent(token) : '';
  const attrs = [
    `hara_session=${encoded}`,
    'Path=/',
    'HttpOnly',
    secure ? 'SameSite=None' : 'SameSite=Lax',
    `Max-Age=${Math.max(0, maxAgeSeconds)}`,
  ];
  if (secure) {
    attrs.push('Secure', 'Partitioned');
  }
  return attrs.join('; ');
}

export function hasBearerAuthorization(req: any): boolean {
  const rawAuth = req?.headers?.authorization || req?.headers?.Authorization;
  return typeof rawAuth === 'string' && rawAuth.toLowerCase().startsWith('bearer ') && rawAuth.slice(7).trim().length > 0;
}

export function isCookieMutationOriginValid(req: any): boolean {
  const method = String(req?.method || 'GET').toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return true;
  // Bearer token auth is immune to browser-attached cookie CSRF
  if (hasBearerAuthorization(req)) return true;
  const rawCookie = req?.headers?.cookie;
  if (typeof rawCookie !== 'string' || !rawCookie.includes('hara_session=')) return true;

  const requestedWith = String(req?.headers?.['x-requested-with'] || '').trim();
  if (requestedWith) return true;

  const origin = String(req?.headers?.origin || '').trim();
  const host = String(req?.headers?.['x-forwarded-host'] || req?.headers?.host || '').split(',')[0].trim();
  if (!origin) return true; // non-browser client / same-origin proxy without Origin header
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

export function signSessionToken(user: SessionUser, ttlSeconds = SESSION_TTL_SECONDS): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadObj: SessionPayload = {
    id: String(user.id || ''),
    nama: String(user.nama || ''),
    email: String(user.email || '').toLowerCase(),
    role: String(user.role || 'Trainer'),
    kode_outlet: String(user.kode_outlet || 'Kantor Lempongsari'),
    assigned_outlet_ids: Array.isArray(user.assigned_outlet_ids)
      ? user.assigned_outlet_ids.map((x) => String(x).trim()).filter(Boolean)
      : undefined,
    iat: nowSec,
    exp: nowSec + ttlSeconds,
  };
  const payload = base64UrlEncode(JSON.stringify(payloadObj));
  const data = `${header}.${payload}`;
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(data).digest();
  return `${data}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  try {
    const data = `${headerB64}.${payloadB64}`;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', getSessionSecret()).update(data).digest()
    );
    const sigBuf = Buffer.from(sigB64, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(base64UrlDecode(payloadB64)) as SessionPayload;
    if (!decoded || !decoded.id || !decoded.role) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof decoded.exp === 'number' && decoded.exp < nowSec) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: any): string | null {
  const rawAuth = req?.headers?.authorization || req?.headers?.Authorization;
  if (typeof rawAuth === 'string' && rawAuth.toLowerCase().startsWith('bearer ')) {
    const token = rawAuth.slice(7).trim();
    if (token) return token;
  }
  const rawCookie = req?.headers?.cookie;
  if (typeof rawCookie === 'string') {
    const match = rawCookie.match(/(?:^|;\s*)hara_session=([^;]+)/);
    if (match?.[1]) {
      return decodeURIComponent(match[1]);
    }
  }
  return null;
}

export function getSessionFromRequest(req: any): SessionPayload | null {
  const token = extractBearerToken(req);
  return verifySessionToken(token);
}

export function sendSecurityError(res: any, statusCode: number, message: string) {
  res.statusCode = statusCode;
  res.setHeader?.('Content-Type', 'application/json');
  res.end(JSON.stringify({ success: false, message }));
}

export function requireAuth(req: any, res: any): SessionPayload | null {
  const session = getSessionFromRequest(req);
  if (!session) {
    sendSecurityError(
      res,
      401,
      'Sesi login tidak valid atau telah kedaluwarsa. Silakan masuk ulang untuk melanjutkan.'
    );
    return null;
  }
  return session;
}

export function requireRole(
  req: any,
  res: any,
  allowedRoles: Iterable<string>
): SessionPayload | null {
  const session = requireAuth(req, res);
  if (!session) return null;
  const allowedSet = new Set(allowedRoles);
  if (!allowedSet.has(session.role)) {
    sendSecurityError(
      res,
      403,
      `Akses ditolak. Peran "${session.role}" tidak memiliki wewenang untuk tindakan ini.`
    );
    return null;
  }
  return session;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex');
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordAgainstStored(inputPass: string, storedSecret: string): boolean {
  const cleanInput = String(inputPass || '').trim();
  const cleanStored = String(storedSecret || '').trim();
  if (!cleanInput || !cleanStored) return false;

  if (cleanStored.startsWith('scrypt$')) {
    const parts = cleanStored.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    try {
      const derived = crypto.scryptSync(cleanInput, salt, 64);
      const expected = Buffer.from(hexHash, 'hex');
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  }

  if (cleanStored.startsWith('pbkdf2$')) {
    const parts = cleanStored.split('$');
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    try {
      const derived = crypto.pbkdf2Sync(cleanInput, salt, 100000, 32, 'sha256');
      const expected = Buffer.from(hexHash, 'hex');
      if (derived.length !== expected.length) return false;
      return crypto.timingSafeEqual(derived, expected);
    } catch {
      return false;
    }
  }

  // Legacy plaintext compatibility for rows edited directly in Supabase Table Editor
  const a = Buffer.from(cleanInput, 'utf8');
  const b = Buffer.from(cleanStored, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const ALLOWED_WEBHOOK_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com',
]);

export function validateGoogleWebhookUrl(rawUrl: string | null | undefined): {
  valid: boolean;
  normalizedUrl: string;
  reason?: string;
} {
  const clean = String(rawUrl || '').trim();
  if (!clean) {
    return { valid: false, normalizedUrl: '', reason: 'URL Webhook belum diatur.' };
  }

  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        normalizedUrl: '',
        reason: 'URL Webhook wajib menggunakan protokol HTTPS yang aman.',
      };
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!ALLOWED_WEBHOOK_HOSTS.has(hostname)) {
      return {
        valid: false,
        normalizedUrl: '',
        reason: 'URL Webhook hanya diizinkan ke domain resmi Google Apps Script (script.google.com).',
      };
    }
    if (!parsed.pathname.startsWith('/macros/')) {
      return {
        valid: false,
        normalizedUrl: '',
        reason: 'Path Webhook harus merujuk ke endpoint Web App /macros/... yang valid.',
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, normalizedUrl: '', reason: 'Format URL Webhook tidak valid.' };
  }
}

export function validateSupabaseProjectUrl(rawUrl: string | null | undefined): {
  valid: boolean;
  normalizedUrl: string;
  reason?: string;
} {
  const clean = String(rawUrl || '').trim();
  if (!clean) {
    return { valid: false, normalizedUrl: '', reason: 'Project URL Supabase wajib diisi.' };
  }
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') {
      return { valid: false, normalizedUrl: '', reason: 'Project URL Supabase wajib menggunakan HTTPS.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (!host.endsWith('.supabase.co') && !host.endsWith('.supabase.in')) {
      return {
        valid: false,
        normalizedUrl: '',
        reason: 'Host Project URL harus menggunakan domain resmi Supabase (*.supabase.co).',
      };
    }
    return { valid: true, normalizedUrl: parsed.origin };
  } catch {
    return { valid: false, normalizedUrl: '', reason: 'Format Project URL Supabase tidak valid.' };
  }
}

export function normalizeUsername(raw: string | null | undefined): string {
  return String(raw || '').trim().toLowerCase();
}

export function validateCleanUsername(raw: string | null | undefined): {
  valid: boolean;
  username: string;
  reason?: string;
} {
  const clean = normalizeUsername(raw);
  if (!clean) {
    return { valid: true, username: '' };
  }
  if (/\s/.test(clean)) {
    return {
      valid: false,
      username: clean,
      reason: 'Username tidak boleh mengandung spasi.',
    };
  }
  if (clean.includes('@')) {
    return {
      valid: false,
      username: clean,
      reason: 'Username tidak boleh mengandung simbol "@". Gunakan huruf kecil, angka, titik, garis bawah, atau tanda hubung.',
    };
  }
  if (!/^[a-z0-9][a-z0-9._-]{1,48}[a-z0-9]$/.test(clean) && !/^[a-z0-9]{2,3}$/.test(clean)) {
    return {
      valid: false,
      username: clean,
      reason: 'Format username tidak valid (minimal 2 karakter: huruf kecil, angka, ".", "_", atau "-").',
    };
  }
  return { valid: true, username: clean };
}

export function generateExamPin(length = 6): string {
  const digits = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = crypto.randomBytes(Math.max(6, length));
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += digits[bytes[i] % digits.length];
  }
  return out;
}

export function hashExamPin(pin: string): string {
  const clean = String(pin || '').trim().toUpperCase();
  return hashPasswordScrypt(clean);
}

export function verifyExamPin(inputPin: string, storedHash: string): boolean {
  const clean = String(inputPin || '').trim().toUpperCase();
  if (!clean || !storedHash) return false;
  return verifyPasswordAgainstStored(clean, storedHash);
}
