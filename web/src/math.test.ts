import { describe, expect, it } from 'vitest';
import {
  TOPICS,
  generateQuestion,
  generateQuiz,
  gradeTopics,
  gradesForTopic,
  mulberry32,
  sessionSize,
  type ChoiceQuestion,
  type Grade,
  type GridQuestion,
  type InputQuestion,
  type Question,
  type TopicId,
} from './math';

function evalSimple(expr: string): number {
  const m = /^(\d+)(?: ([+−]) (\d+))?$/.exec(expr.trim());
  if (!m) throw new Error(`Не разобрать выражение: ${expr}`);
  if (!m[2]) return Number(m[1]);
  return m[2] === '+' ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3]);
}

function solveInputFromPrompt(q: InputQuestion): number | null {
  let m = /^(\d+) \+ ☐ = (\d+)$/.exec(q.prompt);
  if (m) return Number(m[2]) - Number(m[1]);
  m = /^☐ \+ (\d+) = (\d+)$/.exec(q.prompt);
  if (m) return Number(m[2]) - Number(m[1]);
  m = /^(\d+) = (\d+) \+ ☐$/.exec(q.prompt);
  if (m) return Number(m[1]) - Number(m[2]);
  m = /^(\d+) = ☐ \+ (\d+)$/.exec(q.prompt);
  if (m) return Number(m[1]) - Number(m[2]);
  m = /^☐ − (\d+) = (\d+)$/.exec(q.prompt);
  if (m) return Number(m[1]) + Number(m[2]);
  m = /^(\d+) − ☐ = (\d+)$/.exec(q.prompt);
  if (m) return Number(m[1]) - Number(m[2]);
  m = /^(\d+) \+ (\d+) = ☐$/.exec(q.prompt);
  if (m) return Number(m[1]) + Number(m[2]);
  m = /^(\d+) − (\d+) = ☐$/.exec(q.prompt);
  if (m) return Number(m[1]) - Number(m[2]);
  m = /^(\d+) ([+−]) (\d+) ([+−]) (\d+) = ☐$/.exec(q.prompt);
  if (m) {
    const first = m[2] === '+' ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3]);
    return m[4] === '+' ? first + Number(m[5]) : first - Number(m[5]);
  }

  const rect = /со сторонами (\d+) см и (\d+) см/.exec(q.prompt);
  if (rect) {
    const a = Number(rect[1]);
    const b = Number(rect[2]);
    return q.topic === 'perimeter' ? (a + b) * 2 : a * b;
  }
  const square = /квадрата со стороной (\d+) см/.exec(q.prompt);
  if (square) {
    const a = Number(square[1]);
    return q.topic === 'perimeter' ? a * 4 : a * a;
  }
  const tri = /равны (\d+) см/.exec(q.prompt);
  if (tri) return Number(tri[1]) * 3;
  return null;
}

function simulateGrid(q: GridQuestion): { x: number; y: number; inside: boolean } {
  const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
  let x = q.start.x;
  let y = q.start.y;
  let inside = true;
  for (const m of q.moves) {
    const [dx, dy] = delta[m.dir];
    x += dx * m.steps;
    y += dy * m.steps;
    if (x < 0 || y < 0 || x >= q.cols || y >= q.rows) inside = false;
  }
  return { x, y, inside };
}

function checkCompare(q: ChoiceQuestion) {
  expect(q.options).toEqual(['>', '<', '=']);
  const m = /^(.*) … (.*)$/.exec(q.prompt);
  expect(m, q.prompt).not.toBeNull();
  const left = evalSimple(m![1]);
  const right = evalSimple(m![2]);
  const sign = left > right ? '>' : left < right ? '<' : '=';
  expect(q.options[q.answer], q.prompt).toBe(sign);
  expect(q.explanation).toContain(sign);
}

describe('генератор заданий', () => {
  it('все темы описаны и у каждой есть класс', () => {
    expect(TOPICS.length).toBe(13);
    for (const t of TOPICS) {
      expect(gradesForTopic(t.id).length).toBeGreaterThan(0);
    }
    expect(gradeTopics(1)).toEqual(
      expect.arrayContaining(['composition', 'addition', 'subtraction', 'missing', 'twoStep', 'compare', 'word', 'compareWord', 'marathon', 'grid']),
    );
    expect(gradeTopics(2)).toEqual(expect.arrayContaining(['perimeter', 'area', 'review', 'grid']));
  });

  for (const topic of TOPICS.map((t) => t.id) as TopicId[]) {
    for (const grade of gradesForTopic(topic) as Grade[]) {
      it(`${topic} (${grade} класс): 250 заданий корректны`, () => {
        const rng = mulberry32(1234 + grade * 17 + topic.length);
        for (let i = 0; i < 250; i += 1) {
          const q: Question = generateQuestion(topic, grade, rng);
          expect(q.grade).toBe(grade);
          expect(q.prompt.length).toBeGreaterThan(3);
          expect(q.explanation.length).toBeGreaterThan(3);
          expect(q.prompt.length).toBeLessThanOrEqual(500);
          expect(q.explanation.length).toBeLessThanOrEqual(500);

          if (q.kind === 'grid') {
            expect(topic).toBe('grid');
            expect(q.cols).toBe(grade === 1 ? 6 : 7);
            expect(q.rows).toBe(q.cols);
            expect(q.moves.length).toBe(grade === 1 ? 3 : 4);
            const sim = simulateGrid(q);
            expect(sim.inside).toBe(true);
            expect(sim.x).toBe(q.target.x);
            expect(sim.y).toBe(q.target.y);
            expect(q.target.x === q.start.x && q.target.y === q.start.y).toBe(false);
            expect(q.answer).toBe(q.target.y * q.cols + q.target.x);
            for (const m of q.moves) {
              expect(m.steps).toBeGreaterThanOrEqual(1);
              expect(m.steps).toBeLessThanOrEqual(grade === 1 ? 2 : 3);
            }
            expect(q.prompt).toContain('От точки старта');
            continue;
          }

          if (q.kind === 'choice') {
            expect(['compare', 'review', 'marathon']).toContain(topic);
            checkCompare(q);
            continue;
          }

          // Дальше — задания с вводом числа
          expect(Number.isInteger(q.answer)).toBe(true);
          expect(q.answer).toBeGreaterThanOrEqual(1);
          expect(q.answer).toBeLessThanOrEqual(topic === 'perimeter' ? 90 : topic === 'area' ? 81 : 20);

          const solved = solveInputFromPrompt(q);
          if (['composition', 'addition', 'subtraction', 'missing', 'twoStep', 'perimeter', 'area'].includes(topic)) {
            expect(solved, q.prompt).toBe(q.answer);
          } else if (solved !== null) {
            expect(solved, q.prompt).toBe(q.answer);
          }

          if (['composition', 'addition', 'subtraction', 'missing', 'twoStep', 'perimeter', 'area'].includes(topic)) {
            expect(solved, q.prompt).not.toBeNull();
          }

          if (topic === 'review') {
            expect(q.topic).toBe('review');
          }
          if (topic === 'marathon') {
            expect(q.topic).toBe('marathon');
          }
          if (['word', 'compareWord'].includes(topic) || (topic === 'review' && solved === null)) {
            expect(q.prompt.endsWith('?')).toBe(true);
            expect(q.explanation).toContain(`= ${q.answer}`);
            expect(q.answer).toBeLessThanOrEqual(20);
            expect(q.unit).toBe('');
          }
          if (topic === 'compareWord') {
            expect(q.prompt).toContain('На сколько');
          }
          if (topic === 'perimeter') {
            expect(q.unit).toBe('см');
            expect(q.figure).toBeDefined();
          }
          if (topic === 'area') {
            expect(q.unit).toBe('см²');
            expect(q.figure).toBeDefined();
            expect(q.answer).toBeLessThanOrEqual(81);
          }
          if (['composition', 'addition', 'subtraction', 'missing', 'twoStep', 'word', 'compareWord', 'review', 'marathon'].includes(topic)) {
            expect(q.unit).toBe('');
          }
        }
      });
    }
  }

  it('generateQuiz не повторяет задания и соблюдает размер сессии', () => {
    for (const topic of TOPICS.map((t) => t.id) as TopicId[]) {
      const grade = gradesForTopic(topic)[0];
      const rng = mulberry32(99 + topic.length);
      const count = sessionSize(topic);
      const quiz = generateQuiz(topic, grade, count, rng);
      expect(quiz.length).toBe(count);
      const keys = new Set(
        quiz.map((q) =>
          q.kind === 'grid' ? `${q.prompt}|${q.target.x},${q.target.y}` : `${q.prompt}|${q.answer}`,
        ),
      );
      expect(keys.size).toBe(count);
    }
  });

  it('марафон для 1 класса — 30 примеров, среди них есть и ввод, и сравнение', () => {
    expect(sessionSize('marathon')).toBe(30);
    const quiz = generateQuiz('marathon', 1, 30, mulberry32(2024));
    expect(quiz.length).toBe(30);
    const kinds = new Set(quiz.map((q) => q.kind));
    expect(kinds.has('input')).toBe(true);
    expect(kinds.has('choice')).toBe(true);
    for (const q of quiz) {
      expect(q.topic).toBe('marathon');
      expect(q.grade).toBe(1);
    }
  });

  it('сравнение: встречаются все три знака', () => {
    const rng = mulberry32(55);
    const signs = new Set<string>();
    for (let i = 0; i < 300; i += 1) {
      const q = generateQuestion('compare', 1, rng);
      expect(q.kind).toBe('choice');
      if (q.kind === 'choice') {
        checkCompare(q);
        signs.add(q.options[q.answer]);
      }
    }
    expect([...signs].sort()).toEqual(['<', '=', '>']);
  });

  it('тексты задач бывают разными (не одна и та же формулировка)', () => {
    const rng = mulberry32(7);
    const prompts = new Set<string>();
    for (let i = 0; i < 60; i += 1) {
      prompts.add(generateQuestion('word', 1, rng).prompt);
    }
    expect(prompts.size).toBeGreaterThan(20);
  });
});
