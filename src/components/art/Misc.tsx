import { useId } from 'react';

export type SmileyMood = 'blij' | 'lach' | 'hmm' | 'wacht';

/** Smiley: vlak en strak, met een paar uitdrukkingen voor de smiley-oefeningen. */
export function Smiley({ size = 48, color = 'var(--munt)', mood = 'blij' }: { size?: number; color?: string; mood?: SmileyMood }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden className={`smiley smiley-${mood}`}>
      <circle cx="24" cy="24" r="22" fill={color} />
      <circle cx="24" cy="24" r="22" fill="url(#smiley-shine)" opacity="0.5" />
      <defs>
        <radialGradient id="smiley-shine" cx="0.35" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {mood === 'lach' ? (
        <>
          <path d="M13.5 20 Q17 16 20.5 20" stroke="#1F2433" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M27.5 20 Q31 16 34.5 20" stroke="#1F2433" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M13 26 H35 Q34 37 24 37 Q14 37 13 26 Z" fill="#1F2433" />
          <path d="M18 33 Q24 30 30 33 Q27 36.5 24 36.5 Q21 36.5 18 33 Z" fill="#E86A8E" />
        </>
      ) : mood === 'hmm' ? (
        <>
          <circle cx="17" cy="21" r="2.6" fill="#1F2433" />
          <circle cx="31" cy="21" r="2.6" fill="#1F2433" />
          <path d="M27 14.5 L35 13" stroke="#1F2433" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 32 Q20 29 24 32 T32 31" stroke="#1F2433" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </>
      ) : mood === 'wacht' ? (
        <>
          <circle cx="17" cy="21" r="2.6" fill="#1F2433" />
          <circle cx="31" cy="21" r="2.6" fill="#1F2433" />
          <path d="M18 31 Q24 33.5 30 31" stroke="#1F2433" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="17" cy="20" r="2.4" fill="#fff" />
          <circle cx="31" cy="20" r="2.4" fill="#fff" />
          <path d="M15 28 Q24 36 33 28" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/** Honingpot die volloopt: de rustige timer. */
export function Honeypot({ level, size = 56 }: { level: number; size?: number }) {
  const id = useId().replace(/:/g, '');
  const fill = Math.max(0, Math.min(1, level));
  const top = 26 + (1 - fill) * 32;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      <defs>
        <clipPath id={`jar-${id}`}>
          <path d="M15 22 Q9 30 10 42 Q11 58 32 58 Q53 58 54 42 Q55 30 49 22 Z" />
        </clipPath>
      </defs>
      <path d="M15 22 Q9 30 10 42 Q11 58 32 58 Q53 58 54 42 Q55 30 49 22 Z" fill="#FBF3E2" stroke="#1F2433" strokeOpacity="0.2" strokeWidth="2" />
      <g clipPath={`url(#jar-${id})`}>
        <rect x="0" y={top} width="64" height="64" fill="#F2B233" style={{ transition: 'y 0.8s ease' }} />
        <path d={`M0 ${top} Q16 ${top - 2.5} 32 ${top} T64 ${top}`} fill="#F7CB66" />
      </g>
      <rect x="13" y="13" width="38" height="10" rx="4" fill="#1F2433" />
    </svg>
  );
}

/** Zeshoekige badge per beheerste bouwsteen, met de code van de bouwsteen. */
export function HexSticker({ size = 96, color, label, code, earned }: { size?: number; color: string; label: string; code?: string; earned: boolean }) {
  const hex = (r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
    }).join(' ');
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-label={label} role="img">
      <polygon points={hex(46)} fill={earned ? color : '#ECEAE4'} />
      <polygon points={hex(38)} fill="none" stroke={earned ? '#fff' : '#D6D2C8'} strokeOpacity={earned ? 0.6 : 1} strokeWidth="2" />
      {earned ? (
        <>
          <text x="50" y="56" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff" fontFamily="inherit">{code ?? '★'}</text>
          <path d="M40 66 L47 72 L60 61" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
        </>
      ) : (
        <text x="50" y="57" textAnchor="middle" fontSize="20" fontWeight="700" fill="#A9A497" fontFamily="inherit">{code ?? '?'}</text>
      )}
    </svg>
  );
}

/** Honingraatcel als doel in Bijenvlucht. */
export function HexCell({ size = 112, color, done }: { size?: number; color?: string; done?: boolean }) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${50 + Math.cos(a) * 46},${50 + Math.sin(a) * 46}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
      <polygon points={pts} fill={done ? '#E3F4EC' : '#FFFFFF'} stroke={done ? 'var(--munt)' : color ?? 'var(--honing)'} strokeWidth="4" strokeLinejoin="round" />
      {done && <path d="M38 74 L46 81 L62 69" stroke="var(--munt)" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
