import { describe, expect, it } from 'vitest';
import { maskEmail, normalizeServerUrl, safeServerUrl, toStoredSession, validateServerUrl, type Session } from './api';

describe('безопасность клиента', () => {
  it('требует HTTPS для внешних серверов и разрешает HTTP только для localhost', () => {
    expect(validateServerUrl('http://example.com').error).toBeTruthy();
    expect(validateServerUrl('http://192.168.1.10:8787').error).toBeTruthy();
    expect(validateServerUrl('https://example.com').error).toBeUndefined();
    expect(validateServerUrl('http://localhost:8787').error).toBeUndefined();
    expect(validateServerUrl('http://127.0.0.1:8787').error).toBeUndefined();
  });

  it('подставляет https для внешнего адреса без схемы и http для localhost', () => {
    expect(normalizeServerUrl('example.com')).toBe('https://example.com');
    expect(normalizeServerUrl('localhost:8787')).toBe('http://localhost:8787');
    expect(normalizeServerUrl('  https://api.example.com/  ')).toBe('https://api.example.com');
  });

  it('небезопасный сохранённый адрес заменяется на безопасный по умолчанию', () => {
    const safe = safeServerUrl('http://evil.example.com');
    expect(validateServerUrl(safe).error).toBeUndefined();
    expect(safe).not.toContain('evil.example.com');
  });

  it('маскирует почту и не хранит её в сессии', () => {
    expect(maskEmail('masha@example.com')).toBe('ma***@example.com');
    expect(maskEmail(undefined)).toBe('');

    const session: Session = {
      token: 'secret-token',
      user: {
        id: 'u1',
        email: 'masha@example.com',
        name: 'Маша',
        grade: 1,
        hasPassword: true,
        createdAt: 1,
      },
    };
    const stored = toStoredSession(session);
    expect(stored.token).toBe('secret-token');
    expect(stored.user.name).toBe('Маша');
    expect('email' in stored.user).toBe(false);
    expect(JSON.stringify(stored)).not.toContain('masha@example.com');
    expect(JSON.stringify(stored)).not.toContain('password');
  });
});
