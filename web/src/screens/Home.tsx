import type { CSSProperties } from 'react';
import type { Session } from '../api';
import type { SyncState } from '../uiTypes';
import { TOPICS, gradeTopics, type Attempt, type Grade, type TopicId } from '../math';
import { Icon } from '../icons';

interface HomeProps {
  session: Session | null;
  grade: Grade;
  attempts: Attempt[];
  syncState: SyncState;
  onGradeChange: (grade: Grade) => void;
  onStart: (topic: TopicId) => void;
  onLogin: () => void;
  onHistory: () => void;
}

export function HomeScreen({
  session,
  grade,
  attempts,
  syncState,
  onGradeChange,
  onStart,
  onLogin,
  onHistory,
}: HomeProps) {
  const name = session?.user.name?.trim();
  const greeting = name ? `Привет, ${name}!` : 'Привет!';
  const topics = gradeTopics(grade);
  const gradeAttempts = attempts.filter((a) => a.grade === grade);
  const gradeCorrect = gradeAttempts.filter((a) => a.isCorrect).length;
  const accuracy = gradeAttempts.length ? Math.round((gradeCorrect / gradeAttempts.length) * 100) : 0;

  return (
    <div className="screen home-screen">
      <section className="hero">
        <div className="hero-text">
          <h1>{greeting}</h1>
          <p>
            {grade === 1
              ? 'Примеры на сложение и вычитание, состав числа, сравнение, задачи и клеточные шаги — очень много заданий.'
              : 'Считаем периметр и площадь, повторяем программу 1 класса и тренируем внимание.'}
          </p>
          <p className="hero-note">После каждого ответа Матемашка сразу покажет, верно ты решил или нет.</p>
        </div>
        <div className="hero-stats" aria-label="Успехи за выбранный класс">
          <div className="hero-stat">
            <span className="hero-stat-num">{gradeAttempts.length}</span>
            <span className="hero-stat-label">ответов</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-num">{gradeCorrect}</span>
            <span className="hero-stat-label">верно</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-num">{gradeAttempts.length ? `${accuracy}%` : '—'}</span>
            <span className="hero-stat-label">точность</span>
          </div>
        </div>
      </section>

      {!session && (
        <div className="banner banner-info">
          <Icon name="user" size={20} />
          <div className="banner-body">
            <b>Занимаешься без аккаунта.</b> Результаты хранятся только на этом устройстве. Войди по почте, чтобы
            заниматься с телефона и компьютера и не потерять прогресс.
          </div>
          <button type="button" className="btn primary small" onClick={onLogin}>
            Войти
          </button>
        </div>
      )}

      {session && syncState === 'offline' && (
        <div className="banner banner-warn">
          <Icon name="cloudOff" size={20} />
          <div className="banner-body">
            <b>Нет связи с сервером.</b> Ответы сохраняются на устройстве и отправятся в аккаунт, как только появится
            интернет.
          </div>
        </div>
      )}

      <div className="grade-row">
        <div className="grade-switch" role="tablist" aria-label="Выбери класс">
          <button
            type="button"
            role="tab"
            aria-selected={grade === 1}
            className={grade === 1 ? 'active' : ''}
            onClick={() => onGradeChange(1)}
          >
            1 класс
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={grade === 2}
            className={grade === 2 ? 'active' : ''}
            onClick={() => onGradeChange(2)}
          >
            2 класс
          </button>
        </div>
        {gradeAttempts.length > 0 && (
          <button type="button" className="link-btn" onClick={onHistory}>
            Мои результаты <Icon name="chevron" size={16} />
          </button>
        )}
      </div>

      <h2 className="section-title">{grade === 1 ? 'Темы 1 класса' : 'Темы 2 класса'}</h2>

      <div className="topics-grid">
        {topics.map((topicId) => {
          const info = TOPICS.find((t) => t.id === topicId);
          if (!info) return null;
          const list = attempts.filter((a) => a.topic === info.id && a.grade === grade);
          const correct = list.filter((a) => a.isCorrect).length;
          const pct = list.length ? Math.round((correct / list.length) * 100) : 0;
          const style = { '--accent': info.color } as CSSProperties;
          return (
            <button
              type="button"
              key={info.id}
              className="topic-card"
              style={style}
              onClick={() => onStart(info.id)}
            >
              <span className="topic-icon">
                <Icon name={info.icon} size={28} />
              </span>
              <span className="topic-body">
                <span className="topic-title">{info.title}</span>
                <span className="topic-desc">{info.desc}</span>
                <span className={`topic-meta ${list.length ? '' : 'topic-meta-empty'}`}>
                  {list.length ? `${correct} из ${list.length} верно · ${pct}%` : 'Ещё не решали'}
                </span>
                {list.length > 0 && (
                  <span className="topic-bar" aria-hidden="true">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                )}
              </span>
              <span className="topic-go">
                <Icon name="chevron" size={22} />
              </span>
            </button>
          );
        })}
      </div>

      <p className="home-foot">
        В каждой тренировке от 8 до 30 заданий. Можно возвращаться к теме сколько угодно раз — задания каждый раз новые.
      </p>
    </div>
  );
}
