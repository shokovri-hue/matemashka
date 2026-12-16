import type { CSSProperties } from 'react';
import { TOPICS, type Attempt } from '../math';
import type { SummaryData, SyncState } from '../uiTypes';
import { Icon } from '../icons';

interface SummaryProps {
  summary: SummaryData;
  syncState: SyncState;
  isLoggedIn: boolean;
  onRetry: () => void;
  onHome: () => void;
  onHistory: () => void;
}

function praise(pct: number): { title: string; text: string } {
  if (pct === 100) return { title: 'Идеально!', text: 'Все ответы верные. Ты отлично справился с темой!' };
  if (pct >= 80) return { title: 'Отличная работа!', text: 'Почти всё получилось. Загляни в разбор ошибок — и будет ещё лучше.' };
  if (pct >= 50) return { title: 'Хороший результат!', text: 'Половина дела уже сделана. Повтори разбор и попробуй ещё раз.' };
  return { title: 'Не расстраивайся!', text: 'Ошибки помогают учиться. Прочитай объяснения и попробуй ещё раз.' };
}

function syncNote(isLoggedIn: boolean, state: SyncState): string {
  if (!isLoggedIn) return 'Результаты сохранены на этом устройстве. Войди в аккаунт, чтобы они были доступны на всех устройствах.';
  if (state === 'synced') return 'Результаты сохранены в аккаунте и уже доступны на других устройствах.';
  if (state === 'syncing') return 'Сохраняем результаты в аккаунт…';
  if (state === 'offline') return 'Нет связи с сервером: результаты сохранены на устройстве и отправятся в аккаунт позже.';
  return 'Результаты сохранены.';
}

export function SummaryScreen({ summary, syncState, isLoggedIn, onRetry, onHome, onHistory }: SummaryProps) {
  const info = TOPICS.find((t) => t.id === summary.topic);
  const pct = Math.round((summary.correct / summary.total) * 100);
  const words = praise(pct);
  const style = { '--accent': info?.color ?? '#5B5BD6', '--pct': `${pct * 3.6}deg` } as CSSProperties;
  const wrong = summary.attempts.filter((a) => !a.isCorrect);

  return (
    <div className="screen summary-screen">
      <section className="summary-hero" style={style}>
        <div className="score-ring" role="img" aria-label={`${summary.correct} из ${summary.total} верно`}>
          <div className="score-ring-inner">
            <b>{pct}%</b>
            <span>
              {summary.correct} из {summary.total}
            </span>
          </div>
        </div>
        <div className="summary-text">
          <span className="question-topic summary-topic">
            <Icon name={info?.icon ?? 'spark'} size={15} /> {info?.title ?? ''}
          </span>
          <h1>{words.title}</h1>
          <p>{words.text}</p>
          <div className="summary-stats">
            <span className="pill pill-ok">
              <Icon name="check" size={15} /> Верно: {summary.correct}
            </span>
            <span className="pill pill-bad">
              <Icon name="x" size={15} /> Ошибок: {wrong.length}
            </span>
          </div>
        </div>
      </section>

      <div className={`banner ${isLoggedIn && syncState === 'offline' ? 'banner-warn' : 'banner-info'}`}>
        <Icon name={isLoggedIn && syncState === 'offline' ? 'cloudOff' : 'cloud'} size={20} />
        <div className="banner-body">{syncNote(isLoggedIn, syncState)}</div>
      </div>

      <div className="summary-actions">
        <button type="button" className="btn primary big" onClick={onRetry}>
          <Icon name="refresh" size={20} /> Ещё раз
        </button>
        <button type="button" className="btn secondary big" onClick={onHome}>
          <Icon name="home" size={20} /> К темам
        </button>
        <button type="button" className="btn ghost big" onClick={onHistory}>
          <Icon name="chart" size={20} /> Все результаты
        </button>
      </div>

      <h2 className="section-title">Разбор ответов</h2>
      <ol className="review-list">
        {summary.attempts.map((a: Attempt, i) => (
          <li key={a.id} className={`review-item ${a.isCorrect ? 'is-ok' : 'is-bad'}`}>
            <span className="review-mark">
              <Icon name={a.isCorrect ? 'check' : 'x'} size={18} />
            </span>
            <div className="review-body">
              <div className="review-prompt">
                <span className="review-num">{i + 1}.</span> {a.prompt}
              </div>
              <div className="review-detail">
                {a.isCorrect ? (
                  <>
                    Правильно: <b>{a.correctAnswer}</b>
                  </>
                ) : (
                  <>
                    Твой ответ: <b>{a.given}</b> · Правильный ответ: <b>{a.correctAnswer}</b>
                  </>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
