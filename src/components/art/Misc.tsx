import { useId } from 'react';

/** Smiley: de huisstijl-feedback. */
export function Smiley({ size = 48, mood = 'blij', color = '#FFD54D' }: { size?: number; mood?: 'blij' | 'hmm' | 'wow'; color?: string }) {
  const ink = '#2D2346';
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden>
      <circle cx="24" cy="24" r="22" fill={color} />
      <circle cx="24" cy="24" r="22" fill="none" stroke="#000" strokeOpacity="0.08" strokeWidth="2" />
      <ellipse cx="17" cy="19" rx="2.6" ry="3.4" fill={ink} />
      <ellipse cx="31" cy="19" rx="2.6" ry="3.4" fill={ink} />
      {mood === 'blij' && <path d="M14 28 Q24 38 34 28" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />}
      {mood === 'wow' && <path d="M14 27 Q24 40 34 27 Z" fill={ink} />}
      {mood === 'hmm' && <path d="M16 31 Q24 28 32 31" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />}
      <ellipse cx="12" cy="27" rx="3" ry="2" fill="#FF8FB3" opacity="0.6" />
      <ellipse cx="36" cy="27" rx="3" ry="2" fill="#FF8FB3" opacity="0.6" />
    </svg>
  );
}

/** Honingpot die volloopt: de vriendelijke timer. */
export function Honeypot({ level, size = 56, sleeping }: { level: number; size?: number; sleeping?: boolean }) {
  const id = useId().replace(/:/g, '');
  const fill = Math.max(0, Math.min(1, level));
  const top = 28 + (1 - fill) * 30; // pot binnenkant van y=28 tot 58
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      <defs>
        <clipPath id={`jar-${id}`}>
          <path d="M14 22 Q8 30 9 42 Q10 60 32 60 Q54 60 55 42 Q56 30 50 22 Z" />
        </clipPath>
      </defs>
      <path d="M14 22 Q8 30 9 42 Q10 60 32 60 Q54 60 55 42 Q56 30 50 22 Z" fill="#FFF3D6" stroke="#E2A72E" strokeWidth="2.5" />
      <g clipPath={`url(#jar-${id})`}>
        <rect x="0" y={top} width="64" height="64" fill="#F5B731" style={{ transition: 'y 0.8s ease' }} />
        <path d={`M0 ${top} Q16 ${top - 3} 32 ${top} T64 ${top}`} fill="#FFD36B" />
      </g>
      <rect x="12" y="12" width="40" height="11" rx="5" fill="#C9822B" />
      <path d="M18 23 Q20 30 22 23" fill="#F5B731" />
      {sleeping ? (
        <g stroke="#2D2346" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M22 42 Q25 44 28 42" />
          <path d="M36 42 Q39 44 42 42" />
        </g>
      ) : (
        <g>
          <circle cx="25" cy="42" r="2.2" fill="#2D2346" />
          <circle cx="39" cy="42" r="2.2" fill="#2D2346" />
          <path d="M27 49 Q32 53 37 49" stroke="#2D2346" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** Zeshoekige sticker per beheerste bouwsteen. */
export function HexSticker({ size = 96, color, label, earned }: { size?: number; color: string; label: string; earned: boolean }) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${50 + Math.cos(a) * 46},${50 + Math.sin(a) * 46}`;
  }).join(' ');
  const inner = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${50 + Math.cos(a) * 38},${50 + Math.sin(a) * 38}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-label={label} role="img">
      <polygon points={pts} fill={earned ? '#fff' : '#ECE7F5'} />
      <polygon points={inner} fill={earned ? color : '#DDD6EA'} />
      {earned ? (
        <g transform="translate(50 46)">
          <circle cx="-8" cy="-4" r="3.2" fill="#2D2346" />
          <circle cx="8" cy="-4" r="3.2" fill="#2D2346" />
          <path d="M-9 5 Q0 14 9 5" stroke="#2D2346" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <text x="50" y="58" textAnchor="middle" fontSize="26" fontWeight="800" fill="#B4AACB">?</text>
      )}
    </svg>
  );
}
