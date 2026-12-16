import type { Attempt, Grade } from './math';

export interface User {
  id: string;
  email?: string;
  name: string;
  grade: Grade;
  hasPassword: boolean;
  createdAt: number;
}

export interface Session {
  token: string;
  user: User;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const ENV_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
export const DEFAULT_SERVER_URL = ENV_URL || 'http://localhost:8787';

function isLoopbackHost(host: string): boolean {
  const h = host.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
}

export function normalizeServerUrl(raw: string): string {
  let value = raw.trim();
  if (!value) return DEFAULT_SERVER_URL;
  if (!/^https?:\/\//i.test(value)) {
    const host = value
      .split('/')[0]
      .replace(/^\[([^\]]+)\](?::\d+)?$/, '$1')
      .split(':')[0]
      .toLowerCase();
    value = `${isLoopbackHost(host) ? 'http' : 'https'}://${value}`;
  }
  return value.replace(/\/+$/, '');
}

export function validateServerUrl(raw: string): { url: string; error?: string } {
  const url = normalizeServerUrl(raw);
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && !isLoopbackHost(parsed.hostname)) {
      return {
        url,
        error: 'Небезопасное соединение: адрес сервера должен начинаться с https:// (http разрешён только для localhost).',
      };
    }
    return { url };
  } catch {
    return { url, error: 'Некорректный адрес сервера.' };
  }
}

export function safeServerUrl(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_SERVER_URL;
  const checked = validateServerUrl(raw);
  if (!checked.error) return checked.url;
  const fallback = validateServerUrl(DEFAULT_SERVER_URL);
  return fallback.error ? 'http://localhost:8787' : fallback.url;
}

export function maskEmail(email?: string): string {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function toStoredSession(session: Session): Session {
  const user: User = { ...session.user };
  delete user.email;
  return { token: session.token, user };
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
}

async function request<T>(serverUrl: string, path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);
  let response: Response;
  try {
    response = await fetch(normalizeServerUrl(serverUrl) + path, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    window.clearTimeout(timer);
    throw new ApiError('Нет связи с сервером. Проверьте интернет и адрес сервера.', 0);
  }
  window.clearTimeout(timer);

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Ошибка сервера (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return data as T;
}

function deviceName(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/Android/i.test(ua)) return 'Android';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac/i.test(ua)) return 'Mac';
  if (/iPhone|iPad/i.test(ua)) return 'iOS';
  return 'Устройство';
}

export async function checkHealth(serverUrl: string): Promise<boolean> {
  const res = await request<{ ok: boolean }>(serverUrl, '/api/health');
  return Boolean(res.ok);
}

export function requestCode(serverUrl: string, email: string) {
  return request<{ ok: true; expiresInSeconds: number; devCode?: string }>(serverUrl, '/api/auth/request-code', {
    method: 'POST',
    body: { email },
  });
}

export function verifyCode(serverUrl: string, email: string, code: string) {
  return request<{ token: string; user: User }>(serverUrl, '/api/auth/verify-code', {
    method: 'POST',
    body: { email, code, device: deviceName() },
  });
}

export function loginPassword(serverUrl: string, email: string, password: string) {
  return request<{ token: string; user: User }>(serverUrl, '/api/auth/login-password', {
    method: 'POST',
    body: { email, password, device: deviceName() },
  });
}

export function getMe(serverUrl: string, token: string) {
  return request<{ user: User }>(serverUrl, '/api/me', { token });
}

export function updateProfile(serverUrl: string, token: string, patch: { name?: string; grade?: Grade }) {
  return request<{ user: User }>(serverUrl, '/api/profile', { method: 'PUT', body: patch, token });
}

export function setPassword(
  serverUrl: string,
  token: string,
  payload: { newPassword: string; currentPassword?: string },
) {
  return request<{ ok: true; user: User }>(serverUrl, '/api/account/password', {
    method: 'PUT',
    body: payload,
    token,
  });
}

export function logout(serverUrl: string, token: string) {
  return request<{ ok: true }>(serverUrl, '/api/auth/logout', { method: 'POST', body: {}, token });
}

export function logoutAll(serverUrl: string, token: string) {
  return request<{ ok: true }>(serverUrl, '/api/auth/logout-all', { method: 'POST', body: {}, token });
}

export function syncResults(serverUrl: string, token: string, attempts: Attempt[]) {
  const payload = attempts.map((a) => ({
    id: a.id,
    topic: a.topic,
    grade: a.grade,
    prompt: a.prompt,
    given: a.given,
    correctAnswer: a.correctAnswer,
    isCorrect: a.isCorrect,
    createdAt: a.createdAt,
    durationMs: a.durationMs,
  }));
  return request<{ accepted: number; attempts: Attempt[]; serverTime: number }>(serverUrl, '/api/results/sync', {
    method: 'POST',
    body: { attempts: payload },
    token,
  });
}

export function clearResults(serverUrl: string, token: string) {
  return request<{ ok: true }>(serverUrl, '/api/results', { method: 'DELETE', token });
}
