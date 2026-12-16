import { useMemo, useState, type CSSProperties } from 'react';
import { maskEmail, type Session } from '../api';
import { TOPICS, type Attempt, type TopicId } from '../math';
import type { SyncState } from '../uiTypes';
import { Icon, SyncBadge } from '../icons';

interface HistoryProps {
  attempts: Attempt[];
  session: Session | null;
  syncState: SyncState;
  lastSync: number | null;
  onSync: () => void;
  onClear: () => Promise<boolean>;
  onLogin: () => void;
  onHome: () => void;
  onStartTopic: (topic: TopicId) => void;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === now.toDateString()) return `сегодня, ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `вчера, ${time}`;
  return `${d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}, ${time}`;
}

export function HistoryScreen({
  attempts,
  session,
  syncState,
  lastSync,
  onSync,
  onClear,
  onLogin,
  onHome,
  onStartTopic,
}: HistoryProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);

  const stats = useMemo(() => {
    const correct = attempts.filter((a) => a.isCorrect).length;
    const total = attempts.length;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const recent = [...attempts].sort((a, b) => b.createdAt - a.createdAt).slice(0, 40);
    const perTopic = TOPICS.map((t) => {
      const list = attempts.filter((a) => a.topic === t.id);
      const ok = list.filter((a) => a.isCorrect).length;
      return { info: t, total: list.length, correct: ok, pct: list.length ? Math.round((ok / list.length) * 100) : 0 };
    }).filter((x) => x.total > 0);
    return { total, correct, pct, recent, perTopic };
  }, [attempts]);

  async function handleReset() {
    if (busy) return;
    setBusy(true);
    await onClear();
    setBusy(false);
    setConfirmReset(false);
  }

  if (attempts.length === 0) {
    return (
      <div className="screen history-screen">
        <h1 className="page-title">Мои результаты</h1>
        <div className="empty-card">
          <span className="empty-icon">
            <Icon name="chart" size={40} />
          </span>
          <h2>Пока нет результатов</h2>
          <p>Реши первую тренировку — здесь появятся все ответы, точность и разбор ошибок.</p>
          <button type="button" className="btn primary big" onClick={onHome}>
            <Icon name="home" size={20} /> К темам
          </button>
        </div>
        {!session && (
          <div className="banner banner-info">
            <Icon name="user" size={20} />
            <div className="banner-body">
              <b>Хочешь заниматься с нескольких устройств?</b> Войди по почте — результаты будут сохраняться в
              аккаунте.
            </div>
            <button type="button" className="btn primary small" onClick={onLogin}>
              Войти
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="screen history-screen">
      <div className="page-head">
        <div>
          <h1 className="page-title">Мои результаты</h1>
          <p className="page-sub">
            {session
              ? `Аккаунт: ${maskEmail(session.user.email) || 'подключён'}`
              : 'Гостевой режим: результаты хранятся на этом устройстве.'}
          </p>
        </div>
        <div className="page-actions">
          {session ? (
            <div className="sync-panel">
              <SyncBadge state={syncState} />
              <button
                type="button"
                className="btn secondary small"
                onClick={onSync}
                disabled={syncState === 'syncing'}
              >
                <Icon name="sync" size={16} /> Синхронизировать
              </button>
              {lastSync && syncState !== 'offline' && (
                <span className="sync-time">Сохранено: {formatDate(lastSync)}</span>
              )}
            </div>
          ) : (
            <button type="button" className="btn primary small" onClick={onLogin}>
              <Icon name="user" size={16} /> Войти в аккаунт
            </button>
          )}
          <button type="button" className="btn danger-ghost small" onClick={() => setConfirmReset(true)}>
            <Icon name="trash" size={16} /> Сбросить результаты
          </button>
        </div>
      </div>

      {!session && (
        <div className="banner banner-info">
          <Icon name="user" size={20} />
          <div className="banner-body">
            <b>Гостевой режим.</b> Войди по почте, чтобы результаты сохранялись в аккаунте и были доступны на
            телефоне и компьютере.
          </div>
          <button type="button" className="btn primary small" onClick={onLogin}>
            Войти
          </button>
        </div>
      )}

      <div className="stat-cards">
        <div className="stat-card">
          <span className="stat-label">Всего ответов</span>
          <b className="stat-num">{stats.total}</b>
        </div>
        <div className="stat-card stat-ok">
          <span className="stat-label">Верных</span>
          <b className="stat-num">{stats.correct}</b>
        </div>
        <div className="stat-card stat-bad">
          <span className="stat-label">С ошибкой</span>
          <b className="stat-num">{stats.total - stats.correct}</b>
        </div>
        <div className="stat-card stat-accent">
          <span className="stat-label">Точность</span>
          <b className="stat-num">{stats.pct}%</b>
        </div>
      </div>

      <section className="panel">
        <h2 className="panel-title">По темам</h2>
        <div className="topic-stats">
          {stats.perTopic.map(({ info, total, correct, pct }) => (
            <button
              type="button"
              key={info.id}
              className="topic-stat"
              style={{ '--accent': info.color } as CSSProperties}
              onClick={() => onStartTopic(info.id)}
              title="Начать тренировку по этой теме"
            >
              <span className="topic-stat-icon">
                <Icon name={info.icon} size={20} />
              </span>
              <span className="topic-stat-body">
                <span className="topic-stat-head">
                  <b>{info.title}</b>
                  <span>
                    {correct} из {total} · {pct}%
                  </span>
                </span>
                <span className="topic-bar">
                  <i style={{ width: `${pct}%` }} />
                </span>
              </span>
              <Icon name="chevron" size={18} />
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Последние ответы</h2>
        <ul className="history-list">
          {stats.recent.map((a) => {
            const info = TOPICS.find((t) => t.id === a.topic);
            return (
              <li key={a.id} className={`history-item ${a.isCorrect ? 'is-ok' : 'is-bad'}`}>
                <span className="review-mark">
                  <Icon name={a.isCorrect ? 'check' : 'x'} size={18} />
                </span>
                <div className="history-body">
                  <div className="history-meta">
                    <span>{info?.title ?? a.topic}</span>
                    <span>{a.grade} класс</span>
                    <span>{formatDate(a.createdAt)}</span>
                  </div>
                  <div className="review-prompt">{a.prompt}</div>
                  <div className="review-detail">
                    {a.isCorrect ? (
                      <>
                        Ответ: <b>{a.given}</b>
                      </>
                    ) : (
                      <>
                        Твой ответ: <b>{a.given}</b> · Правильный ответ: <b>{a.correctAnswer}</b>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {attempts.length > 40 && <p className="panel-note">Показаны 40 последних ответов из {attempts.length}.</p>}
      </section>

      {confirmReset && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setConfirmReset(false);
          }}
        >
          <div className="modal">
            <h3 id="reset-title">Сбросить все результаты?</h3>
            <p>
              {session
                ? 'Все ответы, статистика и прогресс по темам будут удалены из аккаунта на всех устройствах. Это действие нельзя отменить.'
                : 'Все ответы, статистика и прогресс по темам будут удалены на этом устройстве. Это действие нельзя отменить.'}
            </p>
            <div className="modal-actions">
              <button type="button" className="btn secondary" onClick={() => setConfirmReset(false)} disabled={busy}>
                Отмена
              </button>
              <button type="button" className="btn danger" onClick={() => void handleReset()} disabled={busy}>
                {busy ? 'Сбрасываем…' : 'Да, сбросить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
