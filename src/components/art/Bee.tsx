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

const DEFAULT_LOOK: BeeLook = { body: '#F2B233', stripe: '#1F2433', wing: '#FFFFFF' };
const INK = '#1F2433';

/** Het bijtje: strak, icoonachtig figuurtje met een donker kopje. Eigen ontwerp. */
export function Bee({ size = 96, mood = 'blij', look = DEFAULT_LOOK, outfit, flap = true, className, title }: Props) {
  const id = useId().replace(/:/g, '');
  const head = look.stripe;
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
          <ellipse cx="52" cy="60" rx="34" ry="25" />
        </clipPath>
      </defs>
      {/* Vleugels */}
      <g className={flap ? 'bee-wings' : undefined} style={{ transformOrigin: '56px 42px' }}>
        <ellipse cx="44" cy="28" rx="13" ry="20" transform="rotate(-22 44 28)" fill={look.wing} fillOpacity="0.78" stroke={INK} strokeOpacity="0.18" strokeWidth="1.5" />
        <ellipse cx="62" cy="26" rx="11" ry="18" transform="rotate(16 62 26)" fill={look.wing} fillOpacity="0.78" stroke={INK} strokeOpacity="0.18" strokeWidth="1.5" />
      </g>
      {/* Angel */}
      <path d="M19 60 L9 63 L19 66 Z" fill={INK} />
      {/* Lijf */}
      <ellipse cx="52" cy="60" rx="34" ry="25" fill={look.body} />
      <g clipPath={`url(#body-${id})`}>
        <rect x="32" y="30" width="8" height="60" fill={look.stripe} />
        <rect x="47" y="30" width="8" height="60" fill={look.stripe} />
        <ellipse cx="44" cy="46" rx="22" ry="8" fill="#fff" opacity="0.18" />
      </g>
      {/* Voelsprieten */}
      <path d="M83 40 Q80 28 74 22" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M93 40 Q98 28 104 23" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="74" cy="22" r="3.2" fill={INK} />
      <circle cx="104" cy="23" r="3.2" fill={INK} />
      {/* Kopje */}
      <circle cx="88" cy="55" r="17" fill={head} />
      {outfit?.scarf && (
        <g>
          <rect x="67" y="42" width="9" height="34" rx="4.5" fill={outfit.scarf[0]} />
          <rect x="67" y="53" width="9" height="4" fill={outfit.scarf[1]} />
          <rect x="67" y="64" width="9" height="4" fill={outfit.scarf[1]} />
          <rect x="66" y="72" width="8" height="15" rx="4" fill={outfit.scarf[0]} transform="rotate(-16 70 78)" />
        </g>
      )}
      <Face mood={mood} />
      {outfit && <Outfit outfit={outfit} />}
      {look.extra && <Extra kind={look.extra} />}
    </svg>
  );
}

function Face({ mood }: { mood: Mood }) {
  const w = '#FFFFFF';
  if (mood === 'slapend')
    return (
      <g stroke={w} strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M81 53 L87 53" />
        <path d="M91 53 L97 53" />
      </g>
    );
  if (mood === 'trots' || mood === 'blij')
    return (
      <g stroke={w} strokeWidth="2.2" fill="none" strokeLinecap="round">
        {mood === 'trots' ? (
          <>
            <path d="M81 53 Q84 50 87 53" />
            <path d="M91 53 Q94 50 97 53" />
          </>
        ) : (
          <>
            <circle cx="84" cy="52" r="1.6" fill={w} stroke="none" />
            <circle cx="94" cy="52" r="1.6" fill={w} stroke="none" />
          </>
        )}
        <path d="M84 60 Q89 64 94 60" />
      </g>
    );
  const dy = mood === 'denkend' ? -2 : 0;
  return (
    <g>
      <circle cx="84" cy={52 + dy} r="2.4" fill={w} />
      <circle cx="94" cy={52 + dy} r="2.4" fill={w} />
      {mood === 'nieuwsgierig' ? <circle cx="89" cy="61" r="2" fill={w} /> : <path d="M85 61 L93 60" stroke={w} strokeWidth="2" strokeLinecap="round" />}
    </g>
  );
}

function Outfit({ outfit }: { outfit: Theme['beeOutfit'] }) {
  const c = outfit.hatColor ?? '#C8374A';
  switch (outfit.hat) {
    case 'muts':
      return (
        <g>
          <path d="M71 47 Q71 31 88 31 Q105 31 105 47 Z" fill={c} />
          <rect x="70" y="43" width="36" height="7" rx="3.5" fill="#F3EFE6" />
          <circle cx="88" cy="29" r="3.6" fill="#F3EFE6" />
        </g>
      );
    case 'bloemenkrans':
      return (
        <g>
          {[76, 84, 92, 100].map((x, i) => (
            <circle key={x} cx={x} cy={i === 1 || i === 2 ? 39 : 42} r="3.2" fill={i % 2 ? '#FFFFFF' : c} stroke={INK} strokeOpacity="0.15" />
          ))}
        </g>
      );
    case 'zonnehoed':
      return (
        <g>
          <ellipse cx="88" cy="40" rx="24" ry="4.5" fill={c} />
          <path d="M76 40 Q77 26 88 26 Q99 26 100 40 Z" fill={c} />
        </g>
      );
    case 'oorwarmers':
      return (
        <g>
          <path d="M72 52 Q88 30 104 52" stroke={INK} strokeWidth="2.4" fill="none" />
          <circle cx="72" cy="53" r="5.5" fill={c} />
          <circle cx="104" cy="53" r="5.5" fill={c} />
        </g>
      );
    default:
      return outfit.glasses ? (
        <g fill={INK} stroke="#fff" strokeWidth="1">
          <rect x="79" y="48" width="9" height="7" rx="2.5" />
          <rect x="90" y="48" width="9" height="7" rx="2.5" />
        </g>
      ) : null;
  }
}

function Extra({ kind }: { kind: NonNullable<BeeLook['extra']> }) {
  switch (kind) {
    case 'kroon':
      return <path d="M77 39 L78 27 L83 33 L88 24 L93 33 L98 27 L99 39 Z" fill="#F2B233" stroke="#A8740A" strokeWidth="1.2" strokeLinejoin="round" />;
    case 'ster':
      return <path d="M88 20 L90.5 26.5 L97 26.5 L92 30.5 L94 37 L88 33 L82 37 L84 30.5 L79 26.5 L85.5 26.5 Z" fill="#F2B233" stroke="#A8740A" strokeWidth="1" strokeLinejoin="round" />;
    case 'bloem':
      return (
        <g transform="translate(100 41)">
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="0" cy="-4" rx="2.8" ry="4" transform={`rotate(${r})`} fill="#fff" />
          ))}
          <circle r="2.6" fill="#F2B233" />
        </g>
      );
    case 'strik':
      return (
        <g transform="translate(72 70)">
          <path d="M0 0 L-8 -5 L-8 5 Z M0 0 L8 -5 L8 5 Z" fill="#E86A8E" />
          <circle r="2.4" fill="#B8456A" />
        </g>
      );
    case 'bril':
      return (
        <g fill="none" stroke="#fff" strokeWidth="1.6">
          <circle cx="84" cy="52" r="4.6" />
          <circle cx="94" cy="52" r="4.6" />
          <path d="M88.6 52 L89.4 52" />
        </g>
      );
    case 'hart':
      return <path d="M88 31 C84 26 77 29 81 34 L88 40 L95 34 C99 29 92 26 88 31 Z" fill="#E86A8E" />;
    case 'blad':
      return <path d="M82 38 Q92 22 103 29 Q96 41 82 38 Z" fill="#2FA37A" />;
    case 'sneeuw':
      return (
        <g transform="translate(88 30)" stroke="#9DB8F2" strokeWidth="2" strokeLinecap="round">
          {[0, 60, 120].map((r) => (
            <line key={r} x1="-7" y1="0" x2="7" y2="0" transform={`rotate(${r})`} />
          ))}
        </g>
      );
  }
}
