import type { Theme } from '../../themes/types';

interface Props {
  size?: number;
  kind: Theme['flower']['kind'];
  petal: string;
  center: string;
  happy?: boolean;
  className?: string;
}

/** Doelbloem (of kerstbal/tulp, afhankelijk van het thema). Het getal staat er los bovenop. */
export function Flower({ size = 120, kind, petal, center, happy, className }: Props) {
  const ink = '#2D2346';
  const face = (cy: number) =>
    happy ? (
      <g>
        <path d={`M42 ${cy - 2} Q46 ${cy - 7} 50 ${cy - 2}`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d={`M58 ${cy - 2} Q62 ${cy - 7} 66 ${cy - 2}`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d={`M46 ${cy + 4} Q54 ${cy + 12} 62 ${cy + 4}`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </g>
    ) : null;

  if (kind === 'kerstbal') {
    return (
      <svg viewBox="0 0 108 120" width={size} height={(size * 120) / 108} className={className} aria-hidden>
        <path d="M54 0 L54 18" stroke="#B9A6D9" strokeWidth="2" />
        <rect x="44" y="14" width="20" height="10" rx="3" fill="#D9C27A" />
        <circle cx="54" cy="68" r="44" fill={petal} />
        <path d="M14 60 Q54 76 94 60" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" fill="none" />
        <path d="M18 82 Q54 96 90 82" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" fill="none" strokeDasharray="2 8" strokeLinecap="round" />
        <ellipse cx="36" cy="46" rx="10" ry="6" fill="#fff" opacity="0.45" transform="rotate(-30 36 46)" />
        {face(96)}
      </svg>
    );
  }
  if (kind === 'tulp') {
    return (
      <svg viewBox="0 0 108 120" width={size} height={(size * 120) / 108} className={className} aria-hidden>
        <path d="M54 80 L54 120" stroke="#5CAA4B" strokeWidth="6" />
        <path d="M54 108 Q34 96 30 84 Q46 88 54 104" fill="#7CCB6B" />
        <path d="M14 30 Q14 90 54 90 Q94 90 94 30 Q80 44 70 22 Q62 40 54 18 Q46 40 38 22 Q28 44 14 30 Z" fill={petal} />
        <path d="M30 46 Q32 74 50 82" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" fill="none" strokeLinecap="round" />
        {face(76)}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 108 120" width={size} height={(size * 120) / 108} className={className} aria-hidden>
      <path d="M54 80 L54 120" stroke="#5CAA4B" strokeWidth="6" />
      <path d="M54 106 Q74 92 82 98 Q70 110 54 110" fill="#7CCB6B" />
      {[0, 51.4, 102.8, 154.2, 205.6, 257, 308.4].map((r) => (
        <ellipse key={r} cx="54" cy="20" rx="16" ry="22" fill={petal} transform={`rotate(${r} 54 54)`} />
      ))}
      <circle cx="54" cy="54" r="30" fill={center} />
      <circle cx="54" cy="54" r="30" fill="#fff" opacity="0.15" />
      {face(74)}
    </svg>
  );
}
