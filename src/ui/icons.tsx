/** Care-label symbols drawn simply, as on the label: washtub, triangle, dryer square. */

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinejoin: 'round' as const };

function Cross() {
  return <path d="M5 4 L35 32 M35 4 L5 32" {...stroke} />;
}

export function TubIcon(props: { text?: string; hand?: boolean; crossed?: boolean; bars?: number }) {
  const bars = props.bars ?? 0;
  return (
    <svg className="icon" viewBox="0 0 40 36" aria-hidden="true">
      <path d="M3 6 L8 25 H32 L37 6" {...stroke} />
      <path d="M3 8 c3 -3 5.5 -3 8.5 0 s5.5 3 8.5 0 s5.5 -3 8.5 0 s5.5 3 8.5 0" {...stroke} strokeWidth={1.8} />
      {props.text && (
        <text x="20" y="21.5" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="currentColor">
          {props.text}
        </text>
      )}
      {props.hand && (
        <path d="M15 22 v-6 a1.4 1.4 0 0 1 2.8 0 v-2 a1.4 1.4 0 0 1 2.8 0 v1 a1.4 1.4 0 0 1 2.8 0 v6 q0 2 -3 2 h-2.6 q-2 0 -2.8 -1" {...stroke} strokeWidth={1.6} />
      )}
      {bars >= 1 && <path d="M8 29.5 H32" {...stroke} strokeWidth={1.8} />}
      {bars >= 2 && <path d="M8 33.5 H32" {...stroke} strokeWidth={1.8} />}
      {props.crossed && <Cross />}
    </svg>
  );
}

export function BleachIcon(props: { crossed?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 40 36" aria-hidden="true">
      <path d="M20 4 L36 31 H4 Z" {...stroke} />
      {props.crossed && <Cross />}
    </svg>
  );
}

export function DryerIcon(props: { crossed?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 40 36" aria-hidden="true">
      <rect x="5" y="4" width="30" height="28" rx="2" {...stroke} />
      <circle cx="20" cy="18" r="9" {...stroke} />
      {props.crossed && <Cross />}
    </svg>
  );
}
