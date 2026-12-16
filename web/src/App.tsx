import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import * as api from './api';
import { ApiError, safeServerUrl, toStoredSession, type Session, type User } from './api';
import {
  TOPICS,
  type Attempt,
  type Grade,
  type TopicId,
} from './math';
import type { SummaryData, SyncState } from './uiTypes';
import { STORAGE_KEYS, loadJson, loadString, removeKey, saveJson, saveString } from './storage';
import { Icon, Logo } from './icons';
import { HomeScreen } from './screens/Home';
import { QuizScreen } from './screens/Quiz';
import { SummaryScreen } from './screens/Summary';
import { HistoryScreen } from './screens/History';
import { AccountScreen } from './screens/Account';
import { AuthScreen } from './screens/Auth';

type Screen =
  | { name: 'home' }
  | { name: 'quiz'; topic: TopicId; grade: Grade }
  | { name: 'summary'; summary: SummaryData }
  | { name: 'history' }
  | { name: 'account' }
  | { name: 'auth' };

function initialGrade(session: Session | null): Grade {
  if (session) return session.user.grade;
  return loadString(STORAGE_KEYS.guestGrade) === '2' ? 2 : 1;
}

function guestGrade(): Grade {
  return loadString(STORAGE_KEYS.guestGrade) === '2' ? 2 : 1;
}

function storedNumber(key: string): number | null {
  const raw = loadString(key);
  const value = raw === null ? NaN : Number(raw);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadJson<Session | null>(STORAGE_KEYS.session, null));
  const [serverUrl, setServerUrl] = useState<string>(() =>
    safeServerUrl(loadString(STORAGE_KEYS.serverUrl) ?? api.DEFAULT_SERVER_URL),
  );
  const [grade, setGrade] = useState<Grade>(() => initialGrade(loadJson<Session | null>(STORAGE_KEYS.session, null)));
  const [attempts, setAttempts] = useState<Attempt[]>(() => {
    const initial = loadJson<Session | null>(STORAGE_KEYS.session, null);
    return loadJson<Attempt[]>(STORAGE_KEYS.attempts(initial?.user.id ?? 'guest'), []);
  });
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [lastSync, setLastSync] = useState<number | null>(() => storedNumber(STORAGE_KEYS.lastSync));
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [toast, setToast] = useState<string | null>(null);

  const sessionRef = useRef(session);
  const attemptsRef = useRef(attempts);
  const serverUrlRef = useRef(serverUrl);
  const syncingRef = useRef(false);
  const syncAgainRef = useRef(false);

  sessionRef.current = session;
  attemptsRef.current = attempts;
  serverUrlRef.current = serverUrl;

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    removeKey('lastEmail');
    const storedUrl = loadString(STORAGE_KEYS.serverUrl);
    if (storedUrl !== null && safeServerUrl(storedUrl) !== storedUrl) {
      saveString(STORAGE_KEYS.serverUrl, serverUrlRef.current);
    }
    const current = sessionRef.current;
    if (!current) return;
    saveJson(STORAGE_KEYS.session, toStoredSession(current));
    void api
      .getMe(serverUrlRef.current, current.token)
      .then((res) => {
        const active = sessionRef.current;
        if (active && active.token === current.token && res.user.id === active.user.id) {
          const merged: Session = { ...active, user: { ...res.user } };
          sessionRef.current = merged;
          setSession(merged);
          saveJson(STORAGE_KEYS.session, toStoredSession(merged));
        }
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function doLogoutLocal(message?: string) {
    const previous = sessionRef.current;
    sessionRef.current = null;
    removeKey(STORAGE_KEYS.session);
    removeKey('lastEmail');
    setSession(null);
    const guestList = loadJson<Attempt[]>(STORAGE_KEYS.attempts('guest'), []);
    attemptsRef.current = guestList;
    setAttempts(guestList);
    setGrade(guestGrade());
    setSyncState('idle');
    setLastSync(null);
    if (message) setToast(message);
    if (previous) {
      void api.logout(serverUrlRef.current, previous.token).catch(() => undefined);
    }
  }

  const syncNow = useCallback(async (override?: Session | null, opts: { silent?: boolean } = {}) => {
    const active = override ?? sessionRef.current;
    if (!active) return;
    if (syncingRef.current) {
      syncAgainRef.current = true;
      return;
    }
    syncingRef.current = true;
    setSyncState('syncing');
    try {
      const unsynced = attemptsRef.current.filter((a) => !a.synced);
      const res = await api.syncResults(serverUrlRef.current, active.token, unsynced);
      if (sessionRef.current?.token === active.token) {
        const merged: Attempt[] = res.attempts.map((a) => ({ ...a, synced: true }));
        attemptsRef.current = merged;
        setAttempts(merged);
        saveJson(STORAGE_KEYS.attempts(active.user.id), merged);
        const now = Date.now();
        setLastSync(now);
        saveString(STORAGE_KEYS.lastSync, String(now));
        setSyncState('synced');
      }
    } catch (error) {
      if (sessionRef.current?.token === active.token) {
        if (error instanceof ApiError && error.status === 401) {
          doLogoutLocal('Сессия истекла. Войди в аккаунт снова.');
        } else {
          setSyncState('offline');
          if (!opts.silent) setToast('Не удалось синхронизировать: нет связи с сервером.');
        }
      }
    } finally {
      syncingRef.current = false;
      if (syncAgainRef.current) {
        syncAgainRef.current = false;
        window.setTimeout(() => {
          void syncNow(undefined, { silent: true });
        }, 0);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (sessionRef.current) void syncNow(sessionRef.current, { silent: true });
  }, [syncNow]);

  useEffect(() => {
    const onOnline = () => {
      if (sessionRef.current) void syncNow(undefined, { silent: true });
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [syncNow]);

  function persistAttempts(owner: string, list: Attempt[]) {
    attemptsRef.current = list;
    setAttempts(list);
    saveJson(STORAGE_KEYS.attempts(owner), list);
  }

  function handleAnswer(attempt: Attempt) {
    const owner = sessionRef.current?.user.id ?? 'guest';
    persistAttempts(owner, [...attemptsRef.current, attempt]);
  }

  function startQuiz(topic: TopicId, quizGrade: Grade = grade) {
    setScreen({ name: 'quiz', topic, grade: quizGrade });
  }

  function startTopic(topic: TopicId) {
    const info = TOPICS.find((t) => t.id === topic);
    const quizGrade: Grade = !info || info.grade === 'both' ? grade : info.grade;
    startQuiz(topic, quizGrade);
  }

  function handleFinish(summary: SummaryData) {
    setScreen({ name: 'summary', summary });
    if (sessionRef.current) void syncNow(sessionRef.current);
  }

  function exitQuiz() {
    setScreen({ name: 'home' });
    if (sessionRef.current) void syncNow(undefined, { silent: true });
  }

  function handleLogin(token: string, rawUser: User) {
    const user: User = { ...rawUser, email: rawUser.email?.toLowerCase() };
    const guestList = loadJson<Attempt[]>(STORAGE_KEYS.attempts('guest'), []);
    const ownList = loadJson<Attempt[]>(STORAGE_KEYS.attempts(user.id), []);
    const byId = new Map<string, Attempt>();
    for (const a of ownList) byId.set(a.id, a);
    for (const a of guestList) {
      if (!byId.has(a.id)) byId.set(a.id, { ...a, synced: false });
    }
    const combined = [...byId.values()].sort((a, b) => a.createdAt - b.createdAt);
    if (guestList.length) saveJson(STORAGE_KEYS.attempts('guest'), []);
    saveJson(STORAGE_KEYS.attempts(user.id), combined);

    const next: Session = { token, user };
    sessionRef.current = next;
    attemptsRef.current = combined;
    setSession(next);
    saveJson(STORAGE_KEYS.session, toStoredSession(next));
    setAttempts(combined);
    setGrade(user.grade);
    setSyncState('idle');
    setScreen({ name: 'home' });
    void syncNow(next);
  }

  function handleLogout() {
    doLogoutLocal('Ты вышел из аккаунта. Результаты остались в аккаунте.');
  }

  async function handleLogoutAll() {
    const current = sessionRef.current;
    if (!current) return;
    try {
      await api.logoutAll(serverUrlRef.current, current.token);
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        setToast('Не удалось выйти на всех устройствах: нет связи с сервером.');
        return;
      }
    }
    doLogoutLocal('Ты вышел из аккаунта на всех устройствах.');
  }

  function handleProfileUpdated(user: User) {
    const current = sessionRef.current;
    if (!current) return;
    const next: Session = { ...current, user: { ...user, email: user.email ?? current.user.email } };
    sessionRef.current = next;
    setSession(next);
    saveJson(STORAGE_KEYS.session, toStoredSession(next));
    if (user.grade !== grade) setGrade(user.grade);
  }

  function changeGrade(nextGrade: Grade) {
    setGrade(nextGrade);
    const current = sessionRef.current;
    if (current) {
      const next: Session = { ...current, user: { ...current.user, grade: nextGrade } };
      sessionRef.current = next;
      setSession(next);
      saveJson(STORAGE_KEYS.session, toStoredSession(next));
      void api.updateProfile(serverUrlRef.current, current.token, { grade: nextGrade }).catch(() => undefined);
    } else {
      saveString(STORAGE_KEYS.guestGrade, String(nextGrade));
    }
  }

  function changeServerUrl(url: string) {
    const safe = safeServerUrl(url);
    setServerUrl(safe);
    serverUrlRef.current = safe;
    saveString(STORAGE_KEYS.serverUrl, safe);
    setSyncState('idle');
    setToast('Адрес сервера сохранён.');
  }

  async function clearHistory(): Promise<boolean> {
    const current = sessionRef.current;
    if (current) {
      try {
        await api.clearResults(serverUrlRef.current, current.token);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          doLogoutLocal('Сессия истекла. Войди в аккаунт снова.');
        } else {
          setToast('Не удалось сбросить результаты: нет связи с сервером.');
        }
        return false;
      }
    }
    persistAttempts(current?.user.id ?? 'guest', []);
    setToast('Результаты сброшены.');
    return true;
  }

  let content: ReactNode;
  switch (screen.name) {
    case 'quiz':
      content = (
        <QuizScreen
          topic={screen.topic}
          grade={screen.grade}
          onAnswer={handleAnswer}
          onFinish={handleFinish}
          onExit={exitQuiz}
        />
      );
      break;
    case 'summary':
      content = (
        <SummaryScreen
          summary={screen.summary}
          syncState={syncState}
          isLoggedIn={!!session}
          onRetry={() => startQuiz(screen.summary.topic, screen.summary.grade)}
          onHome={() => setScreen({ name: 'home' })}
          onHistory={() => setScreen({ name: 'history' })}
        />
      );
      break;
    case 'history':
      content = (
        <HistoryScreen
          attempts={attempts}
          session={session}
          syncState={syncState}
          lastSync={lastSync}
          onSync={() => void syncNow()}
          onClear={clearHistory}
          onLogin={() => setScreen({ name: 'auth' })}
          onHome={() => setScreen({ name: 'home' })}
          onStartTopic={startTopic}
        />
      );
      break;
    case 'account':
      content = (
        <AccountScreen
          session={session}
          serverUrl={serverUrl}
          syncState={syncState}
          lastSync={lastSync}
          attemptsCount={attempts.length}
          onLoginClick={() => setScreen({ name: 'auth' })}
          onLogout={handleLogout}
          onLogoutAll={() => void handleLogoutAll()}
          onProfileUpdated={handleProfileUpdated}
          onSync={() => void syncNow()}
        />
      );
      break;
    case 'auth':
      content = (
        <AuthScreen
          serverUrl={serverUrl}
          onServerUrlChange={changeServerUrl}
          onLogin={handleLogin}
          onBack={() => setScreen({ name: 'home' })}
        />
      );
      break;
    case 'home':
    default:
      content = (
        <HomeScreen
          session={session}
          grade={grade}
          attempts={attempts}
          syncState={syncState}
          onGradeChange={changeGrade}
          onStart={(topic) => startQuiz(topic, grade)}
          onLogin={() => setScreen({ name: 'auth' })}
          onHistory={() => setScreen({ name: 'history' })}
        />
      );
  }

  const isLearning = screen.name === 'home' || screen.name === 'quiz' || screen.name === 'summary';

  return (
    <div className="app">
      <header className="topbar">
        <div className="container topbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => setScreen({ name: 'home' })}
            aria-label="Матемашка — на главную"
          >
            <Logo size={40} />
            <span className="brand-name">Матемашка</span>
          </button>
          <nav className="main-nav" aria-label="Разделы">
            <button
              type="button"
              className={isLearning ? 'active' : ''}
              onClick={() => setScreen({ name: 'home' })}
              title="Занятия"
            >
              <Icon name="home" size={19} />
              <span>Занятия</span>
            </button>
            <button
              type="button"
              className={screen.name === 'history' ? 'active' : ''}
              onClick={() => setScreen({ name: 'history' })}
              title="Результаты"
            >
              <Icon name="chart" size={19} />
              <span>Результаты</span>
            </button>
            <button
              type="button"
              className={screen.name === 'account' || screen.name === 'auth' ? 'active' : ''}
              onClick={() => setScreen(session ? { name: 'account' } : { name: 'auth' })}
              title={session ? 'Аккаунт' : 'Войти'}
            >
              <Icon name="user" size={19} />
              <span>{session ? 'Аккаунт' : 'Войти'}</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="container main">{content}</main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>Матемашка — математика для 1–2 класса</span>
          <span>
            {session
              ? session.user.name.trim()
                ? `Аккаунт: ${session.user.name.trim()}`
                : 'Аккаунт подключён'
              : 'Гостевой режим'}
          </span>
        </div>
      </footer>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
