import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';

async function startServer() {
  const db = openDb(':memory:');
  const sentCodes = new Map();
  const mailer = {
    async sendLoginCode(to, code) {
      sentCodes.set(to, code);
    },
  };
  const app = createApp({
    db,
    mailer,
    config: { devCode: true, codePepper: 'test-pepper' },
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const api = async (method, path, body, token) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json() };
  };
  const close = () =>
    new Promise((resolve) => server.close(() => { db.close(); resolve(); }));
  return { api, close, sentCodes };
}

async function loginByCode(api, sentCodes, email) {
  const req = await api('POST', '/api/auth/request-code', { email });
  assert.equal(req.status, 200);
  assert.equal(req.data.devCode.length, 6);
  assert.equal(req.data.devCode, sentCodes.get(email));
  const verify = await api('POST', '/api/auth/verify-code', {
    email,
    code: req.data.devCode,
    device: 'test',
  });
  assert.equal(verify.status, 200);
  return verify.data;
}

test('health', async () => {
  const { api, close } = await startServer();
  try {
    const res = await api('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
  } finally {
    await close();
  }
});

test('вход по коду: неверный код отклоняется, верный создаёт аккаунт', async () => {
  const { api, close, sentCodes } = await startServer();
  try {
    const req = await api('POST', '/api/auth/request-code', { email: 'Kid@Example.com ' });
    assert.equal(req.status, 200);
    const email = 'kid@example.com';
    const wrong = await api('POST', '/api/auth/verify-code', { email, code: '000000' });
    assert.equal(wrong.status, 400);

    const ok = await api('POST', '/api/auth/verify-code', {
      email,
      code: sentCodes.get(email),
      device: 'Windows',
    });
    assert.equal(ok.status, 200);
    assert.ok(ok.data.token);
    assert.equal(ok.data.user.email, email);
    assert.equal(ok.data.user.grade, 1);
    assert.equal(ok.data.user.hasPassword, false);

    const me = await api('GET', '/api/me', undefined, ok.data.token);
    assert.equal(me.status, 200);
    assert.equal(me.data.user.id, ok.data.user.id);

    const reused = await api('POST', '/api/auth/verify-code', { email, code: req.data.devCode });
    assert.equal(reused.status, 400);
  } finally {
    await close();
  }
});

test('код одноразовый и блокируется после 5 неверных попыток', async () => {
  const { api, close, sentCodes } = await startServer();
  try {
    await api('POST', '/api/auth/request-code', { email: 'block@example.com' });
    const code = sentCodes.get('block@example.com');
    const wrongCode = code === '111111' ? '222222' : '111111';
    for (let i = 0; i < 5; i += 1) {
      const res = await api('POST', '/api/auth/verify-code', { email: 'block@example.com', code: wrongCode });
      assert.equal(res.status, 400);
    }
    const blocked = await api('POST', '/api/auth/verify-code', { email: 'block@example.com', code });
    assert.equal(blocked.status, 429);
  } finally {
    await close();
  }
});

test('пароль: установка, вход с другого устройства, смена', async () => {
  const { api, close, sentCodes } = await startServer();
  try {
    const email = 'parent@example.com';
    const first = await loginByCode(api, sentCodes, email);
    const token = first.token;

    const short = await api('PUT', '/api/account/password', { newPassword: '123' }, token);
    assert.equal(short.status, 400);

    const set = await api('PUT', '/api/account/password', { newPassword: 'secret12' }, token);
    assert.equal(set.status, 200);
    assert.equal(set.data.user.hasPassword, true);

    const wrong = await api('POST', '/api/auth/login-password', { email, password: 'nope' });
    assert.equal(wrong.status, 401);

    const second = await api('POST', '/api/auth/login-password', {
      email,
      password: 'secret12',
      device: 'Android',
    });
    assert.equal(second.status, 200);
    assert.equal(second.data.user.id, first.user.id);
    assert.notEqual(second.data.token, token);

    const changeDenied = await api(
      'PUT',
      '/api/account/password',
      { currentPassword: 'bad', newPassword: 'secret34' },
      second.data.token,
    );
    assert.equal(changeDenied.status, 403);

    const short7 = await api(
      'PUT',
      '/api/account/password',
      { currentPassword: 'secret12', newPassword: '1234567' },
      second.data.token,
    );
    assert.equal(short7.status, 400);

    const change = await api(
      'PUT',
      '/api/account/password',
      { currentPassword: 'secret12', newPassword: 'secret34' },
      second.data.token,
    );
    assert.equal(change.status, 200);

    const firstAfterChange = await api('GET', '/api/me', undefined, token);
    assert.equal(firstAfterChange.status, 401);
    const secondStill = await api('GET', '/api/me', undefined, second.data.token);
    assert.equal(secondStill.status, 200);

    const relogin = await api('POST', '/api/auth/login-password', { email, password: 'secret34' });
    assert.equal(relogin.status, 200);

    const logout = await api('POST', '/api/auth/logout', {}, second.data.token);
    assert.equal(logout.status, 200);
    const afterLogout = await api('GET', '/api/me', undefined, second.data.token);
    assert.equal(afterLogout.status, 401);
    const thirdStill = await api('GET', '/api/me', undefined, relogin.data.token);
    assert.equal(thirdStill.status, 200);

    const logoutAll = await api('POST', '/api/auth/logout-all', {}, relogin.data.token);
    assert.equal(logoutAll.status, 200);
    const afterLogoutAll = await api('GET', '/api/me', undefined, relogin.data.token);
    assert.equal(afterLogoutAll.status, 401);
  } finally {
    await close();
  }
});

test('результаты синхронизируются между устройствами и не смешиваются между аккаунтами', async () => {
  const { api, close, sentCodes } = await startServer();
  try {
    const a = await loginByCode(api, sentCodes, 'a@example.com');
    const tokenA1 = a.token;

    const attempt = (id, correct, createdAt) => ({
      id,
      topic: 'addition',
      grade: 1,
      prompt: '2 + 3 = ?',
      given: correct ? '5' : '4',
      correctAnswer: '5',
      isCorrect: correct,
      createdAt,
      durationMs: 1500,
    });

    const push = await api(
      'POST',
      '/api/results/sync',
      { attempts: [attempt('a1', true, 1000), attempt('a2', false, 2000), attempt('a1', true, 1000)] },
      tokenA1,
    );
    assert.equal(push.status, 200);
    assert.equal(push.data.accepted, 2);
    assert.equal(push.data.attempts.length, 2);
    assert.equal(push.data.attempts[0].id, 'a1');
    assert.equal(push.data.attempts[1].isCorrect, false);

    const secondDevice = await api('POST', '/api/auth/login-password', { email: 'a@example.com', password: 'x' });
    assert.equal(secondDevice.status, 401);

    const req = await api('POST', '/api/auth/request-code', { email: 'a@example.com' });
    const login2 = await api('POST', '/api/auth/verify-code', {
      email: 'a@example.com',
      code: req.data.devCode,
      device: 'Android',
    });
    assert.equal(login2.status, 200);
    const tokenA2 = login2.data.token;

    const list = await api('GET', '/api/results', undefined, tokenA2);
    assert.equal(list.data.attempts.length, 2);

    const push2 = await api('POST', '/api/results/sync', { attempts: [attempt('a3', true, 3000)] }, tokenA2);
    assert.equal(push2.data.accepted, 1);
    assert.equal(push2.data.attempts.length, 3);

    const profile = await api('PUT', '/api/profile', { name: '  Миша  ', grade: 2 }, tokenA2);
    assert.equal(profile.data.user.name, 'Миша');
    assert.equal(profile.data.user.grade, 2);

    const b = await loginByCode(api, sentCodes, 'b@example.com');
    const listB = await api('GET', '/api/results', undefined, b.token);
    assert.equal(listB.data.attempts.length, 0);

    const clear = await api('DELETE', '/api/results', undefined, tokenA1);
    assert.equal(clear.status, 200);
    const listAfter = await api('GET', '/api/results', undefined, tokenA1);
    assert.equal(listAfter.data.attempts.length, 0);
  } finally {
    await close();
  }
});

test('без токена API результатов недоступно', async () => {
  const { api, close } = await startServer();
  try {
    const res = await api('GET', '/api/results');
    assert.equal(res.status, 401);
  } finally {
    await close();
  }
});
