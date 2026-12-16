import { describe, expect, it } from 'vitest';
import { isBlockedIP, validateAndNormalizeUrl } from '../../src/utils/ssrf.js';
import { createServiceSchema } from '../../src/validators/service.validator.js';
import { registerSchema, updatePasswordSchema } from '../../src/validators/auth.validator.js';

describe('SSRF protection & URL validation', () => {
  it('blocks loopback, private, and cloud metadata IPv4 addresses', () => {
    expect(isBlockedIP('127.0.0.1')).toBe(true);
    expect(isBlockedIP('10.0.0.5')).toBe(true);
    expect(isBlockedIP('172.16.10.1')).toBe(true);
    expect(isBlockedIP('192.168.1.1')).toBe(true);
    expect(isBlockedIP('169.254.169.254')).toBe(true);
    expect(isBlockedIP('0.0.0.0')).toBe(true);
    expect(isBlockedIP('8.8.8.8')).toBe(false);
  });

  it('blocks loopback, link-local, unique-local, and IPv4-mapped IPv6 addresses', () => {
    expect(isBlockedIP('::1')).toBe(true);
    expect(isBlockedIP('::')).toBe(true);
    expect(isBlockedIP('fe80::1')).toBe(true);
    expect(isBlockedIP('fc00::1')).toBe(true);
    expect(isBlockedIP('::ffff:127.0.0.1')).toBe(true);
    expect(isBlockedIP('::ffff:169.254.169.254')).toBe(true);
    expect(isBlockedIP('fec0::1')).toBe(true);
    expect(isBlockedIP('64:ff9b::1')).toBe(true);
    expect(isBlockedIP('2606:4700:4700::1111')).toBe(false);
  });

  it('rejects non-HTTP protocols, embedded credentials, and localhost', () => {
    expect(() => validateAndNormalizeUrl('file:///etc/passwd')).toThrow();
    expect(() => validateAndNormalizeUrl('ftp://example.com')).toThrow();
    expect(() => validateAndNormalizeUrl('https://user:pass@example.com')).toThrow();
    expect(() => validateAndNormalizeUrl('http://localhost:3000/health')).toThrow();
    expect(() => validateAndNormalizeUrl('http://169.254.169.254/latest/meta-data/')).toThrow();
    expect(validateAndNormalizeUrl('https://api.example.com/health')).toBe(
      'https://api.example.com/health'
    );
  });
});

describe('Request validators', () => {
  it('validates service creation payloads and rejects SSRF URLs', () => {
    const valid = createServiceSchema.safeParse({
      name: 'Public API',
      url: 'https://api.github.com',
      category: 'api',
    });
    expect(valid.success).toBe(true);

    const ssrf = createServiceSchema.safeParse({
      name: 'Internal Metadata',
      url: 'http://169.254.169.254/latest/meta-data/',
    });
    expect(ssrf.success).toBe(false);
  });

  it('validates user registration payloads', () => {
    const weak = registerSchema.safeParse({
      name: 'Al',
      email: 'bad-email',
      password: '123',
    });
    expect(weak.success).toBe(false);
  });

  it('rejects reusing the current password on password update', () => {
    const reused = updatePasswordSchema.safeParse({
      currentPassword: 'Password123!',
      newPassword: 'Password123!',
    });
    expect(reused.success).toBe(false);

    const valid = updatePasswordSchema.safeParse({
      currentPassword: 'Password123!',
      newPassword: 'NewPassword456!',
    });
    expect(valid.success).toBe(true);
  });
});
