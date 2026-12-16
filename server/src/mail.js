import nodemailer from 'nodemailer';

export function createSmtpMailer(env) {
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT || 465),
    secure: String(env.SMTP_SECURE ?? 'true') === 'true',
    auth: env.SMTP_USER
      ? { user: env.SMTP_USER, pass: env.SMTP_PASS || '' }
      : undefined,
  });

  return {
    async sendLoginCode(to, code) {
      await transport.sendMail({
        from: env.MAIL_FROM || env.SMTP_USER,
        to,
        subject: `Код входа в «Матемашку»: ${code}`,
        text: [
          'Здравствуйте!',
          '',
          `Ваш код для входа в приложение «Матемашка»: ${code}`,
          'Код действует 10 минут. Никому не сообщайте этот код: сотрудники «Матемашки» никогда его не спрашивают.',
          'Если вы не запрашивали вход, просто проигнорируйте это письмо.',
          '',
          '— команда Матемашки',
        ].join('\n'),
        html: `
          <div style="font-family:Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#fff7ec;border-radius:16px;color:#2b2350">
            <h2 style="margin:0 0 12px;color:#5b5bd6">Матемашка</h2>
            <p style="margin:0 0 8px;font-size:16px">Ваш код для входа:</p>
            <p style="font-size:36px;font-weight:800;letter-spacing:8px;margin:8px 0 16px;color:#2b2350">${code}</p>
            <p style="margin:0 0 8px;color:#6b6485;font-size:14px">Код действует 10 минут. <b>Никому не сообщайте код:</b> сотрудники «Матемашки» никогда его не спрашивают.</p>
            <p style="margin:0;color:#6b6485;font-size:14px">Если вы не запрашивали вход, просто проигнорируйте письмо.</p>
          </div>`,
      });
    },
  };
}

export function createConsoleMailer(log = console.log) {
  return {
    async sendLoginCode(to, code) {
      log(`[mail:dev] Код входа для ${to}: ${code}`);
    },
  };
}

export function createDisabledMailer() {
  return {
    async sendLoginCode() {
      const error = new Error(
        'Отправка писем не настроена. Укажите SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM на сервере.',
      );
      error.status = 503;
      error.expose = true;
      throw error;
    },
  };
}
