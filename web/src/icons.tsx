import type { CSSProperties, ReactNode } from 'react';

const PATHS: Record<string, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  question: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.3 9.2a2.8 2.8 0 1 1 4.2 2.4c-.9.6-1.5 1.1-1.5 2.2M12 17.3h.01" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  compare: (
    <>
      <path d="M4 8h12M12 4l4 4-4 4" />
      <path d="M20 16H8M12 12l-4 4 4 4" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M7 20h10M5 8h14" />
      <path d="m5 8-3 6a3.2 3.2 0 0 0 6 0zM19 8l-3 6a3.2 3.2 0 0 0 6 0z" />
    </>
  ),
  bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z" />
      <path d="M8 7h8M8 11h5" />
    </>
  ),
  ruler: (
    <>
      <path d="M3 17 17 3l4 4L7 21z" />
      <path d="m7 13 2 2M10 10l2 2M13 7l2 2" />
    </>
  ),
  square: <rect x="4" y="4" width="16" height="16" rx="2.5" />,
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4" />
    </>
  ),
  puzzle: (
    <>
      <path d="M9 4h6v2.5a2 2 0 1 0 4 0V4h1v6h-2.5a2 2 0 1 0 0 4H20v6h-6v-2.5a2 2 0 1 0-4 0V20H4v-6h2.5a2 2 0 1 0 0-4H4V4h5z" />
    </>
  ),
  path: (
    <>
      <circle cx="5" cy="19" r="2.2" />
      <circle cx="19" cy="5" r="2.2" />
      <path d="M7.2 19h3.8a3 3 0 0 0 3-3v-2M11 15V9a3 3 0 0 1 3-3h2.8" strokeDasharray="2 3" />
    </>
  ),
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor" stroke="none" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  home: (
    <>
      <path d="M4 11 12 4l8 7" />
      <path d="M6 10v9h12v-9" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V11M10 20V5M16 20v-6M21 20H3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="M15 8l4 4-4 4M19 12H9" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  arrowRight: <path d="M4 12h16M14 6l6 6-6 6" />,
  arrowLeft: <path d="M20 12H4M10 6l-6 6 6 6" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  cloud: <path d="M7 18h10a4 4 0 0 0 .8-7.9A6 6 0 0 0 6.2 9 4.5 4.5 0 0 0 7 18z" />,
  cloudOff: (
    <>
      <path d="M7 18h9M5.5 13.5A4.5 4.5 0 0 1 6.2 9a6 6 0 0 1 9.3-1.5M19.5 12.5A4 4 0 0 1 18 18" />
      <path d="M4 4l16 16" />
    </>
  ),
  sync: (
    <>
      <path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4" />
    </>
  ),
  backspace: (
    <>
      <path d="M21 5H9L3 12l6 7h12z" />
      <path d="m12 9 5 6M17 9l-5 6" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 8-8M16 7l3 3M13 10l2 2" />
    </>
  ),
  spark: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
};

export type IconId = keyof typeof PATHS | string;

export function Icon({
  name,
  size = 24,
  className,
  strokeWidth = 2.2,
}: {
  name: IconId;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name] ?? null}
    </svg>
  );
}

export function Logo({ size = 44, className }: { size?: number; className?: string }) {
  const style: CSSProperties = { width: size, height: size, display: 'block', flex: 'none' };
  return (
    <svg style={style} className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mm-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8467FF" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#mm-logo-grad)" />
      <text
        x="27"
        y="45"
        textAnchor="middle"
        fontFamily="'Segoe UI', Arial, sans-serif"
        fontWeight="800"
        fontSize="36"
        fill="#ffffff"
      >
        7
      </text>
      <circle cx="49" cy="17" r="10" fill="#FFC53D" />
      <path d="M49 12v10M44 17h10" stroke="#4A3400" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function SyncBadge({
  state,
  onlineLabel = true,
}: {
  state: 'idle' | 'syncing' | 'synced' | 'offline';
  onlineLabel?: boolean;
}) {
  const map = {
    idle: { icon: 'cloud', text: 'Облако', cls: 'sync-idle' },
    syncing: { icon: 'sync', text: 'Синхронизация…', cls: 'sync-busy' },
    synced: { icon: 'cloud', text: 'Сохранено', cls: 'sync-ok' },
    offline: { icon: 'cloudOff', text: 'Нет связи', cls: 'sync-off' },
  } as const;
  const item = map[state];
  return (
    <span className={`sync-badge ${item.cls}`} title={item.text}>
      <Icon name={item.icon} size={15} />
      {onlineLabel && <span>{item.text}</span>}
    </span>
  );
}
