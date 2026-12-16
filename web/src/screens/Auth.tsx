import { useEffect, useState, type FormEvent } from 'react';
import * as api from '../api';
import type { User } from '../api';
import type { Grade } from '../math';
import { Icon } from '../icons';

interface AuthProps {
  serverUrl: string;
  onServerUrlChange: (url: string) => void;
  onLogin: (token: string, user: User) => void;
  onBack: () => void;
}

type Mode = 'code' | 'password';
type Step = 'email' | 'code' | 'profile';

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Что-то пошло не так. Попробуйте ещё раз.';
}

export function AuthScreen({ serverUrl, onServerUrlChange, onLogin, onBack }: AuthProps) {
  const [mode, setMode] = useState<Mode>('code');
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<{ token: string; user: User } | null>(null);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<Grade>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [devCode, setDevCode] = useState('');

  const [serverInput, setServerInput] = useState(serverUrl);
  const [serverCheck, setServerCheck] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setServerInput(serverUrl);
  }, [serverUrl]);

  function switchMode(next: Mode) {
    if (busy || next === mode) return;
    setMode(next);
    setStep('email');
    setError('');
    setInfo('');
    setCode('');
    setPassword('');
    setDevCode('');
  }

  async function sendCode() {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await api.requestCode(serverUrl, cleanEmail);
      setEmail(cleanEmail);
      setDevCode(res.devCode ?? '');
      setCode('');
      setStep('code');
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function submitEmail(event: FormEvent) {
    event.preventDefault();
    if (!busy) void sendCode();
  }

  async function submitCode(event: FormEvent) {
    event.preventDefault();
    if (busy || code.length !== 6) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.verifyCode(serverUrl, email.trim().toLowerCase(), code);
      if (!res.user.name) {
        setPending(res);
        setName('');
        setGrade(res.user.grade);
        setStep('profile');
      } else {
        onLogin(res.token, res.user);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitPassword(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.loginPassword(serverUrl, email.trim().toLowerCase(), password);
      setPassword('');
      onLogin(res.token, res.user);
    } catch (e) {
      setPassword('');
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitProfile(event: FormEvent) {
    event.preventDefault();
    if (busy || !pending) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Напиши имя или нажми «Пропустить».');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await api.updateProfile(serverUrl, pending.token, { name: trimmed, grade });
      onLogin(pending.token, res.user);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function skipProfile() {
    if (pending) onLogin(pending.token, pending.user);
  }

  function saveServer() {
    const checked = api.validateServerUrl(serverInput);
    if (checked.error) {
      setServerCheck({ ok: false, text: checked.error });
      return;
    }
    setServerInput(checked.url);
    onServerUrlChange(checked.url);
    setServerCheck(null);
    setInfo('Адрес сервера сохранён. Теперь можно входить.');
  }

  async function checkServer() {
    const checked = api.validateServerUrl(serverInput);
    if (checked.error) {
      setServerCheck({ ok: false, text: checked.error });
      return;
    }
    setChecking(true);
    setServerCheck(null);
    try {
      await api.checkHealth(checked.url);
      setServerCheck({ ok: true, text: 'Сервер доступен — вход должен работать.' });
    } catch (e) {
      setServerCheck({ ok: false, text: errorText(e) });
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="screen auth-screen">
      <button type="button" className="btn ghost small auth-back" onClick={onBack}>
        <Icon name="arrowLeft" size={18} /> Назад к занятиям
      </button>

      <div className="auth-layout">
        <div className="auth-card">
          {step === 'profile' ? (
            <form className="auth-form" onSubmit={submitProfile}>
              <div className="auth-head">
                <span className="auth-icon">
                  <Icon name="spark" size={26} />
                </span>
                <h1>Давай знакомиться!</h1>
                <p>Почта подтверждена. Напиши имя и выбери класс — задания будут подобраны под твой класс.</p>
              </div>
              {error && (
                <div className="alert alert-error" role="alert">
                  {error}
                </div>
              )}
              <label className="field">
                <span>Имя</span>
                <input
                  type="text"
                  value={name}
                  maxLength={40}
                  placeholder="Например, Миша"
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </label>
              <div className="field">
                <span>Класс</span>
                <div className="grade-switch wide" role="tablist" aria-label="Класс">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={grade === 1}
                    className={grade === 1 ? 'active' : ''}
                    onClick={() => setGrade(1)}
                  >
                    1 класс
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={grade === 2}
                    className={grade === 2 ? 'active' : ''}
                    onClick={() => setGrade(2)}
                  >
                    2 класс
                  </button>
                </div>
              </div>
              <button type="submit" className="btn primary big" disabled={busy}>
                {busy ? 'Сохраняем…' : 'Начать занятия'}
              </button>
              <button type="button" className="link-btn centered" onClick={skipProfile} disabled={busy}>
                Пропустить — настрою позже в аккаунте
              </button>
            </form>
          ) : (
            <>
              <div className="auth-head">
                <span className="auth-icon">
                  <Icon name="user" size={26} />
                </span>
                <h1>Вход в аккаунт</h1>
                <p>Один аккаунт для телефона и компьютера. Результаты сохраняются и синхронизируются.</p>
              </div>

              <div className="auth-tabs" role="tablist" aria-label="Способ входа">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'code'}
                  className={mode === 'code' ? 'active' : ''}
                  onClick={() => switchMode('code')}
                >
                  <Icon name="mail" size={18} /> Код на почту
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'password'}
                  className={mode === 'password' ? 'active' : ''}
                  onClick={() => switchMode('password')}
                >
                  <Icon name="key" size={18} /> Пароль
                </button>
              </div>

              {error && (
                <div className="alert alert-error" role="alert">
                  {error}
                </div>
              )}
              {info && !error && <div className="alert alert-ok">{info}</div>}

              {mode === 'code' && step === 'email' && (
                <form className="auth-form" onSubmit={submitEmail}>
                  <label className="field">
                    <span>Электронная почта</span>
                    <input
                      type="email"
                      inputMode="email"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="off"
                      autoFocus
                      required
                    />
                  </label>
                  <button type="submit" className="btn primary big" disabled={busy || !email.trim()}>
                    {busy ? 'Отправляем код…' : 'Получить код'}
                  </button>
                  <p className="hint">
                    Мы отправим шестизначный код для подтверждения почты. Если аккаунта ещё нет, он создастся
                    автоматически. Почта нужна только для входа и не сохраняется на устройстве.
                  </p>
                </form>
              )}

              {mode === 'code' && step === 'code' && (
                <form className="auth-form" onSubmit={submitCode}>
                  <p className="auth-sent">
                    Код отправлен на <b>{email}</b>. Он действует 10 минут.
                  </p>
                  <div className="security-note">
                    <Icon name="lock" size={16} />
                    <span>
                      <b>Никому не сообщайте код из письма.</b> Сотрудники «Матемашки» никогда не спрашивают код или
                      пароль.
                    </span>
                  </div>
                  {devCode && (
                    <div className="dev-hint">
                      Сервер работает в режиме разработки, письма не отправляются. Код: <b>{devCode}</b>
                      <button type="button" className="link-btn" onClick={() => setCode(devCode)}>
                        Подставить
                      </button>
                    </div>
                  )}
                  <label className="field">
                    <span>Код из письма</span>
                    <input
                      className="code-input"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      autoFocus
                    />
                  </label>
                  <button type="submit" className="btn primary big" disabled={busy || code.length !== 6}>
                    {busy ? 'Проверяем…' : 'Войти'}
                  </button>
                  <div className="auth-row">
                    <button type="button" className="link-btn" onClick={() => void sendCode()} disabled={busy}>
                      Отправить код ещё раз
                    </button>
                    <button
                      type="button"
                      className="link-btn"
                      disabled={busy}
                      onClick={() => {
                        setStep('email');
                        setCode('');
                        setDevCode('');
                        setError('');
                      }}
                    >
                      Изменить почту
                    </button>
                  </div>
                  <p className="hint">Письма иногда попадают в папку «Спам» — проверь её, если код не пришёл.</p>
                </form>
              )}

              {mode === 'password' && (
                <form className="auth-form" onSubmit={submitPassword}>
                  <label className="field">
                    <span>Электронная почта</span>
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="off"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoFocus
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Пароль</span>
                    <input
                      type="password"
                      autoComplete="off"
                      placeholder="Твой пароль"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </label>
                  <button type="submit" className="btn primary big" disabled={busy || !email.trim() || !password}>
                    {busy ? 'Проверяем…' : 'Войти'}
                  </button>
                  <p className="hint">
                    Пароль задаётся в аккаунте после входа по коду. Если пароля ещё нет — войди по коду на почту, а
                    затем придумай пароль в разделе «Аккаунт». Пароль не сохраняется на устройстве.
                  </p>
                </form>
              )}
            </>
          )}
        </div>

        <aside className="server-card">
          <h2>
            <Icon name="settings" size={18} /> Сервер аккаунтов
          </h2>
          <p className="hint">
            Чтобы результаты синхронизировались между телефоном и компьютером, на всех устройствах должен быть указан
            один и тот же адрес сервера.
          </p>
          <label className="field">
            <span>Адрес сервера</span>
            <input
              type="url"
              inputMode="url"
              placeholder="https://ваш-сервер.ru"
              value={serverInput}
              onChange={(e) => setServerInput(e.target.value)}
            />
          </label>
          <div className="server-actions">
            <button type="button" className="btn secondary small" onClick={saveServer}>
              Сохранить адрес
            </button>
            <button type="button" className="btn ghost small" onClick={() => void checkServer()} disabled={checking}>
              <Icon name="sync" size={16} /> {checking ? 'Проверяем…' : 'Проверить связь'}
            </button>
          </div>
          {serverCheck && (
            <div className={`alert ${serverCheck.ok ? 'alert-ok' : 'alert-error'}`} role="status">
              {serverCheck.text}
            </div>
          )}
          <p className="hint">
            Адрес должен начинаться с <code>https://</code> — так код и пароль передаются в зашифрованном виде. HTTP
            разрешён только для localhost, например <code>http://localhost:8787</code> для локального сервера на этом
            же компьютере.
          </p>
        </aside>
      </div>
    </div>
  );
}
