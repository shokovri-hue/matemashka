export type Grade = 1 | 2;
export type TopicId =
  | 'composition'
  | 'addition'
  | 'subtraction'
  | 'missing'
  | 'twoStep'
  | 'compare'
  | 'word'
  | 'compareWord'
  | 'marathon'
  | 'perimeter'
  | 'area'
  | 'review'
  | 'grid';

export type IconName =
  | 'puzzle'
  | 'plus'
  | 'minus'
  | 'question'
  | 'layers'
  | 'compare'
  | 'book'
  | 'scale'
  | 'bolt'
  | 'ruler'
  | 'square'
  | 'refresh'
  | 'path';

export interface TopicInfo {
  id: TopicId;
  title: string;
  desc: string;
  color: string;
  grade: Grade | 'both';
  icon: IconName;
}

export type MoveDir = 'up' | 'down' | 'left' | 'right';
export interface Move {
  dir: MoveDir;
  steps: number;
}
export interface GridPos {
  x: number;
  y: number;
}

export type MetricKind = 'input' | 'choice' | 'grid';

export interface BaseQuestion {
  id: string;
  topic: TopicId;
  grade: Grade;
  kind: MetricKind;
  prompt: string;
  explanation: string;
  figure?: Figure;
  answer: number;
}

export interface Figure {
  shape: 'rect' | 'square' | 'triangle';
  a: number;
  b?: number;
}

export interface InputQuestion extends BaseQuestion {
  kind: 'input';
  unit: string;
}

export interface ChoiceQuestion extends BaseQuestion {
  kind: 'choice';
  options: string[];
}

export interface GridQuestion extends BaseQuestion {
  kind: 'grid';
  cols: number;
  rows: number;
  start: GridPos;
  target: GridPos;
  moves: Move[];
}

export type Question = InputQuestion | ChoiceQuestion | GridQuestion;

export interface Attempt {
  id: string;
  topic: TopicId;
  grade: Grade;
  prompt: string;
  given: string;
  correctAnswer: string;
  isCorrect: boolean;
  createdAt: number;
  durationMs?: number;
  synced?: boolean;
}

let counter = 0;
export function uid(): string {
  counter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${counter}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Rng = () => number;

export const rand = Math.random;

export function randInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}
export function pick<T>(rng: Rng, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export const TOPICS: TopicInfo[] = [
  { id: 'composition', title: 'Состав числа', desc: 'Разбираем число на части', color: '#7C5CFC', grade: 1, icon: 'puzzle' },
  { id: 'addition', title: 'Сумма', desc: 'Складываем числа в пределах 10 и 20', color: '#2F9E6E', grade: 1, icon: 'plus' },
  { id: 'subtraction', title: 'Разность', desc: 'Вычитаем числа в пределах 10 и 20', color: '#E4572E', grade: 1, icon: 'minus' },
  { id: 'missing', title: 'Пропущенное число', desc: 'Найди число, которое спряталось', color: '#0EA5E9', grade: 1, icon: 'question' },
  { id: 'twoStep', title: 'Примеры в два действия', desc: 'Считаем цепочкой: 5 + 3 − 2', color: '#DB2777', grade: 1, icon: 'layers' },
  { id: 'compare', title: 'Сравнение', desc: 'Поставь знак: больше, меньше или равно', color: '#9333EA', grade: 1, icon: 'compare' },
  { id: 'word', title: 'Простые задачи', desc: 'Задачи про яблоки и конфеты', color: '#2C7BE5', grade: 1, icon: 'book' },
  { id: 'compareWord', title: 'Задачи на сравнение', desc: 'На сколько больше или меньше?', color: '#0D9488', grade: 1, icon: 'scale' },
  { id: 'marathon', title: 'Марафон примеров', desc: '30 примеров подряд: сумма, разность, сравнение и не только', color: '#EA580C', grade: 1, icon: 'bolt' },
  { id: 'perimeter', title: 'Периметр', desc: 'Складываем стороны фигуры', color: '#E2A400', grade: 2, icon: 'ruler' },
  { id: 'area', title: 'Площадь', desc: 'Умножаем стороны', color: '#14B8A6', grade: 2, icon: 'square' },
  { id: 'review', title: 'Повторение 1 класса', desc: 'Примеры, сравнение, состав числа и задачи', color: '#8B5CF6', grade: 2, icon: 'refresh' },
  { id: 'grid', title: 'Клеточные шаги', desc: 'Следуй по клеткам: вверх, вниз, влево, вправо', color: '#D9468F', grade: 'both', icon: 'path' },
];

export const SESSION_SIZE: Record<TopicId, number> = {
  composition: 10,
  addition: 10,
  subtraction: 10,
  missing: 10,
  twoStep: 10,
  compare: 10,
  word: 10,
  compareWord: 10,
  marathon: 30,
  perimeter: 8,
  area: 8,
  review: 10,
  grid: 8,
};

export function gradesForTopic(topic: TopicId): Grade[] {
  const info = TOPICS.find((t) => t.id === topic);
  if (!info) return [1, 2];
  if (info.grade === 'both') return [1, 2];
  return [info.grade];
}

export function gradeTopics(grade: Grade): TopicId[] {
  return TOPICS.filter((t) => t.grade === 'both' || t.grade === grade).map((t) => t.id);
}

export function topicTitle(id: TopicId): string {
  return TOPICS.find((t) => t.id === id)?.title ?? id;
}

// --- Состав числа ------------------------------------------------------------

function genComposition(rng: Rng, grade: Grade): InputQuestion {
  const nMax = grade === 1 ? 10 : 20;
  let n = randInt(rng, 4, nMax);
  if (n === 4 && grade === 1) n = randInt(rng, 5, nMax);
  const a = randInt(rng, 1, n - 1);
  const b = n - a;
  const form = randInt(rng, 0, 3);
  let prompt: string;
  if (form === 0) prompt = `${a} + ☐ = ${n}`;
  else if (form === 1) prompt = `☐ + ${a} = ${n}`;
  else if (form === 2) prompt = `${n} = ${a} + ☐`;
  else prompt = `${n} = ☐ + ${b}`;
  const answer = form === 3 ? a : b;
  return {
    id: uid(),
    topic: 'composition',
    grade,
    kind: 'input',
    unit: '',
    prompt,
    answer,
    explanation: `${n} — это ${a} и ${b}.`,
  };
}

// --- Сумма -------------------------------------------------------------------

function genAddition(rng: Rng, grade: Grade): InputQuestion {
  let a = 0;
  let b = 0;
  if (grade === 1) {
    if (rng() < 0.55) {
      do {
        a = randInt(rng, 1, 9);
        b = randInt(rng, 1, 9);
      } while (a + b > 10);
    } else {
      do {
        a = randInt(rng, 2, 9);
        b = randInt(rng, 2, 9);
      } while (a + b <= 10);
    }
  } else {
    // повторение 1 класса — считаем в пределах 20
    do {
      a = randInt(rng, 2, 9);
      b = randInt(rng, 2, 9);
    } while (a + b <= 10);
  }
  const sum = a + b;
  const cross = a + b > 10;
  let explanation = `${a} + ${b} = ${sum}.`;
  if (cross && grade === 1) {
    const toTen = 10 - a;
    const rest = sum - 10;
    explanation = `${a} + ${b}: добавим до десятка ${toTen} (${a} + ${toTen} = 10), останется ${rest}. Значит 10 + ${rest} = ${sum}.`;
  }
  return {
    id: uid(),
    topic: 'addition',
    grade,
    kind: 'input',
    unit: '',
    prompt: `${a} + ${b} = ☐`,
    answer: sum,
    explanation,
  };
}

// --- Разность ----------------------------------------------------------------

function genSubtraction(rng: Rng, grade: Grade): InputQuestion {
  let n = 0;
  let a = 0;
  if (grade === 1) {
    if (rng() < 0.55) {
      n = randInt(rng, 2, 10);
      a = randInt(rng, 1, n - 1);
    } else {
      do {
        n = randInt(rng, 11, 18);
        a = randInt(rng, 2, 9);
      } while (n - a >= 10);
    }
  } else {
    do {
      n = randInt(rng, 11, 18);
      a = randInt(rng, 2, 9);
    } while (n - a >= 10);
  }
  const diff = n - a;
  let explanation = `${n} − ${a} = ${diff}.`;
  if (n > 10) {
    const toTen = n - 10;
    const rest = a - toTen;
    if (rest >= 0) {
      explanation = `Сначала уберём ${toTen} (останется 10), затем ещё ${rest}: 10 − ${rest} = ${diff}.`;
    }
  }
  return {
    id: uid(),
    topic: 'subtraction',
    grade,
    kind: 'input',
    unit: '',
    prompt: `${n} − ${a} = ☐`,
    answer: diff,
    explanation,
  };
}

// --- Простые задачи ----------------------------------------------------------

interface Item {
  one: string;
  few: string;
  many: string;
}

const ITEMS: Item[] = [
  { one: 'яблоко', few: 'яблока', many: 'яблок' },
  { one: 'конфета', few: 'конфеты', many: 'конфет' },
  { one: 'карандаш', few: 'карандаша', many: 'карандашей' },
  { one: 'цветок', few: 'цветка', many: 'цветов' },
  { one: 'шарик', few: 'шарика', many: 'шариков' },
  { one: 'гриб', few: 'гриба', many: 'грибов' },
  { one: 'пирожок', few: 'пирожка', many: 'пирожков' },
  { one: 'морковка', few: 'морковки', many: 'морковок' },
  { one: 'рыбка', few: 'рыбки', many: 'рыбок' },
  { one: 'книга', few: 'книги', many: 'книг' },
  { one: 'наклейка', few: 'наклейки', many: 'наклеек' },
  { one: 'булочка', few: 'булочки', many: 'булочек' },
  { one: 'пряник', few: 'пряника', many: 'пряников' },
  { one: 'печенье', few: 'печенья', many: 'печений' },
  { one: 'ручка', few: 'ручки', many: 'ручек' },
  { one: 'ластик', few: 'ластика', many: 'ластиков' },
];

const FOOD_ITEMS: Item[] = ITEMS.filter((i) =>
  ['яблоко', 'конфета', 'пирожок', 'морковка', 'булочка', 'пряник', 'печенье'].includes(i.one),
);
const BAKED_ITEMS: Item[] = ITEMS.filter((i) =>
  ['пирожок', 'булочка', 'пряник', 'печенье'].includes(i.one),
);
const STATIONERY_ITEMS: Item[] = ITEMS.filter((i) =>
  ['карандаш', 'наклейка', 'ручка', 'ластик'].includes(i.one),
);

function plural(n: number, item: Item): string {
  if (n % 10 === 1 && n % 100 !== 11) return item.one;
  if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return item.few;
  return item.many;
}

const BOYS = ['Миши', 'Пети', 'Вани', 'Димы', 'Коли', 'Саши'];
const GIRLS = ['Кати', 'Маши', 'Ани', 'Оли', 'Лены', 'Даши', 'Сони', 'Веры'];

function genWord(rng: Rng, grade: Grade): InputQuestion {
  const max = 20;
  const template = randInt(rng, 0, 5);
  let item: Item = pick(rng, ITEMS);
  if (template === 1) item = pick(rng, FOOD_ITEMS);
  if (template === 5) item = pick(rng, BAKED_ITEMS);
  if (template === 4) item = pick(rng, STATIONERY_ITEMS);
  let prompt = '';
  let answer = 0;
  let expr = '';
  let a = 0;
  let b = 0;

  const pickPair = () => {
    let x = 0;
    let y = 0;
    do {
      x = randInt(rng, 2, max - 2);
      y = randInt(rng, 1, max - x);
    } while (x + y > max);
    return [x, y];
  };

  if (template === 0 || template === 4) {
    [a, b] = pickPair();
    if (a === b) {
      a = a > 2 ? a - 1 : a + 1;
    }
    answer = a + b;
    expr = `${a} + ${b} = ${answer}`;
    const subject = template === 0 ? 'коробке' : 'пенале';
    const put = template === 0 ? 'Туда положили' : 'Туда положили';
    prompt = `В ${subject} лежало ${a} ${plural(a, item)}. ${put} ещё ${b} ${plural(b, item)}. Сколько ${plural(answer, item)} стало в ${subject}?`;
  } else if (template === 1 || template === 5) {
    b = randInt(rng, 1, max - 2);
    a = randInt(rng, b + 1, max);
    answer = a - b;
    expr = `${a} − ${b} = ${answer}`;
    if (template === 1) {
      prompt = `На столе лежало ${a} ${plural(a, item)}. ${b} ${plural(b, item)} съели. Сколько ${plural(answer, item)} осталось на столе?`;
    } else {
      prompt = `Бабушка испекла ${a} ${plural(a, item)}. ${b} ${plural(b, item)} съели за обедом. Сколько ${plural(answer, item)} осталось?`;
    }
  } else if (template === 2) {
    [a, b] = pickPair();
    if (a === b) {
      a = a > 2 ? a - 1 : a + 1;
    }
    const boy = pick(rng, BOYS);
    answer = a + b;
    expr = `${a} + ${b} = ${answer}`;
    prompt = `У ${boy} было ${a} ${plural(a, item)}. Мама дала ему ещё ${b} ${plural(b, item)}. Сколько ${plural(answer, item)} стало у ${boy}?`;
  } else {
    b = randInt(rng, 1, max - 2);
    a = randInt(rng, b + 1, max);
    const girl = pick(rng, GIRLS);
    answer = a - b;
    expr = `${a} − ${b} = ${answer}`;
    prompt = `У ${girl} было ${a} ${plural(a, item)}. Она отдала ${b} ${plural(b, item)} подруге. Сколько ${plural(answer, item)} осталось у ${girl}?`;
  }
  return {
    id: uid(),
    topic: 'word',
    grade,
    kind: 'input',
    unit: '',
    prompt,
    answer,
    explanation: `${expr}.`,
  };
}

// --- Пропущенное число -------------------------------------------------------

function genMissing(rng: Rng, grade: Grade): InputQuestion {
  const within10 = grade === 1 ? rng() < 0.55 : false;
  let a = 1;
  let b = 1;
  if (within10) {
    do {
      a = randInt(rng, 1, 9);
      b = randInt(rng, 1, 9);
    } while (a + b < 4 || a + b > 10);
  } else {
    do {
      a = randInt(rng, 2, 9);
      b = randInt(rng, 2, 9);
    } while (a + b <= 10 || a + b > 18);
  }
  const c = a + b;
  const form = randInt(rng, 0, 3);
  let prompt: string;
  let answer: number;
  if (form === 0) {
    prompt = `☐ + ${b} = ${c}`;
    answer = a;
  } else if (form === 1) {
    prompt = `${a} + ☐ = ${c}`;
    answer = b;
  } else if (form === 2) {
    prompt = `☐ − ${b} = ${a}`;
    answer = c;
  } else {
    prompt = `${c} − ☐ = ${a}`;
    answer = b;
  }
  return {
    id: uid(),
    topic: 'missing',
    grade,
    kind: 'input',
    unit: '',
    prompt,
    answer,
    explanation: `Проверяем: ${a} + ${b} = ${c}.`,
  };
}

// --- Примеры в два действия --------------------------------------------------

function genTwoStep(rng: Rng): InputQuestion {
  const form = randInt(rng, 0, 3);
  let prompt: string;
  let answer: number;
  let explanation: string;

  if (form === 0) {
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 2, 9);
    const sum = a + b;
    const c = randInt(rng, 1, Math.min(9, sum - 2));
    answer = sum - c;
    prompt = `${a} + ${b} − ${c} = ☐`;
    explanation = `Сначала ${a} + ${b} = ${sum}, потом ${sum} − ${c} = ${answer}.`;
  } else if (form === 1) {
    const a = randInt(rng, 5, 14);
    const b = randInt(rng, 2, a - 2);
    const diff = a - b;
    const c = randInt(rng, 1, Math.min(9, 20 - diff));
    answer = diff + c;
    prompt = `${a} − ${b} + ${c} = ☐`;
    explanation = `Сначала ${a} − ${b} = ${diff}, потом ${diff} + ${c} = ${answer}.`;
  } else if (form === 2) {
    const a = randInt(rng, 1, 5);
    const b = randInt(rng, 1, 5);
    const c = randInt(rng, 1, 5);
    answer = a + b + c;
    prompt = `${a} + ${b} + ${c} = ☐`;
    explanation = `Сначала ${a} + ${b} = ${a + b}, потом ${a + b} + ${c} = ${answer}.`;
  } else {
    const a = randInt(rng, 7, 18);
    const b = randInt(rng, 1, Math.min(8, a - 3));
    const c = randInt(rng, 1, Math.min(7, a - b - 1));
    answer = a - b - c;
    prompt = `${a} − ${b} − ${c} = ☐`;
    explanation = `Сначала ${a} − ${b} = ${a - b}, потом ${a - b} − ${c} = ${answer}.`;
  }
  return {
    id: uid(),
    topic: 'twoStep',
    grade: 1,
    kind: 'input',
    unit: '',
    prompt,
    answer,
    explanation,
  };
}

// --- Сравнение ---------------------------------------------------------------

export const COMPARE_OPTIONS = ['>', '<', '='] as const;

export function choiceWord(option: string): string {
  if (option === '>') return 'больше';
  if (option === '<') return 'меньше';
  if (option === '=') return 'равно';
  return option;
}

interface CompareSide {
  text: string;
  value: number;
  calc?: string;
}

function genCompare(rng: Rng, grade: Grade): ChoiceQuestion {
  type SideKind = 'number' | 'add' | 'sub';
  const numberSide = (): CompareSide => {
    const value = randInt(rng, 1, rng() < 0.6 ? 10 : 20);
    return { text: String(value), value };
  };
  const addSide = (): CompareSide => {
    const a = randInt(rng, 2, 9);
    const b = randInt(rng, 2, 9);
    return { text: `${a} + ${b}`, value: a + b, calc: `${a} + ${b} = ${a + b}` };
  };
  const subSide = (): CompareSide => {
    const a = randInt(rng, 4, 15);
    const b = randInt(rng, 2, a - 2);
    return { text: `${a} − ${b}`, value: a - b, calc: `${a} − ${b} = ${a - b}` };
  };
  const make = (kind: SideKind): CompareSide =>
    kind === 'number' ? numberSide() : kind === 'add' ? addSide() : subSide();

  const leftKind: SideKind = pick(rng, ['number', 'add', 'add', 'sub', 'sub'] as const);
  let rightKind: SideKind = pick(rng, ['number', 'add', 'add', 'sub', 'sub'] as const);
  if (leftKind === 'number' && rightKind === 'number' && rng() < 0.6) {
    rightKind = pick(rng, ['add', 'sub'] as const);
  }
  const left = make(leftKind);
  let right = make(rightKind);

  // Примерно в трети заданий подбираем правую часть так, чтобы получилось равенство
  if (rng() < 0.3 && left.value !== right.value) {
    if (rightKind === 'number') {
      right = { text: String(left.value), value: left.value };
    } else if (rightKind === 'add' && left.value >= 4 && left.value <= 18) {
      const v = left.value;
      const a = randInt(rng, Math.max(2, v - 9), Math.min(9, v - 2));
      right = { text: `${a} + ${v - a}`, value: v, calc: `${a} + ${v - a} = ${v}` };
    } else if (rightKind === 'sub' && left.value >= 2 && left.value <= 13) {
      const v = left.value;
      const b = randInt(rng, 2, Math.min(9, 18 - v));
      right = { text: `${v + b} − ${b}`, value: v, calc: `${v + b} − ${b} = ${v}` };
    }
  }

  const sign = left.value > right.value ? '>' : left.value < right.value ? '<' : '=';
  const answer = sign === '>' ? 0 : sign === '<' ? 1 : 2;
  const calcs: string[] = [];
  if (left.calc) calcs.push(left.calc);
  if (right.calc) calcs.push(right.calc);
  const explanation =
    calcs.length === 0
      ? `Сравниваем числа: ${left.value} ${sign} ${right.value}.`
      : `${calcs.join(', ')}. Сравниваем: ${left.value} ${sign} ${right.value}. Значит, ${left.text} ${sign} ${right.text}.`;
  return {
    id: uid(),
    topic: 'compare',
    grade,
    kind: 'choice',
    options: [...COMPARE_OPTIONS],
    prompt: `${left.text} … ${right.text}`,
    answer,
    explanation,
  };
}

// --- Задачи на сравнение -----------------------------------------------------

const STORY_ITEM: Item = { one: 'рассказ', few: 'рассказа', many: 'рассказов' };
const GATHER_KEYS = ['гриб', 'яблоко', 'цветок', 'морковка', 'рыбка', 'конфета', 'наклейка', 'шарик'];
const GATHER_ITEMS: Item[] = ITEMS.filter((i) => GATHER_KEYS.includes(i.one));

function genCompareWord(rng: Rng, grade: Grade): InputQuestion {
  const max = grade === 1 && rng() < 0.65 ? 10 : 20;
  const template = randInt(rng, 0, 4);
  const item = template === 4 ? pick(rng, GATHER_ITEMS) : pick(rng, ITEMS);
  const b = randInt(rng, 2, max - 2);
  const a = randInt(rng, b + 1, max);
  const answer = a - b;
  let prompt: string;
  if (template === 0) {
    prompt = `У Ани ${a} ${plural(a, item)}, а у Оли — ${b} ${plural(b, item)}. На сколько ${item.many} у Ани больше, чем у Оли?`;
  } else if (template === 1) {
    prompt = `У Миши ${a} ${plural(a, item)}, а у Пети — ${b} ${plural(b, item)}. На сколько ${item.many} у Пети меньше, чем у Миши?`;
  } else if (template === 2) {
    prompt = `В первом ряду ${a} ${plural(a, item)}, а во втором — ${b} ${plural(b, item)}. На сколько ${item.many} во втором ряду меньше, чем в первом?`;
  } else if (template === 3) {
    prompt = `Катя прочитала ${a} ${plural(a, STORY_ITEM)}, а Лена — ${b} ${plural(b, STORY_ITEM)}. На сколько рассказов Лена прочитала меньше, чем Катя?`;
  } else {
    prompt = `Маша собрала ${a} ${plural(a, item)}, а Даша — ${b} ${plural(b, item)}. На сколько ${item.many} Даша собрала меньше, чем Маша?`;
  }
  return {
    id: uid(),
    topic: 'compareWord',
    grade,
    kind: 'input',
    unit: '',
    prompt,
    answer,
    explanation: `Чтобы узнать, на сколько одно число больше или меньше другого, вычитаем: ${a} − ${b} = ${answer}.`,
  };
}

// --- Периметр и площадь ------------------------------------------------------

function genPerimeter(rng: Rng): InputQuestion {
  const shape = pick(rng, ['square', 'triangle', 'rect'] as const);
  if (shape === 'rect') {
    const a = randInt(rng, 2, 15);
    let b = randInt(rng, 2, 15);
    if (a === b) b = b === 15 ? b - 1 : b + 1;
    const p = (a + b) * 2;
    return {
      id: uid(),
      topic: 'perimeter',
      grade: 2,
      kind: 'input',
      unit: 'см',
      prompt: `Найди периметр прямоугольника со сторонами ${a} см и ${b} см.`,
      figure: { shape: 'rect', a, b },
      answer: p,
      explanation: `Периметр — это сумма всех сторон: (${a} + ${b}) × 2 = ${p} (см).`,
    };
  }
  if (shape === 'square') {
    const a = randInt(rng, 3, 12);
    const p = a * 4;
    return {
      id: uid(),
      topic: 'perimeter',
      grade: 2,
      kind: 'input',
      unit: 'см',
      prompt: `Найди периметр квадрата со стороной ${a} см.`,
      figure: { shape: 'square', a },
      answer: p,
      explanation: `У квадрата 4 равные стороны: ${a} × 4 = ${p} (см).`,
    };
  }
  const a = randInt(rng, 3, 12);
  const p = a * 3;
  return {
    id: uid(),
    topic: 'perimeter',
    grade: 2,
    kind: 'input',
    unit: 'см',
    prompt: `Найди периметр треугольника, у которого все стороны равны ${a} см.`,
    figure: { shape: 'triangle', a },
    answer: p,
    explanation: `Все стороны равны, их три: ${a} × 3 = ${p} (см).`,
  };
}

function genArea(rng: Rng): InputQuestion {
  const shape = pick(rng, ['square', 'rect'] as const);
  if (shape === 'rect') {
    const a = randInt(rng, 2, 9);
    let b = randInt(rng, 2, 9);
    if (a === b) b = b === 9 ? b - 1 : b + 1;
    const s = a * b;
    return {
      id: uid(),
      topic: 'area',
      grade: 2,
      kind: 'input',
      unit: 'см²',
      prompt: `Найди площадь прямоугольника со сторонами ${a} см и ${b} см.`,
      figure: { shape: 'rect', a, b },
      answer: s,
      explanation: `Площадь — это произведение сторон: ${a} × ${b} = ${s} (см²).`,
    };
  }
  const a = randInt(rng, 2, 9);
  const s = a * a;
  return {
    id: uid(),
    topic: 'area',
    grade: 2,
    kind: 'input',
    unit: 'см²',
    prompt: `Найди площадь квадрата со стороной ${a} см.`,
    figure: { shape: 'square', a },
    answer: s,
    explanation: `Площадь квадрата: ${a} × ${a} = ${s} (см²).`,
  };
}

// --- Клеточные шаги ----------------------------------------------------------

const DIR_META: Record<MoveDir, { dx: number; dy: number; word: string; ru: string }> = {
  up: { dx: 0, dy: -1, word: 'вверх', ru: 'вверх' },
  down: { dx: 0, dy: 1, word: 'вниз', ru: 'вниз' },
  left: { dx: -1, dy: 0, word: 'влево', ru: 'влево' },
  right: { dx: 1, dy: 0, word: 'вправо', ru: 'вправо' },
};

const OPPOSITE: Record<MoveDir, MoveDir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

function stepWord(n: number): string {
  if (n === 1) return 'клетку';
  if (n >= 2 && n <= 4) return 'клетки';
  return 'клеток';
}

function genGrid(rng: Rng, grade: Grade): GridQuestion {
  const cols = grade === 1 ? 6 : 7;
  const rows = grade === 1 ? 6 : 7;
  const steps = grade === 1 ? 3 : 4;
  const maxLen = grade === 1 ? 2 : 3;

  const start: GridPos = {
    x: randInt(rng, 1, cols - 2),
    y: randInt(rng, 1, rows - 2),
  };
  const moves: Move[] = [];
  let cx = start.x;
  let cy = start.y;
  let last: MoveDir | null = null;
  const dirOrder = ['up', 'down', 'left', 'right'] as const;

  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;

  for (let i = 0; i < steps; i += 1) {
    const shuffled = [...dirOrder];
    for (let k = shuffled.length - 1; k > 0; k -= 1) {
      const j = Math.floor(rng() * (k + 1));
      [shuffled[k], shuffled[j]] = [shuffled[j], shuffled[k]];
    }
    let placed = false;
    for (const dir of shuffled) {
      if (last && dir === OPPOSITE[last]) continue;
      const meta = DIR_META[dir];
      const maxHere = Math.min(maxLen, Math.floor(Math.min(
        dir === 'left' ? cx : dir === 'right' ? cols - 1 - cx : Number.MAX_SAFE_INTEGER,
        dir === 'up' ? cy : dir === 'down' ? rows - 1 - cy : Number.MAX_SAFE_INTEGER,
      )));
      if (maxHere < 1) continue;
      const len = randInt(rng, 1, maxHere);
      const nx = cx + meta.dx * len;
      const ny = cy + meta.dy * len;
      if (!inside(nx, ny)) continue;
      const isLast = i === steps - 1;
      if (isLast && nx === start.x && ny === start.y) continue;
      moves.push({ dir, steps: len });
      cx = nx;
      cy = ny;
      last = dir;
      placed = true;
      break;
    }
    if (!placed) {
      // fallback: шаг в 1 клетку в разрешённую сторону
      const cand = dirOrder.find((d) => {
        if (last && d === OPPOSITE[last]) return false;
        const meta = DIR_META[d];
        return inside(cx + meta.dx, cy + meta.dy);
      });
      if (cand) {
        moves.push({ dir: cand, steps: 1 });
        cx += DIR_META[cand].dx;
        cy += DIR_META[cand].dy;
        last = cand;
      } else {
        break;
      }
    }
  }

  const parts = moves.map((m) => `${m.steps} ${stepWord(m.steps)} ${DIR_META[m.dir].ru}`);
  const prompt = `От точки старта выполни шаги: ${parts.join(', ')}. Отметь клетку, в которой ты окажешься.`;
  return {
    id: uid(),
    topic: 'grid',
    grade,
    kind: 'grid',
    cols,
    rows,
    prompt,
    moves,
    start,
    target: { x: cx, y: cy },
    answer: cy * cols + cx,
    explanation: `Старт — ряд ${start.y + 1}, столбец ${start.x + 1}. После всех шагов — ряд ${cy + 1}, столбец ${cx + 1}.`,
  };
}

// --- Сборка ------------------------------------------------------------------

export function generateQuestion(topic: TopicId, grade: Grade, rng: Rng = rand): Question {
  switch (topic) {
    case 'composition':
      return genComposition(rng, grade);
    case 'addition':
      return genAddition(rng, grade);
    case 'subtraction':
      return genSubtraction(rng, grade);
    case 'missing':
      return genMissing(rng, grade);
    case 'twoStep':
      return genTwoStep(rng);
    case 'compare':
      return genCompare(rng, grade);
    case 'word':
      return genWord(rng, grade);
    case 'compareWord':
      return genCompareWord(rng, grade);
    case 'marathon': {
      const inner = pick(rng, ['addition', 'subtraction', 'missing', 'twoStep', 'composition', 'compare'] as const);
      const q = generateQuestion(inner, 1, rng);
      return { ...q, id: uid(), topic: 'marathon', grade: 1 };
    }
    case 'perimeter':
      return genPerimeter(rng);
    case 'area':
      return genArea(rng);
    case 'grid':
      return genGrid(rng, grade);
    case 'review': {
      const inner = pick(rng, [
        'composition',
        'addition',
        'subtraction',
        'missing',
        'twoStep',
        'compare',
        'word',
        'compareWord',
      ] as const);
      const q = generateQuestion(inner, 2, rng);
      return { ...q, id: uid(), topic: 'review', grade: 2 };
    }
  }
}

export function generateQuiz(
  topic: TopicId,
  grade: Grade,
  count: number,
  rng: Rng = rand,
): Question[] {
  const list: Question[] = [];
  const seen = new Set<string>();
  let guard = 0;
  const limit = count * 40;
  while (list.length < count && guard < limit) {
    guard += 1;
    const q = generateQuestion(topic, grade, rng);
    const key = q.kind === 'grid' ? `${q.prompt}|${q.target.x},${q.target.y}` : `${q.prompt}|${q.answer}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(q);
  }
  while (list.length < count) list.push(generateQuestion(topic, grade, rng));
  return list;
}

export function sessionSize(topic: TopicId): number {
  return SESSION_SIZE[topic];
}

export function correctText(q: Question): string {
  if (q.kind === 'grid') return cellLabel(q, q.target.x, q.target.y);
  if (q.kind === 'choice') {
    const option = q.options[q.answer];
    return `${option} (${choiceWord(option)})`;
  }
  return q.unit ? `${q.answer} ${q.unit}` : String(q.answer);
}

export function cellLabel(_q: Question, x: number, y: number): string {
  return `ряд ${y + 1}, столбец ${x + 1}`;
}

export function moveText(m: Move): string {
  return `${m.steps} ${stepWord(m.steps)} ${DIR_META[m.dir].ru}`;
}