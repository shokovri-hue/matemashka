import { Fragment } from 'react';
import type { Figure, GridPos, GridQuestion } from './math';
import { Icon } from './icons';

export function FigureView({ figure, mode }: { figure: Figure; mode: 'perimeter' | 'area' }) {
  const centerLabel = mode === 'area' ? 'S = ?' : 'P = ?';
  const labelColor = '#4B4470';

  if (figure.shape === 'triangle') {
    const a = figure.a;
    return (
      <svg className="figure" viewBox="0 0 300 178" role="img" aria-label={`Треугольник со стороной ${a} см`}>
        <polygon points="150,30 62,142 238,142" fill="#EEF0FF" stroke="#5B5BD6" strokeWidth="3.5" strokeLinejoin="round" />
        <text x="150" y="100" textAnchor="middle" fontSize="19" fontWeight="800" fill="#5B5BD6">
          {centerLabel}
        </text>
        <text x="150" y="166" textAnchor="middle" fontSize="15" fontWeight="700" fill={labelColor}>
          {a} см
        </text>
        <text x="80" y="84" textAnchor="end" fontSize="15" fontWeight="700" fill={labelColor}>
          {a} см
        </text>
        <text x="220" y="84" textAnchor="start" fontSize="15" fontWeight="700" fill={labelColor}>
          {a} см
        </text>
      </svg>
    );
  }

  const isSquare = figure.shape === 'square';
  const b = isSquare ? figure.a : figure.b ?? figure.a;
  const width = isSquare ? 104 : 152;
  const height = isSquare ? 104 : 86;
  const x = isSquare ? 92 : 74;
  const y = isSquare ? 34 : 42;

  return (
    <svg
      className="figure"
      viewBox="0 0 300 178"
      role="img"
      aria-label={`${isSquare ? 'Квадрат' : 'Прямоугольник'} со сторонами ${figure.a} см${isSquare ? '' : ` и ${b} см`}`}
    >
      <rect x={x} y={y} width={width} height={height} rx="4" fill="#EEF0FF" stroke="#5B5BD6" strokeWidth="3.5" />
      <text x={x + width / 2} y={y + height / 2 + 7} textAnchor="middle" fontSize="20" fontWeight="800" fill="#5B5BD6">
        {centerLabel}
      </text>
      <text x={x + width / 2} y={y - 9} textAnchor="middle" fontSize="15" fontWeight="700" fill={labelColor}>
        {figure.a} см
      </text>
      <text x={x + width + 9} y={y + height / 2 + 5} textAnchor="start" fontSize="15" fontWeight="700" fill={labelColor}>
        {b} см
      </text>
    </svg>
  );
}

interface GridBoardProps {
  q: GridQuestion;
  chosen: GridPos | null;
  revealed: boolean;
  onPick: (x: number, y: number) => void;
}

export function GridBoard({ q, chosen, revealed, onPick }: GridBoardProps) {
  return (
    <div
      className="grid-board"
      style={{ ['--cols' as string]: q.cols }}
      role="grid"
      aria-label={`Поле ${q.cols} на ${q.rows} клеток. Звёздочка — старт`}
    >
      <div className="grid-corner" aria-hidden="true" />
      {Array.from({ length: q.cols }, (_, x) => (
        <div key={`col-${x}`} className="grid-coord" aria-hidden="true">
          {x + 1}
        </div>
      ))}
      {Array.from({ length: q.rows }, (_, y) => (
        <Fragment key={`row-${y}`}>
          <div className="grid-coord" aria-hidden="true">
            {y + 1}
          </div>
          {Array.from({ length: q.cols }, (_, x) => {
            const isStart = x === q.start.x && y === q.start.y;
            const isTarget = x === q.target.x && y === q.target.y;
            const isChosen = !!chosen && chosen.x === x && chosen.y === y;
            const classes = ['grid-cell'];
            if (isStart) classes.push('is-start');
            if (revealed && isTarget) classes.push('is-correct');
            if (revealed && isChosen && !isTarget) classes.push('is-wrong');
            const label = `Ряд ${y + 1}, столбец ${x + 1}${isStart ? ', старт' : ''}`;
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                role="gridcell"
                className={classes.join(' ')}
                aria-label={label}
                disabled={revealed || isStart}
                onClick={() => {
                  if (!revealed && !isStart) onPick(x, y);
                }}
              >
                {isStart ? (
                  <Icon name="star" size={20} />
                ) : revealed && isTarget ? (
                  <Icon name="check" size={22} />
                ) : revealed && isChosen ? (
                  <Icon name="x" size={22} />
                ) : null}
              </button>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}
