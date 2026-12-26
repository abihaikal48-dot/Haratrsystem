import { describe, it, expect } from 'vitest';
import {
  signSessionToken,
  verifySessionToken,
  hashPasswordScrypt,
  verifyPasswordAgainstStored,
  validateGoogleWebhookUrl,
  validateSupabaseProjectUrl,
} from '../api/_lib/security';

describe('Backend Security: Session Tokens, Password Hashing & URL Guards', () => {
  it('signs and verifies valid HMAC session tokens', () => {
    const token = signSessionToken({
      id: 'usr-admin',
      nama: 'Administrator HQ',
      email: 'admin@harachicken.com',
      role: 'Admin',
      kode_outlet: 'Kantor Lempongsari',
    });

    const verified = verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.id).toBe('usr-admin');
    expect(verified?.role).toBe('Admin');
  });

  it('rejects tampered or expired session tokens', () => {
    const token = signSessionToken({
      id: 'usr-trainer',
      nama: 'Haikal',
      email: 'haikal@harachicken.com',
      role: 'Trainer',
      kode_outlet: 'Kantor Lempongsari',
    });

    // Tamper payload role from Trainer -> Admin
    const [h, p, s] = token.split('.');
    const decoded = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
    decoded.role = 'Admin';
    const tamperedPayload = Buffer.from(JSON.stringify(decoded)).toString('base64url');
    expect(verifySessionToken(`${h}.${tamperedPayload}.${s}`)).toBeNull();

    // Expired token
    const expired = signSessionToken(
      {
        id: 'usr-old',
        nama: 'Old User',
        email: 'old@harachicken.com',
        role: 'Trainer',
        kode_outlet: 'HC-01',
      },
      -10
    );
    expect(verifySessionToken(expired)).toBeNull();
  });

  it('hashes passwords with unique salts using scrypt and verifies accurately', () => {
    const hash1 = hashPasswordScrypt('RahasiaHara2026!');
    const hash2 = hashPasswordScrypt('RahasiaHara2026!');
    expect(hash1.startsWith('scrypt$')).toBe(true);
    expect(hash1).not.toBe(hash2);
    expect(verifyPasswordAgainstStored('RahasiaHara2026!', hash1)).toBe(true);
    expect(verifyPasswordAgainstStored('SalahPassword', hash1)).toBe(false);
  });

  it('allows only official HTTPS Google Apps Script webhook URLs', () => {
    expect(
      validateGoogleWebhookUrl('https://script.google.com/macros/s/AKfycb123456/exec').valid
    ).toBe(true);

    // Block non-HTTPS, private IPs, and arbitrary external hosts
    expect(validateGoogleWebhookUrl('http://script.google.com/macros/s/abc/exec').valid).toBe(false);
    expect(validateGoogleWebhookUrl('https://169.254.169.254/latest/meta-data').valid).toBe(false);
    expect(validateGoogleWebhookUrl('https://localhost:3000/api/db/init').valid).toBe(false);
    expect(validateGoogleWebhookUrl('https://evil.example.com/macros/s/abc').valid).toBe(false);
    expect(validateGoogleWebhookUrl('https://script.google.com/not-macros').valid).toBe(false);
  });

  it('allows only official HTTPS Supabase project URLs', () => {
    expect(validateSupabaseProjectUrl('https://hunafmbuefjnizcffwgp.supabase.co').valid).toBe(true);
    expect(validateSupabaseProjectUrl('http://hunafmbuefjnizcffwgp.supabase.co').valid).toBe(false);
    expect(validateSupabaseProjectUrl('https://127.0.0.1:54321').valid).toBe(false);
  });

  it('builds secure SameSite=None Partitioned cookies on HTTPS and validates CSRF origins', async () => {
    const { buildSessionCookieHeader, isCookieMutationOriginValid } = await import(
      '../api/_lib/security'
    );
    const httpsCookie = buildSessionCookieHeader(
      { headers: { 'x-forwarded-proto': 'https' } },
      'tok-123',
      3600
    );
    expect(httpsCookie).toContain('HttpOnly');
    expect(httpsCookie).toContain('Secure');
    expect(httpsCookie).toContain('SameSite=None');
    expect(httpsCookie).toContain('Partitioned');

    const localCookie = buildSessionCookieHeader(
      { headers: { 'x-forwarded-proto': 'http' } },
      'tok-123',
      3600
    );
    expect(localCookie).toContain('HttpOnly');
    expect(localCookie).toContain('SameSite=Lax');

    expect(
      isCookieMutationOriginValid({
        method: 'POST',
        headers: {
          cookie: 'hara_session=abc',
          origin: 'https://evil.example.com',
          host: 'app.harachicken.com',
        },
      })
    ).toBe(false);

    expect(
      isCookieMutationOriginValid({
        method: 'POST',
        headers: {
          cookie: 'hara_session=abc',
          origin: 'https://app.harachicken.com',
          host: 'app.harachicken.com',
        },
      })
    ).toBe(true);

    expect(
      isCookieMutationOriginValid({
        method: 'POST',
        headers: {
          cookie: 'hara_session=abc',
          origin: 'https://evil.example.com',
          host: 'app.harachicken.com',
          'x-requested-with': 'HaraTROS',
        },
      })
    ).toBe(true);
  });

  it('validates clean usernames and rejects @ko@prambanan or whitespace', async () => {
    const { validateCleanUsername } = await import('../api/_lib/security');
    expect(validateCleanUsername('@ko@prambanan').valid).toBe(false);
    expect(validateCleanUsername('ko prambanan').valid).toBe(false);
    expect(validateCleanUsername('@admin').valid).toBe(false);
    expect(validateCleanUsername('ko.prambanan').valid).toBe(true);
    expect(validateCleanUsername('trainer_haikal-1').valid).toBe(true);
    expect(validateCleanUsername('').valid).toBe(true);
  });

  it('generates, hashes, and verifies exam session PINs case-insensitively', async () => {
    const { generateExamPin, hashExamPin, verifyExamPin } = await import('../api/_lib/security');
    const pin = generateExamPin(6);
    expect(pin).toHaveLength(6);
    const hash = hashExamPin(pin);
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(verifyExamPin(pin.toLowerCase(), hash)).toBe(true);
    expect(verifyExamPin(pin, hash)).toBe(true);
    expect(verifyExamPin('WRONG1', hash)).toBe(false);
  });
});
