const PREFIX = 'matemashka.';

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // хранилище недоступно (приватный режим и т.п.) — работаем в памяти
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

export function loadString(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function saveString(key: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // ignore
  }
}

export const STORAGE_KEYS = {
  serverUrl: 'serverUrl',
  session: 'session',
  guestGrade: 'guestGrade',
  lastEmail: 'lastEmail',
  lastSync: 'lastSync',
  attempts: (owner: string) => `attempts.${owner}`,
};
