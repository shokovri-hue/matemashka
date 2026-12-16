import { useState, type FormEvent } from 'react';
import * as api from '../api';
import type { Session, User } from '../api';
import type { Grade } from '../math';
import type { SyncState } from '../uiTypes';
import { Icon, SyncBadge } from '../icons';

interface AccountProps {
  session: Session | null;
  serverUrl: string;
  syncState: SyncState;
  lastSync: number | null;
  attemptsCount: number;
  onLoginClick: () => void;
  onLogout: () => void;
  onLogoutAll: () => void;
  onProfileUpdated: (user: User) => void;
  onSync: () => void;
}

interface Msg {
  ok: boolean;
  text: string;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Что-то пошло не так. Попробуйте ещё раз.';
}

function formatWhen(ts: number): string {
  const d = new Date(ts);
  return `${d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} в ${d.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

function GuestAccount({ serverUrl, onLoginClick }: { serverUrl: string; onLoginClick: () => void }) {
  return (
    <div className="screen account-screen">
      <h1 className="page-title">Аккаунт</h1>
      <div className="empty-card account-guest">
        <span className="empty-icon">
          <Icon name="user" size={40} />
        </span>
        <h2>Аккаунт не подключён</h2>
        <p>
          Сейчас ты занимаешься как гость: результаты хранятся только на этом устройстве. Подключи аккаунт, чтобы
          заниматься с телефона и компьютера.
        </p>
        <ul className="benefits">
          <li>
            <Icon name="check" size={18} /> Вход по коду на почту или по паролю
          </li>
          <li>
            <Icon name="check" size={18} /> Результаты сохраняются в аккаунте
          </li>
          <li>
            <Icon name="check" size={18} /> Один аккаунт на всех устройствах — общий прогресс
          </li>
        </ul>
        <button type="button" className="btn primary big" onClick={onLoginClick}>
          Войти или создать аккаунт
        </button>
      </div>
      <section className="panel">
        <h2 className="panel-title">Сервер</h2>
        <p className="server-url">{serverUrl}</p>
        <p className="panel-note">Адрес сервера можно изменить на экране входа или создания аккаунта.</p>
      </section>
    </div>
  );
}

function UserAccount({
  session,
  serverUrl,
  syncState,
  lastSync,
  attemptsCount,
  onLogout,
  onLogoutAll,
  onProfileUpdated,
  onSync,
}: Omit<AccountProps, 'session' | 'onLoginClick'> & { session: Session }) {
  const { user } = session;
  const [name, setName] = useState(user.name);
  const [grade, setGrade] = useState<Grade>(user.grade);
  const [profileMsg, setProfileMsg] = useState<Msg | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [repeatPwd, setRepeatPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<Msg | null>(null);
  const [pwdBusy, setPwdBusy] = useState(false);

  const [askLogout, setAskLogout] = useState(false);
  const [askLogoutAll, setAskLogoutAll] = useState(false);

  const initial = (user.name.trim() || user.email || '?').slice(0, 1).toUpperCase();

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    if (profileBusy) return;
    setProfileBusy(true);
    setProfileMsg(null);
    try {
      const res = await api.updateProfile(serverUrl, session.token, { name: name.trim(), grade });
      onProfileUpdated(res.user);
      setName(res.user.name);
      setGrade(res.user.grade);
      setProfileMsg({ ok: true, text: 'Профиль сохранён.' });
    } catch (e) {
      setProfileMsg({ ok: false, text: errorText(e) });
    } finally {
      setProfileBusy(false);
    }
  }

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    if (pwdBusy) return;
    if (user.hasPassword && !currentPwd) {
      setPwdMsg({ ok: false, text: 'Введи текущий пароль.' });
      return;
    }
    if (newPwd.length < 8) {
      setPwdMsg({ ok: false, text: 'Новый пароль должен быть не короче 8 символов.' });
      return;
    }
    if (newPwd !== repeatPwd) {
      setPwdMsg({ ok: false, text: 'Пароли не совпадают. Проверь ввод.' });
      return;
    }
    setPwdBusy(true);
    setPwdMsg(null);
    try {
      const res = await api.setPassword(
        serverUrl,
        session.token,
        user.hasPassword ? { currentPassword: currentPwd, newPassword: newPwd } : { newPassword: newPwd },
      );
      onProfileUpdated(res.user);
      setCurrentPwd('');
      setNewPwd('');
      setRepeatPwd('');
      setPwdMsg({
        ok: true,
        text: user.hasPassword
          ? 'Пароль изменён. Используй новый пароль при следующем входе.'
          : 'Пароль установлен. Теперь можно входить по почте и паролю на любом устройстве.',
      });
    } catch (e) {
      setPwdMsg({ ok: false, text: errorText(e) });
    } finally {
      setPwdBusy(false);
    }
  }

  return (
    <div className="screen account-screen">
      <h1 className="page-title">Аккаунт</h1>

      <section className="account-hero">
        <div className="avatar" aria-hidden="true">
          {initial}
        </div>
        <div className="account-hero-text">
          <h2>{user.name || 'Без имени'}</h2>
          <p>{api.maskEmail(user.email) || 'Почта подтверждена'}</p>
        </div>
        <SyncBadge state={syncState} />
      </section>

      <div className="account-grid">
        <section className="panel">
          <h2 className="panel-title">Профиль</h2>
          <form className="stack-form" onSubmit={saveProfile}>
            <label className="field">
              <span>Имя</span>
              <input
                type="text"
                value={name}
                maxLength={40}
                placeholder="Как тебя зовут"
                onChange={(e) => setName(e.target.value)}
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
            {profileMsg && (
              <div className={`alert ${profileMsg.ok ? 'alert-ok' : 'alert-error'}`} role="status">
                {profileMsg.text}
              </div>
            )}
            <button type="submit" className="btn primary" disabled={profileBusy}>
              {profileBusy ? 'Сохраняем…' : 'Сохранить профиль'}
            </button>
          </form>
        </section>

        <section className="panel">
          <h2 className="panel-title">{user.hasPassword ? 'Изменить пароль' : 'Придумать пароль'}</h2>
          <p className="panel-note">
            {user.hasPassword
              ? 'Пароль нужен, чтобы входить на новом устройстве без кода из письма. При смене пароля остальные устройства выйдут из аккаунта.'
              : 'Пока ты входишь только по коду из письма. Придумай пароль — и сможешь входить по почте и паролю.'}{' '}
            Пароль хранится только в виде необратимого хеша на сервере и не сохраняется на устройстве.
          </p>
          <form className="stack-form" onSubmit={savePassword}>
            {user.hasPassword && (
              <label className="field">
                <span>Текущий пароль</span>
                <input
                  type="password"
                  autoComplete="off"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                />
              </label>
            )}
            <label className="field">
              <span>Новый пароль</span>
              <input
                type="password"
                autoComplete="off"
                placeholder="Не короче 8 символов"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Повтори новый пароль</span>
              <input
                type="password"
                autoComplete="off"
                value={repeatPwd}
                onChange={(e) => setRepeatPwd(e.target.value)}
              />
            </label>
            {pwdMsg && (
              <div className={`alert ${pwdMsg.ok ? 'alert-ok' : 'alert-error'}`} role="status">
                {pwdMsg.text}
              </div>
            )}
            <button type="submit" className="btn primary" disabled={pwdBusy}>
              {pwdBusy ? 'Сохраняем…' : user.hasPassword ? 'Изменить пароль' : 'Установить пароль'}
            </button>
          </form>
        </section>

        <section className="panel">
          <h2 className="panel-title">Синхронизация</h2>
          <div className="sync-row">
            <SyncBadge state={syncState} />
            <span className="sync-count">
              В аккаунте: <b>{attemptsCount}</b> {attemptsCount === 1 ? 'ответ' : 'ответов'}
            </span>
          </div>
          {lastSync && syncState !== 'offline' && <p className="panel-note">Последняя синхронизация: {formatWhen(lastSync)}.</p>}
          {syncState === 'offline' && (
            <p className="panel-note">
              Сервер сейчас недоступен. Новые ответы сохраняются на устройстве и отправятся в аккаунт, когда появится
              связь.
            </p>
          )}
          <button
            type="button"
            className="btn secondary"
            onClick={onSync}
            disabled={syncState === 'syncing'}
          >
            <Icon name="sync" size={18} /> {syncState === 'syncing' ? 'Синхронизируем…' : 'Синхронизировать сейчас'}
          </button>
          <p className="panel-note">
            Войди с тем же email на другом устройстве (Android или Windows) — результаты подтянутся из аккаунта
            автоматически. Почта не сохраняется на устройстве.
          </p>
          <p className="panel-note">
            Если входил в аккаунт на чужом устройстве или думаешь, что пароль мог узнать кто-то ещё, выйди на всех
            устройствах и смени пароль.
          </p>
          {!askLogoutAll ? (
            <button type="button" className="btn danger-ghost" onClick={() => setAskLogoutAll(true)}>
              <Icon name="logout" size={18} /> Выйти на всех устройствах
            </button>
          ) : (
            <div className="confirm-box">
              <p>Выйти из аккаунта на всех устройствах, включая это? Понадобится войти заново.</p>
              <div className="confirm-actions">
                <button type="button" className="btn danger small" onClick={onLogoutAll}>
                  Да, выйти везде
                </button>
                <button type="button" className="btn ghost small" onClick={() => setAskLogoutAll(false)}>
                  Отмена
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <h2 className="panel-title">Сервер</h2>
          <p className="server-url">{serverUrl}</p>
          <p className="panel-note">Адрес сервера меняется на экране входа. После смены адреса нужно войти заново.</p>
          {!askLogout ? (
            <button type="button" className="btn danger-ghost" onClick={() => setAskLogout(true)}>
              <Icon name="logout" size={18} /> Выйти из аккаунта
            </button>
          ) : (
            <div className="confirm-box">
              <p>Выйти из аккаунта на этом устройстве? Результаты останутся в аккаунте.</p>
              <div className="confirm-actions">
                <button type="button" className="btn danger small" onClick={onLogout}>
                  Да, выйти
                </button>
                <button type="button" className="btn ghost small" onClick={() => setAskLogout(false)}>
                  Отмена
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AccountScreen(props: AccountProps) {
  if (!props.session) {
    return <GuestAccount serverUrl={props.serverUrl} onLoginClick={props.onLoginClick} />;
  }
  return <UserAccount {...props} session={props.session} />;
}
