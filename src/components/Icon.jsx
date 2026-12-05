const paths = {
  book: 'M4 5h6a3 3 0 0 1 3 3v13a4 4 0 0 0-4-3H4z M20 5h-4a3 3 0 0 0-3 3v13a4 4 0 0 1 4-3h3z',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  repeat: 'M20 7H7a4 4 0 0 0-4 4 M17 4l3 3-3 3 M4 17h13a4 4 0 0 0 4-4 M7 14l-3 3 3 3',
  search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  star: 'm12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.6l6.3-.9z',
  arrow: 'M4 12h16 M14 6l6 6-6 6',
  check: 'm5 12 4 4L19 6',
  x: 'm6 6 12 12 M6 18 18 6',
  download: 'M12 3v12 m-5-5 5 5 5-5 M4 17v4h16v-4',
  upload: 'M12 16V4 m-5 5 5-5 5 5 M4 17v4h16v-4',
  settings: 'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  briefcase: 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3',
  monitor: 'M3 3h18v13H3z M12 16v5 M8 21h8',
  network: 'M9 2h6v6H9z M2 16h6v6H2z M16 16h6v6h-6z M12 8v4 M5 16v-4h14v4',
  database: 'M20 5c0 2-4 3-8 3S4 7 4 5s4-3 8-3 8 1 8 3z M4 5v14c0 2 4 3 8 3s8-1 8-3V5 M4 12c0 2 4 3 8 3s8-1 8-3',
  sliders: 'M5 3v18 M12 3v18 M19 3v18 M2 8h6 M9 16h6 M16 6h6',
  messages: 'M3 3h15v12H8l-5 4z M18 8h3v13l-5-3h-4v-3',
  code: 'm8 5-6 7 6 7 m8-14 6 7-6 7 M14 3l-4 18',
  tool: 'M14 3a6 6 0 0 0-7 8l-5 6 5 5 6-6a6 6 0 0 0 8-7l-5 3-4-4 3-5z',
  wifi: 'M2 8a16 16 0 0 1 20 0 M5 12a11 11 0 0 1 14 0 M8 16a6 6 0 0 1 8 0 M12 20h.01',
  chart: 'M4 20h17 M7 16v-5 M12 16V4 M17 16V8',
  sun: 'M12 3v2 M12 19v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M3 12h2 M19 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4 M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
};

export default function Icon({ name, size = 20, ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? '2.8' : '1.85'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name] || paths.book} />
    </svg>
  );
}

export function WordSource({ word, card = false }) {
  return (
    <span className={card ? 'card-label' : 'word-lesson'}>
      UNIT {word.unitId} · LESSON {word.lessonId} · {word.sourcePage ? `TRANG ${word.sourcePage}` : 'BỔ TRỢ'}
    </span>
  );
}
