import crypto from 'node:crypto';
import { promisify } from 'node:util';
import express from 'express';

const scrypt = promisify(crypto.scrypt);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;

export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashToken(token) {
  return sha256(`session:${token}`);
}

function hashCode(email, code, pepper) {
  return sha256(`code:${email}:${code}:${pepper}`);
}

async function hashPassword(password, salt) {
  const buf = await scrypt(password, salt, 64);
  return buf.toString('hex');
}

function safeEqualHex(a, b) {
  const ba = Buffer.from(String(a), 'hex');
  const bb = Buffer.from(String(b), 'hex');
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    grade: row.grade,
    hasPassword: Boolean(row.password_hash),
    createdAt: row.created_at,
  };
}

function cleanText(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function publicAttempt(row) {
  return {
    id: row.id,
    topic: row.topic,
    grade: row.grade,
    prompt: row.prompt,
    given: row.given,
    correctAnswer: row.correct_answer,
    isCorrect: Boolean(row.is_correct),
    createdAt: row.created_at,
    durationMs: row.duration_ms ?? undefined,
  };
}

export function createApp({ db, mailer, config = {} }) {
  const app = express();
  const pepper = config.codePepper || 'matemashka-local-pepper';
  const devCode = Boolean(config.devCode);
  const now = () => Date.now();
  const codeTtlMs = config.codeTtlMs ?? CODE_TTL_MS;
  const sessionTtlMs = config.sessionTtlMs ?? SESSION_TTL_MS;

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const rateBuckets = new Map();
  function rateLimit(key, limit, windowMs) {
    const t = now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= t) {
      rateBuckets.set(key, { count: 1, resetAt: t + windowMs });
      return true;
    }
    bucket.count += 1;
    return bucket.count <= limit;
  }
  const cleanupTimer = setInterval(() => {
    const t = now();
    for (const [key, bucket] of rateBuckets) {
      if (bucket.resetAt <= t) rateBuckets.delete(key);
    }
  }, 60_000);
  cleanupTimer.unref?.();

  const stmt = {
    findUserByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    findUserById: db.prepare('SELECT * FROM users WHERE id = ?'),
    insertUser: db.prepare(
      'INSERT INTO users (id, email, name, grade, created_at) VALUES (?, ?, ?, ?, ?)',
    ),
    updateProfile: db.prepare('UPDATE users SET name = ?, grade = ? WHERE id = ?'),
    setPassword: db.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?'),
    invalidateCodes: db.prepare('UPDATE login_codes SET used = 1 WHERE email = ? AND used = 0'),
    insertCode: db.prepare(
      'INSERT INTO login_codes (email, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?)',
    ),
    latestCode: db.prepare(
      'SELECT * FROM login_codes WHERE email = ? AND used = 0 ORDER BY id DESC LIMIT 1',
    ),
    markCodeUsed: db.prepare('UPDATE login_codes SET used = 1 WHERE id = ?'),
    bumpCodeAttempts: db.prepare('UPDATE login_codes SET attempts = attempts + 1 WHERE id = ?'),
    insertSession: db.prepare(
      'INSERT INTO sessions (token_hash, user_id, device, created_at, last_used_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    ),
    findSession: db.prepare(
      'SELECT s.token_hash, s.expires_at, s.last_used_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?',
    ),
    touchSession: db.prepare('UPDATE sessions SET last_used_at = ? WHERE token_hash = ?'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
    deleteOtherSessions: db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?'),
    deleteAllSessions: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    insertAttempt: db.prepare(
      `INSERT OR IGNORE INTO attempts
        (id, user_id, topic, grade, prompt, given, correct_answer, is_correct, created_at, duration_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ),
    listAttempts: db.prepare(
      'SELECT * FROM attempts WHERE user_id = ? ORDER BY created_at ASC, id ASC',
    ),
    deleteAttempts: db.prepare('DELETE FROM attempts WHERE user_id = ?'),
  };

  function createSession(userId, device) {
    const token = crypto.randomBytes(32).toString('base64url');
    const t = now();
    stmt.insertSession.run(
      hashToken(token),
      userId,
      cleanText(device, 80),
      t,
      t,
      t + sessionTtlMs,
    );
    return token;
  }

  function auth(req, res, next) {
    const header = req.get('authorization') || '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match) {
      res.status(401).json({ error: 'Требуется вход в аккаунт.' });
      return;
    }
    const tokenHash = hashToken(match[1].trim());
    const row = stmt.findSession.get(tokenHash);
    if (!row || row.expires_at <= now()) {
      if (row) stmt.deleteSession.run(tokenHash);
      res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
      return;
    }
    if (now() - row.last_used_at > 60 * 60 * 1000) {
      stmt.touchSession.run(now(), tokenHash);
    }
    req.user = row;
    req.tokenHash = tokenHash;
    next();
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'matemashka-api', time: new Date().toISOString() });
  });

  // --- Вход по коду на почту -------------------------------------------------

  app.post('/api/auth/request-code', async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    if (!EMAIL_RE.test(email) || email.length > 254) {
      res.status(400).json({ error: 'Проверьте адрес электронной почты.' });
      return;
    }
    const ip = req.ip || 'unknown';
    if (!rateLimit(`code:email:${email}`, 5, 15 * 60 * 1000) || !rateLimit(`code:ip:${ip}`, 30, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Слишком много запросов кода. Попробуйте через 15 минут.' });
      return;
    }

    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    const t = now();
    stmt.invalidateCodes.run(email);
    const result = stmt.insertCode.run(email, hashCode(email, code, pepper), t + codeTtlMs, t);

    try {
      await mailer.sendLoginCode(email, code);
    } catch (error) {
      db.prepare('UPDATE login_codes SET used = 1 WHERE id = ?').run(Number(result.lastInsertRowid));
      res.status(error.status || 502).json({
        error: error.expose ? error.message : 'Не удалось отправить письмо с кодом. Попробуйте позже.',
      });
      return;
    }

    res.json({
      ok: true,
      expiresInSeconds: Math.round(codeTtlMs / 1000),
      ...(devCode ? { devCode: code } : {}),
    });
  });

  app.post('/api/auth/verify-code', (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const code = String(req.body?.code ?? '').replace(/\D/g, '');
    if (!EMAIL_RE.test(email) || code.length !== 6) {
      res.status(400).json({ error: 'Введите шестизначный код из письма.' });
      return;
    }
    const row = stmt.latestCode.get(email);
    if (!row || row.used) {
      res.status(400).json({ error: 'Код не найден. Запросите новый код.' });
      return;
    }
    if (row.expires_at <= now()) {
      stmt.markCodeUsed.run(row.id);
      res.status(400).json({ error: 'Срок действия кода истёк. Запросите новый код.' });
      return;
    }
    if (row.attempts >= MAX_CODE_ATTEMPTS) {
      stmt.markCodeUsed.run(row.id);
      res.status(429).json({ error: 'Слишком много неверных попыток. Запросите новый код.' });
      return;
    }
    const candidate = hashCode(email, code, pepper);
    if (!safeEqualHex(row.code_hash, candidate)) {
      stmt.bumpCodeAttempts.run(row.id);
      res.status(400).json({ error: 'Неверный код. Проверьте цифры и попробуйте ещё раз.' });
      return;
    }
    stmt.markCodeUsed.run(row.id);

    const t = now();
    let user = stmt.findUserByEmail.get(email);
    if (!user) {
      const id = crypto.randomUUID();
      stmt.insertUser.run(id, email, '', 1, t);
      user = stmt.findUserById.get(id);
    }
    const token = createSession(user.id, req.body?.device);
    res.json({ token, user: publicUser(user) });
  });

  // --- Вход по паролю --------------------------------------------------------

  app.post('/api/auth/login-password', async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password ?? '');
    const ip = req.ip || 'unknown';
    if (!EMAIL_RE.test(email) || !password) {
      res.status(400).json({ error: 'Введите почту и пароль.' });
      return;
    }
    if (!rateLimit(`pwd:ip:${ip}`, 30, 15 * 60 * 1000) || !rateLimit(`pwd:email:${email}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Слишком много попыток входа. Попробуйте позже.' });
      return;
    }
    const user = stmt.findUserByEmail.get(email);
    const genericError = () => res.status(401).json({ error: 'Неверная почта или пароль.' });
    if (!user || !user.password_hash || !user.password_salt) {
      genericError();
      return;
    }
    const digest = await hashPassword(password, user.password_salt);
    if (!safeEqualHex(digest, user.password_hash)) {
      genericError();
      return;
    }
    const token = createSession(user.id, req.body?.device);
    res.json({ token, user: publicUser(user) });
  });

  // --- Профиль и пароль ------------------------------------------------------

  app.get('/api/me', auth, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  app.put('/api/profile', auth, (req, res) => {
    const name = req.body?.name !== undefined ? cleanText(req.body.name, 40) : req.user.name;
    const grade = req.body?.grade !== undefined ? Number(req.body.grade) : req.user.grade;
    if (grade !== 1 && grade !== 2) {
      res.status(400).json({ error: 'Класс может быть только 1 или 2.' });
      return;
    }
    stmt.updateProfile.run(name, grade, req.user.id);
    res.json({ user: publicUser(stmt.findUserById.get(req.user.id)) });
  });

  app.put('/api/account/password', auth, async (req, res) => {
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newPassword = String(req.body?.newPassword ?? '');
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      res.status(400).json({ error: `Новый пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов.` });
      return;
    }
    if (newPassword.length > 128) {
      res.status(400).json({ error: 'Пароль слишком длинный.' });
      return;
    }
    if (req.user.password_hash) {
      const digest = await hashPassword(currentPassword, req.user.password_salt);
      if (!safeEqualHex(digest, req.user.password_hash)) {
        res.status(403).json({ error: 'Текущий пароль указан неверно.' });
        return;
      }
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const digest = await hashPassword(newPassword, salt);
    stmt.setPassword.run(digest, salt, req.user.id);
    stmt.deleteOtherSessions.run(req.user.id, req.tokenHash);
    res.json({ ok: true, user: publicUser(stmt.findUserById.get(req.user.id)) });
  });

  app.post('/api/auth/logout', auth, (req, res) => {
    stmt.deleteSession.run(req.tokenHash);
    res.json({ ok: true });
  });

  app.post('/api/auth/logout-all', auth, (req, res) => {
    stmt.deleteAllSessions.run(req.user.id);
    res.json({ ok: true });
  });

  // --- Результаты ------------------------------------------------------------

  app.post('/api/results/sync', auth, (req, res) => {
    const incoming = req.body?.attempts;
    if (!Array.isArray(incoming)) {
      res.status(400).json({ error: 'Ожидается список attempts.' });
      return;
    }
    if (incoming.length > 500) {
      res.status(413).json({ error: 'Слишком много записей за один раз (максимум 500).' });
      return;
    }
    let accepted = 0;
    db.exec('BEGIN');
    try {
      for (const item of incoming) {
        if (!item || typeof item !== 'object') continue;
        const id = cleanText(item.id, 64);
        const topic = cleanText(item.topic, 40);
        const grade = Number(item.grade);
        const prompt = cleanText(item.prompt, 500);
        const given = cleanText(item.given, 200);
        const correctAnswer = cleanText(item.correctAnswer, 200);
        const createdAt = Number(item.createdAt);
        const durationMs = Number.isFinite(Number(item.durationMs)) ? Math.max(0, Math.round(Number(item.durationMs))) : null;
        if (!id || !topic || (grade !== 1 && grade !== 2) || !Number.isFinite(createdAt) || createdAt <= 0) continue;
        const info = stmt.insertAttempt.run(
          id,
          req.user.id,
          topic,
          grade,
          prompt,
          given,
          correctAnswer,
          item.isCorrect ? 1 : 0,
          Math.round(createdAt),
          durationMs,
        );
        if (info.changes > 0) accepted += 1;
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    const attempts = stmt.listAttempts.all(req.user.id).map(publicAttempt);
    res.json({ accepted, attempts, serverTime: now() });
  });

  app.get('/api/results', auth, (req, res) => {
    res.json({ attempts: stmt.listAttempts.all(req.user.id).map(publicAttempt) });
  });

  app.delete('/api/results', auth, (req, res) => {
    stmt.deleteAttempts.run(req.user.id);
    res.json({ ok: true });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Метод не найден.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((error, _req, res, _next) => {
    if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
      res.status(error.status || 400).json({ error: 'Некорректный запрос.' });
      return;
    }
    console.error('[server:error]', error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
  });

  return app;
}
