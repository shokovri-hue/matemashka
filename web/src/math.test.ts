import { describe, expect, it } from 'vitest';
import {
  TOPICS,
  generateQuestion,
  generateQuiz,
  gradesForTopic,
  mulberry32,
  sessionSize,
  type Grade,
  type GridQuestion,
  type InputQuestion,
  type Question,
  type TopicId,
} from './math';

function solveInputFromPrompt(q: InputQuestion): number | null {
  let m = /^(\d+) \+ ☐ = (\d+)$/.exec(q.prompt);
  if (m) return Number(m[2]) - Number(m[1]);
  m = /^☐ \+ (\d+) = (\d+)$/.exec(q.prompt);
  if (m) return Number(m[2]) - Number(m[1]);
  m = /^(\d+) = (\d+) \+ ☐$/.exec(q.prompt);
  if (m) return Number(m[1]) - Number(m[2]);
  m = /^(\d+) = ☐ \+ (\d+)$/.exec(q.prompt);
  if (m) return Number(m[1]) - Number(m[2]);
  m = /^(\d+) \+ (\d+) = ☐$/.exec(q.prompt);
  if (m) return Number(m[1]) + Number(m[2]);
  m = /^(\d+) − (\d+) = ☐$/.exec(q.prompt);
  if (m) return Number(m[1]) - Number(m[2]);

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

describe('генератор заданий', () => {
  it('все темы описаны и у каждой есть класс', () => {
    expect(TOPICS.length).toBe(8);
    for (const t of TOPICS) {
      const grades = gradesForTopic(t.id);
      expect(grades.length).toBeGreaterThan(0);
    }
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

          if (q.kind === 'grid') {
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

          expect(Number.isInteger(q.answer)).toBe(true);
          expect(q.answer).toBeGreaterThanOrEqual(1);

          if (['composition', 'addition', 'subtraction', 'perimeter', 'area'].includes(topic)) {
            const solved = solveInputFromPrompt(q);
            expect(solved, q.prompt).toBe(q.answer);
          }
          if (topic === 'addition' || topic === 'subtraction' || topic === 'composition') {
            expect(q.answer).toBeLessThanOrEqual(20);
            expect(q.answer).toBeGreaterThanOrEqual(1);
          }
          if (topic === 'review') {
            expect(q.topic).toBe('review');
            expect(q.answer).toBeLessThanOrEqual(20);
          }
          if (topic === 'word') {
            expect(q.prompt.endsWith('?')).toBe(true);
            expect(q.answer).toBeLessThanOrEqual(20);
            expect(q.explanation).toContain(`= ${q.answer}`);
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
          if (['composition', 'addition', 'subtraction', 'word', 'review'].includes(topic)) {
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
      const keys = new Set(quiz.map((q) => (q.kind === 'grid' ? `${q.prompt}|${q.target.x},${q.target.y}` : `${q.prompt}|${q.answer}`)));
      expect(keys.size).toBe(count);
    }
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
