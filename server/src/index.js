import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { createConsoleMailer, createDisabledMailer, createSmtpMailer } from './mail.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;

const port = Number(env.PORT || 8787);
const dbPath = env.DB_PATH || path.join(__dirname, '..', 'data', 'matemashka.db');
const hasSmtp = Boolean(env.SMTP_HOST);
const devMode =
  env.EMAIL_DEV_MODE === '1' ||
  (env.EMAIL_DEV_MODE !== '0' && !hasSmtp && env.NODE_ENV !== 'production');

const mailer = hasSmtp && env.EMAIL_DEV_MODE !== '1'
  ? createSmtpMailer(env)
  : devMode
    ? createConsoleMailer()
    : createDisabledMailer();

const db = openDb(dbPath);
const app = createApp({
  db,
  mailer,
  config: {
    devCode: devMode,
    codePepper: env.CODE_PEPPER || undefined,
  },
});

const webDist = env.WEB_DIST || path.join(__dirname, '..', '..', 'web', 'dist');
if (fs.existsSync(path.join(webDist, 'index.html'))) {
  app.use(express.static(webDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api/')) {
      res.sendFile(path.join(webDist, 'index.html'));
      return;
    }
    next();
  });
}

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Матемашка API запущен: http://localhost:${port}`);
  console.log(`База данных: ${dbPath}`);
  if (devMode) {
    console.log('Режим разработки почты: код входа печатается здесь и возвращается в ответе (devCode).');
  } else if (!hasSmtp) {
    console.log('ВНИМАНИЕ: SMTP не настроен — вход по коду работать не будет.');
  }
});

function shutdown() {
  server.close(() => {
    try {
      db.close();
    } catch {
      // ignore
    }
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
