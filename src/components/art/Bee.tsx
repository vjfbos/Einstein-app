import { useId } from 'react';
import type { Theme } from '../../themes/types';
import type { BeeLook } from '../../engine/rewards';

export type Mood = 'blij' | 'nieuwsgierig' | 'denkend' | 'trots' | 'slapend';

interface Props {
  size?: number;
  mood?: Mood;
  look?: BeeLook;
  outfit?: Theme['beeOutfit'];
  flap?: boolean;
  className?: string;
  title?: string;
}

const DEFAULT_LOOK: BeeLook = { body: '#F5B731', stripe: '#2D2346', wing: '#DFF3FF' };

/** Het bijtje: één rond lijfje met een gezichtje. Eigen ontwerp. */
export function Bee({ size = 96, mood = 'blij', look = DEFAULT_LOOK, outfit, flap = true, className, title }: Props) {
  const id = useId().replace(/:/g, '');
  const ink = '#2D2346';
  return (
    <svg
      viewBox="0 0 120 100"
      width={size}
      height={(size * 100) / 120}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`body-${id}`}>
          <ellipse cx="60" cy="60" rx="38" ry="30" />
        </clipPath>
        <radialGradient id={`shine-${id}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Vleugels */}
      <g className={flap ? 'bee-wings' : undefined} style={{ transformOrigin: '58px 36px' }}>
        <ellipse cx="44" cy="22" rx="17" ry="22" transform="rotate(-25 44 22)" fill={look.wing} fillOpacity="0.9" stroke="#fff" strokeWidth="2" />
        <ellipse cx="66" cy="20" rx="14" ry="20" transform="rotate(18 66 20)" fill={look.wing} fillOpacity="0.9" stroke="#fff" strokeWidth="2" />
      </g>
      {/* Angeltje */}
      <path d="M22 62 L12 66 L22 69 Z" fill={ink} />
      {/* Lijf */}
      <ellipse cx="60" cy="60" rx="38" ry="30" fill={look.body} />
      <g clipPath={`url(#body-${id})`}>
        <rect x="27" y="20" width="9" height="80" rx="4" fill={look.stripe} />
        <rect x="42" y="20" width="9" height="80" rx="4" fill={look.stripe} />
        <ellipse cx="60" cy="60" rx="38" ry="30" fill={`url(#shine-${id})`} />
      </g>
      <ellipse cx="60" cy="60" rx="38" ry="30" fill="none" stroke={ink} strokeOpacity="0.12" strokeWidth="2" />
      {/* Voelsprieten */}
      <path d="M74 33 Q74 18 66 12" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M86 36 Q92 20 100 16" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="66" cy="12" r="4.5" fill={ink} />
      <circle cx="100" cy="16" r="4.5" fill={ink} />
      {/* Sjaal (winter) */}
      {outfit?.scarf && (
        <g>
          <path d="M58 76 Q62 92 70 90" fill="none" stroke={outfit.scarf[0]} strokeWidth="0" />
          <rect x="54" y="30" width="10" height="60" rx="5" fill={outfit.scarf[0]} transform="rotate(8 59 60)" />
          <rect x="54" y="42" width="10" height="5" fill={outfit.scarf[1]} transform="rotate(8 59 60)" />
          <rect x="54" y="62" width="10" height="5" fill={outfit.scarf[1]} transform="rotate(8 59 60)" />
          <rect x="60" y="82" width="9" height="16" rx="4" fill={outfit.scarf[0]} transform="rotate(-18 64 88)" />
        </g>
      )}
      <Face mood={mood} />
      {/* Wangetjes */}
      <ellipse cx="70" cy="66" rx="5" ry="3.2" fill="#FF8FB3" opacity="0.6" />
      <ellipse cx="95" cy="66" rx="4" ry="3" fill="#FF8FB3" opacity="0.6" />
      {outfit && <Outfit outfit={outfit} />}
      {look.extra && <Extra kind={look.extra} />}
    </svg>
  );
}

function Face({ mood }: { mood: Mood }) {
  const ink = '#2D2346';
  if (mood === 'slapend' || mood === 'trots') {
    return (
      <g stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d={mood === 'trots' ? 'M70 54 Q75 48 80 54' : 'M70 53 Q75 57 80 53'} />
        <path d={mood === 'trots' ? 'M86 54 Q91 48 96 54' : 'M86 53 Q91 57 96 53'} />
        {mood === 'trots' ? (
          <path d="M74 63 Q83 75 93 63 Z" fill={ink} />
        ) : (
          <path d="M80 66 Q83 68 86 66" />
        )}
      </g>
    );
  }
  const pupilDy = mood === 'denkend' ? -3 : 0;
  return (
    <g>
      <ellipse cx="75" cy="53" rx="6" ry="7" fill="#fff" />
      <ellipse cx="91" cy="53" rx="5.5" ry="6.5" fill="#fff" />
      <circle cx="76.5" cy={54 + pupilDy} r="3.8" fill={ink} />
      <circle cx="92" cy={54 + pupilDy} r="3.5" fill={ink} />
      <circle cx="78" cy={52 + pupilDy} r="1.3" fill="#fff" />
      <circle cx="93.3" cy={52 + pupilDy} r="1.2" fill="#fff" />
      {mood === 'blij' && <path d="M77 64 Q84 72 91 64" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round" />}
      {mood === 'nieuwsgierig' && (
        <>
          <ellipse cx="84" cy="67" rx="3" ry="3.6" fill={ink} />
          <path d="M70 43 Q75 39 80 42" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === 'denkend' && <path d="M78 67 L89 65" stroke={ink} strokeWidth="3" strokeLinecap="round" />}
    </g>
  );
}

function Outfit({ outfit }: { outfit: Theme['beeOutfit'] }) {
  switch (outfit.hat) {
    case 'muts':
      return (
        <g>
          <path d="M66 38 Q72 6 100 16 Q104 30 100 40 Z" fill={outfit.hatColor ?? '#D93A4E'} />
          <rect x="62" y="33" width="42" height="10" rx="5" fill="#fff" />
          <circle cx="101" cy="14" r="7" fill="#fff" />
        </g>
      );
    case 'bloemenkrans':
      return (
        <g>
          {[68, 78, 88, 98].map((x, i) => (
            <g key={x} transform={`translate(${x} ${36 - (i === 1 || i === 2 ? 3 : 0)})`}>
              {[0, 72, 144, 216, 288].map((r) => (
                <ellipse key={r} cx="0" cy="-4" rx="3" ry="4.2" transform={`rotate(${r})`} fill={i % 2 ? '#fff' : outfit.hatColor ?? '#FF8FB3'} />
              ))}
              <circle r="2.4" fill="#F5B731" />
            </g>
          ))}
        </g>
      );
    case 'zonnehoed':
      return (
        <g>
          <ellipse cx="84" cy="36" rx="26" ry="6" fill={outfit.hatColor ?? '#F7D28B'} />
          <path d="M70 36 Q72 18 84 18 Q96 18 98 36 Z" fill={outfit.hatColor ?? '#F7D28B'} />
          <rect x="71" y="29" width="26" height="4" fill="#FF8FB3" />
        </g>
      );
    case 'oorwarmers':
      return (
        <g>
          <path d="M68 46 Q84 22 100 46" stroke="#7A5CFA" strokeWidth="3" fill="none" />
          <circle cx="68" cy="47" r="7" fill={outfit.hatColor ?? '#FF8FB3'} />
          <circle cx="100" cy="47" r="7" fill={outfit.hatColor ?? '#FF8FB3'} />
        </g>
      );
    default:
      return outfit.glasses ? (
        <g fill="#2D2346">
          <rect x="68" y="47" width="14" height="10" rx="4" />
          <rect x="85" y="47" width="13" height="10" rx="4" />
          <rect x="81" y="50" width="5" height="2" />
        </g>
      ) : null;
  }
}

function Extra({ kind }: { kind: NonNullable<BeeLook['extra']> }) {
  switch (kind) {
    case 'kroon':
      return <path d="M70 34 L72 18 L79 27 L85 14 L91 27 L98 18 L100 34 Z" fill="#F5B731" stroke="#C98A00" strokeWidth="1.5" strokeLinejoin="round" />;
    case 'ster':
      return <path d="M86 12 L89 21 L98 21 L91 27 L94 36 L86 30 L78 36 L81 27 L74 21 L83 21 Z" fill="#FFE14D" stroke="#E0A800" strokeWidth="1.5" strokeLinejoin="round" />;
    case 'bloem':
      return (
        <g transform="translate(92 32)">
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse key={r} cx="0" cy="-6" rx="4" ry="6" transform={`rotate(${r})`} fill="#fff" stroke="#FFC2D6" strokeWidth="1" />
          ))}
          <circle r="4" fill="#F5B731" />
        </g>
      );
    case 'strik':
      return (
        <g transform="translate(88 34)">
          <path d="M0 0 L-10 -7 L-10 7 Z M0 0 L10 -7 L10 7 Z" fill="#FF8FB3" />
          <circle r="3" fill="#E8466B" />
        </g>
      );
    case 'bril':
      return (
        <g fill="none" stroke="#2D2346" strokeWidth="2.4">
          <circle cx="75" cy="53" r="8" />
          <circle cx="91" cy="53" r="7.5" />
          <path d="M83 52 L84 52" />
        </g>
      );
    case 'hart':
      return <path d="M86 40 C80 32 70 36 76 44 L86 52 L96 44 C102 36 92 32 86 40 Z" transform="translate(0 -16) scale(1)" fill="#E8466B" />;
    case 'blad':
      return <path d="M80 34 Q92 14 104 24 Q96 40 80 34 Z" fill="#5CCB9F" stroke="#3C9B76" strokeWidth="1.5" />;
    case 'sneeuw':
      return (
        <g transform="translate(90 24)" stroke="#8FB8FF" strokeWidth="2.4" strokeLinecap="round">
          {[0, 60, 120].map((r) => (
            <line key={r} x1="-9" y1="0" x2="9" y2="0" transform={`rotate(${r})`} />
          ))}
        </g>
      );
  }
}
