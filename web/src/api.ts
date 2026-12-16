import type { Attempt, Grade } from './math';

export interface User {
  id: string;
  email: string;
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

export function normalizeServerUrl(raw: string): string {
  let value = raw.trim();
  if (!value) return DEFAULT_SERVER_URL;
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  return value.replace(/\/+$/, '');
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
