import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  TOPICS,
  cellLabel,
  choiceWord,
  correctText,
  generateQuiz,
  moveText,
  sessionSize,
  uid,
  type Attempt,
  type Grade,
  type GridPos,
  type Question,
  type TopicId,
} from '../math';
import type { SummaryData } from '../uiTypes';
import { FigureView, GridBoard } from '../components';
import { Icon } from '../icons';

interface QuizProps {
  topic: TopicId;
  grade: Grade;
  onAnswer: (attempt: Attempt) => void;
  onFinish: (summary: SummaryData) => void;
  onExit: () => void;
}

interface AnswerState {
  correct: boolean;
  givenLabel: string;
}

export function QuizScreen({ topic, grade, onAnswer, onFinish, onExit }: QuizProps) {
  const [questions] = useState<Question[]>(() => generateQuiz(topic, grade, sessionSize(topic)));
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [chosen, setChosen] = useState<GridPos | null>(null);
  const [chosenOption, setChosenOption] = useState<number | null>(null);
  const [result, setResult] = useState<AnswerState | null>(null);
  const [answers, setAnswers] = useState<Attempt[]>([]);
  const [askExit, setAskExit] = useState(false);
  const shownAt = useRef<number>(Date.now());
  const nextRef = useRef<HTMLButtonElement>(null);
  const answersRef = useRef<Attempt[]>([]);

  const q = questions[index];
  const info = TOPICS.find((t) => t.id === topic);
  const isLast = index + 1 >= questions.length;
  const correctSoFar = answers.filter((a) => a.isCorrect).length;

  useEffect(() => {
    if (result) nextRef.current?.focus();
  }, [result]);

  function submit(isCorrect: boolean, given: string, givenLabel: string) {
    const current = questions[index];
    const attempt: Attempt = {
      id: uid(),
      topic,
      grade,
      prompt: current.prompt,
      given,
      correctAnswer:
        current.kind === 'grid'
          ? cellLabel(current, current.target.x, current.target.y)
          : current.kind === 'choice'
            ? current.options[current.answer]
            : String(current.answer),
      isCorrect,
      createdAt: Date.now(),
      durationMs: Math.max(0, Date.now() - shownAt.current),
    };
    const updated = [...answersRef.current, attempt];
    answersRef.current = updated;
    setAnswers(updated);
    onAnswer(attempt);
    setResult({ correct: isCorrect, givenLabel });
  }

  function pressDigit(digit: string) {
    if (result) return;
    setValue((v) => {
      if (v.length >= 4) return v;
      if (v === '' && digit === '0') return v;
      return v + digit;
    });
  }

  function backspace() {
    if (result) return;
    setValue((v) => v.slice(0, -1));
  }

  function clearValue() {
    if (result) return;
    setValue('');
  }

  function checkInput() {
    if (result || q.kind !== 'input' || !value) return;
    const numeric = Number(value);
    const isCorrect = numeric === q.answer;
    const suffix = q.unit ? ` ${q.unit}` : '';
    submit(isCorrect, String(numeric), `${numeric}${suffix}`);
  }

  function pickCell(x: number, y: number) {
    if (result || q.kind !== 'grid') return;
    const label = cellLabel(q, x, y);
    setChosen({ x, y });
    submit(x === q.target.x && y === q.target.y, label, label);
  }

  function pickOption(index: number) {
    if (result || q.kind !== 'choice') return;
    setChosenOption(index);
    const option = q.options[index];
    submit(index === q.answer, option, `${option} (${choiceWord(option)})`);
  }

  function next() {
    if (isLast) {
      const list = answersRef.current;
      onFinish({
        topic,
        grade,
        total: questions.length,
        correct: list.filter((a) => a.isCorrect).length,
        attempts: list,
      });
      return;
    }
    setIndex((i) => i + 1);
    setValue('');
    setChosen(null);
    setChosenOption(null);
    setResult(null);
    shownAt.current = Date.now();
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (q.kind !== 'input' || result) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        pressDigit(event.key);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        backspace();
      } else if (event.key === 'Enter' && value) {
        event.preventDefault();
        checkInput();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const accentStyle = { '--accent': info?.color ?? '#5B5BD6' } as CSSProperties;

  return (
    <div className="screen quiz-screen">
      <div className="quiz-top">
        <button type="button" className="btn ghost small" onClick={() => setAskExit(true)}>
          <Icon name="arrowLeft" size={18} /> Выйти
        </button>
        <div className="quiz-progress-text">
          Вопрос <b>{index + 1}</b> из {questions.length}
        </div>
        <div className="quiz-score" title="Верных ответов в этой тренировке">
          <Icon name="check" size={16} /> {correctSoFar}
        </div>
      </div>

      <div className="progress-track" aria-hidden="true">
        <i style={{ width: `${((index + (result ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>

      <div className="question-card" key={q.id} style={accentStyle}>
        <span className="question-topic">
          <Icon name={info?.icon ?? 'spark'} size={15} /> {info?.title ?? ''}
        </span>

        {q.kind === 'grid' ? (
          <>
            <p className="prompt prompt-grid">От точки старта выполни шаги:</p>
            <div className="move-chips">
              {q.moves.map((m, i) => (
                <span className="move-chip" key={i}>
                  <span className="move-num">{i + 1}</span>
                  {moveText(m)}
                </span>
              ))}
            </div>
            <p className="prompt-sub">Отметь клетку, в которой ты окажешься.</p>
            <GridBoard q={q} chosen={chosen} revealed={!!result} onPick={pickCell} />
          </>
        ) : q.kind === 'choice' ? (
          <>
            <p className="prompt">{q.prompt}</p>
            <p className="prompt-sub">Поставь знак: больше (&gt;), меньше (&lt;) или равно (=).</p>
            <div className="choice-row" role="group" aria-label="Варианты ответа">
              {q.options.map((option, i) => {
                const classes = ['choice-btn'];
                if (result && i === q.answer) classes.push('is-correct');
                if (result && chosenOption === i && i !== q.answer) classes.push('is-wrong');
                return (
                  <button
                    key={option}
                    type="button"
                    className={classes.join(' ')}
                    disabled={!!result}
                    aria-label={`${option} — ${choiceWord(option)}`}
                    onClick={() => pickOption(i)}
                  >
                    <span className="choice-sign">{option}</span>
                    <span className="choice-word">{choiceWord(option)}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <p className="prompt">{q.prompt}</p>
            {q.figure && <FigureView figure={q.figure} mode={topic === 'area' ? 'area' : 'perimeter'} />}
          </>
        )}
      </div>

      {q.kind === 'input' && !result && (
        <div className="answer-area">
          <div className="answer-display">
            <span className="answer-label">Ответ</span>
            <span className={`answer-value ${value ? '' : 'answer-empty'}`}>{value || '?'}</span>
            {q.unit && <span className="answer-unit">{q.unit}</span>}
          </div>
          <div className="keypad" role="group" aria-label="Цифровая клавиатура">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button type="button" key={d} className="key" onClick={() => pressDigit(d)}>
                {d}
              </button>
            ))}
            <button type="button" className="key key-fn" onClick={backspace} aria-label="Стереть последнюю цифру">
              <Icon name="backspace" size={24} />
            </button>
            <button type="button" className="key" onClick={() => pressDigit('0')}>
              0
            </button>
            <button type="button" className="key key-fn" onClick={clearValue} aria-label="Очистить ответ">
              <Icon name="x" size={22} />
            </button>
          </div>
          <button type="button" className="btn primary big check-btn" disabled={!value} onClick={checkInput}>
            Проверить
          </button>
        </div>
      )}

      {q.kind === 'grid' && !result && (
        <p className="grid-hint">
          <Icon name="spark" size={16} /> Нажми на ту клетку, где окажется фишка после всех шагов.
        </p>
      )}

      {result && (
        <div className={`feedback ${result.correct ? 'feedback-ok' : 'feedback-bad'}`} role="status" aria-live="polite">
          <div className="feedback-icon">
            <Icon name={result.correct ? 'check' : 'x'} size={28} />
          </div>
          <div className="feedback-body">
            <div className="feedback-title">{result.correct ? 'Верно!' : 'Неверно'}</div>
            {!result.correct && (
              <div className="feedback-line">
                Твой ответ: <b>{result.givenLabel}</b>. Правильный ответ: <b>{correctText(q)}</b>.
              </div>
            )}
            {result.correct && (
              <div className="feedback-line">
                Правильный ответ: <b>{correctText(q)}</b>.
              </div>
            )}
            <div className="feedback-explain">{q.explanation}</div>
          </div>
          <button ref={nextRef} type="button" className="btn primary feedback-next" onClick={next}>
            {isLast ? 'Показать результат' : 'Дальше'} <Icon name="arrowRight" size={18} />
          </button>
        </div>
      )}

      {askExit && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="exit-title">
          <div className="modal">
            <h3 id="exit-title">Прервать тренировку?</h3>
            <p>
              Ответы, которые ты уже дал, останутся в результатах. Оставшиеся задания не будут засчитаны.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn secondary" onClick={() => setAskExit(false)}>
                Продолжить
              </button>
              <button type="button" className="btn danger" onClick={onExit}>
                Прервать
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
