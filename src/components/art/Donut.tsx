import { useId, useMemo } from 'react';
import { createRng } from '../../lib/rng';

interface Props {
  size?: number;
  glaze?: string;
  toppings?: string[];
  face?: boolean;
  seed?: number;
  /** Een kale donut (nog te versieren). */
  plain?: boolean;
  className?: string;
}

const SPRINKLE_COLORS = ['#FF5C8A', '#5CCB9F', '#8FD3FF', '#F5B731', '#7A5CFA', '#FFFFFF'];

/** Donut met glazuur, toppings en (optioneel) een smiley. */
export function Donut({ size = 120, glaze = '#FF8FB3', toppings = [], face, seed = 1, plain, className }: Props) {
  const id = useId().replace(/:/g, '');
  const showFace = face ?? toppings.includes('gezichtje');
  const glazePath = useMemo(() => wavyRing(seed), [seed]);
  const darkGlaze = glaze === '#7B4A2B';
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden>
      <defs>
        <radialGradient id={`dough-${id}`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#F6C98B" />
          <stop offset="1" stopColor="#D9934F" />
        </radialGradient>
        <radialGradient id={`gl-${id}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="94" rx="34" ry="4" fill="#2D2346" opacity="0.12" />
      <path d={ring(50, 50, 45, 14)} fill={`url(#dough-${id})`} fillRule="evenodd" />
      {!plain && (
        <>
          <path d={glazePath} fill={glaze} fillRule="evenodd" />
          <path d={glazePath} fill={`url(#gl-${id})`} fillRule="evenodd" />
          <Toppings toppings={toppings} seed={seed} />
        </>
      )}
      {showFace && (
        <g>
          <circle cx="40" cy="73" r="3.2" fill="#2D2346" />
          <circle cx="60" cy="73" r="3.2" fill="#2D2346" />
          <circle cx="41" cy="72" r="1" fill="#fff" />
          <circle cx="61" cy="72" r="1" fill="#fff" />
          <path d="M43 80 Q50 86 57 80" stroke="#2D2346" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <ellipse cx="34" cy="79" rx="3.5" ry="2" fill={darkGlaze ? '#FF8FB3' : '#E8466B'} opacity="0.5" />
          <ellipse cx="66" cy="79" rx="3.5" ry="2" fill={darkGlaze ? '#FF8FB3' : '#E8466B'} opacity="0.5" />
        </g>
      )}
    </svg>
  );
}

function ring(cx: number, cy: number, R: number, r: number) {
  return `M${cx - R} ${cy} a${R} ${R} 0 1 0 ${2 * R} 0 a${R} ${R} 0 1 0 ${-2 * R} 0 Z M${cx - r} ${cy} a${r} ${r} 0 1 1 ${2 * r} 0 a${r} ${r} 0 1 1 ${-2 * r} 0 Z`;
}

/** Glazuur met een golvende rand (gesloten, vloeiende kromme). */
function wavyRing(seed: number) {
  const rng = createRng(seed * 31 + 7);
  const n = 18;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = 37.5 + (i % 2 === 0 ? 1.5 + rng.next() * 2.5 : -1);
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
  });
  const mid = (i: number) => {
    const [x0, y0] = pts[i % n];
    const [x1, y1] = pts[(i + 1) % n];
    return [(x0 + x1) / 2, (y0 + y1) / 2];
  };
  const f = (v: number) => v.toFixed(1);
  const [sx, sy] = mid(n - 1);
  let d = `M${f(sx)} ${f(sy)}`;
  for (let i = 0; i < n; i++) {
    const [cx, cy] = pts[i];
    const [mx, my] = mid(i);
    d += ` Q${f(cx)} ${f(cy)} ${f(mx)} ${f(my)}`;
  }
  return `${d} Z M33 50 a17 17 0 1 1 34 0 a17 17 0 1 1 -34 0 Z`;
}

function Toppings({ toppings, seed }: { toppings: string[]; seed: number }) {
  const rng = createRng(seed);
  const spots = (count: number) =>
    Array.from({ length: count }, () => {
      const a = rng.next() * Math.PI * 2;
      const r = 22 + rng.next() * 12;
      return { x: 50 + Math.cos(a) * r, y: 50 + Math.sin(a) * r, rot: rng.int(0, 180) };
    }).filter((p) => !(p.y > 66 && Math.abs(p.x - 50) < 20)); // vrij rond het gezichtje
  return (
    <g>
      {toppings.includes('spikkels') &&
        spots(22).map((p, i) => (
          <rect key={`s${i}`} x={p.x - 3} y={p.y - 1} width="6" height="2.2" rx="1.1" fill={SPRINKLE_COLORS[i % SPRINKLE_COLORS.length]} transform={`rotate(${p.rot} ${p.x} ${p.y})`} />
        ))}
      {toppings.includes('regenboog') &&
        spots(28).map((p, i) => (
          <rect key={`r${i}`} x={p.x - 2.5} y={p.y - 1} width="5" height="2" rx="1" fill={['#FF5C5C', '#FF9F5A', '#FFE14D', '#5CCB9F', '#5C9DFF', '#9B7BE8'][i % 6]} transform={`rotate(${p.rot} ${p.x} ${p.y})`} />
        ))}
      {toppings.includes('chocola') &&
        spots(12).map((p, i) => <ellipse key={`c${i}`} cx={p.x} cy={p.y} rx="2.6" ry="1.8" fill="#5A3420" transform={`rotate(${p.rot} ${p.x} ${p.y})`} />)}
      {toppings.includes('honing') &&
        spots(7).map((p, i) => <path key={`h${i}`} d={`M${p.x} ${p.y - 4} Q${p.x + 3} ${p.y} ${p.x} ${p.y + 2.5} Q${p.x - 3} ${p.y} ${p.x} ${p.y - 4} Z`} fill="#F5B731" stroke="#D99400" strokeWidth="0.6" />)}
      {toppings.includes('sterren') &&
        spots(6).map((p, i) => <path key={`st${i}`} d={star(p.x, p.y, 4, 1.8)} fill="#FFE14D" stroke="#E0A800" strokeWidth="0.6" />)}
      {toppings.includes('hartjes') &&
        spots(6).map((p, i) => (
          <path key={`ha${i}`} d={`M${p.x} ${p.y + 3} l-3.5 -3.5 a2 2 0 0 1 3.5 -2.5 a2 2 0 0 1 3.5 2.5 Z`} fill="#E8466B" />
        ))}
      {toppings.includes('sneeuw') &&
        spots(6).map((p, i) => (
          <g key={`sn${i}`} stroke="#fff" strokeWidth="1.3" strokeLinecap="round">
            {[0, 60, 120].map((r) => (
              <line key={r} x1={p.x - 3.5} y1={p.y} x2={p.x + 3.5} y2={p.y} transform={`rotate(${r} ${p.x} ${p.y})`} />
            ))}
          </g>
        ))}
      {toppings.includes('bloesem') &&
        spots(6).map((p, i) => (
          <g key={`bl${i}`}>
            {[0, 72, 144, 216, 288].map((r) => (
              <ellipse key={r} cx={p.x} cy={p.y - 2.2} rx="1.5" ry="2.2" transform={`rotate(${r} ${p.x} ${p.y})`} fill="#FFD3E2" />
            ))}
            <circle cx={p.x} cy={p.y} r="1" fill="#F5B731" />
          </g>
        ))}
      {toppings.includes('bijtje') && (
        <g transform="translate(56 10) scale(0.32)">
          <ellipse cx="60" cy="60" rx="38" ry="30" fill="#F5B731" />
          <rect x="30" y="34" width="9" height="52" rx="4" fill="#2D2346" />
          <rect x="45" y="31" width="9" height="58" rx="4" fill="#2D2346" />
          <ellipse cx="48" cy="24" rx="16" ry="20" fill="#DFF3FF" />
          <circle cx="80" cy="55" r="5" fill="#2D2346" />
          <path d="M76 66 Q83 72 90 66" stroke="#2D2346" strokeWidth="4" fill="none" />
        </g>
      )}
    </g>
  );
}

function star(cx: number, cy: number, R: number, r: number) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * rad).toFixed(2)} ${(cy + Math.sin(a) * rad).toFixed(2)}`;
  }
  return `${d}Z`;
}
