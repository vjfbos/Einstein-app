import { useEffect, useMemo, useRef, useState } from 'react';
import { createRng } from '../lib/rng';
import { sfx } from '../audio/sound';
import type { GameProps } from './types';
import { GameSymbol, type SymbolId } from './icons';
import { Bee } from '../components/art/Bee';

/* ───────────── Geheugenraat: zoek de paren ───────────── */

const SYMBOLS: SymbolId[] = ['bij', 'donut', 'bloem', 'ster', 'hart', 'blad', 'maan', 'druppel', 'kroon', 'sneeuw'];

export function Geheugenraat({ seed, onScore, onOver, onActivity }: GameProps) {
  const cards = useMemo(() => {
    const rng = createRng(seed);
    const pick = rng.shuffle(SYMBOLS).slice(0, 8);
    return rng.shuffle([...pick, ...pick]).map((s, i) => ({ id: i, s }));
  }, [seed]);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<SymbolId[]>([]);
  const [moves, setMoves] = useState(0);
  const lock = useRef(false);

  const tap = (i: number) => {
    onActivity();
    if (lock.current || open.includes(i) || found.includes(cards[i].s)) return;
    sfx.tap();
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) {
      const m = moves + 1;
      setMoves(m);
      onScore(m);
      lock.current = true;
      const [a, b] = next;
      if (cards[a].s === cards[b].s) {
        setTimeout(() => {
          const f = [...found, cards[a].s];
          setFound(f);
          setOpen([]);
          lock.current = false;
          sfx.good();
          if (f.length === 8) setTimeout(() => onOver({ score: m, text: `Alle paren gevonden in ${m} beurten.` }), 700);
        }, 350);
      } else {
        setTimeout(() => {
          setOpen([]);
          lock.current = false;
        }, 900);
      }
    }
  };

  return (
    <div className="game-dom">
      <div className="game-status"><span>Beurten: <strong>{moves}</strong></span><span>Paren: <strong>{found.length}</strong> / 8</span></div>
      <div className="memory-grid">
        {cards.map((c, i) => {
          const up = open.includes(i) || found.includes(c.s);
          return (
            <button key={c.id} type="button" className={`memory-card ${up ? 'is-up' : ''} ${found.includes(c.s) ? 'is-found' : ''}`} onClick={() => tap(i)} aria-label={up ? c.s : 'Kaartje'}>
              <span className="memory-inner">
                <span className="memory-back" />
                <span className="memory-front"><GameSymbol id={c.s} size={58} /></span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────── Tik de bij: tik de bijen die uit de raat kijken ───────────── */

interface Hole { kind: 'bij' | 'wesp' | 'koningin' | null; until: number; hit: boolean }

export function TikDeBij({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const ROUND = 40_000;
  const rng = useRef(createRng(seed));
  const [holes, setHoles] = useState<Hole[]>(() => Array.from({ length: 9 }, () => ({ kind: null, until: 0, hit: false })));
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(ROUND);
  const [started, setStarted] = useState(false);
  const scoreRef = useRef(0);
  const done = useRef(false);

  useEffect(() => {
    if (!started) return;
    let t0 = performance.now();
    let nextPop = 0;
    let last = t0;
    const iv = setInterval(() => {
      const now = performance.now();
      if (pausedRef.current) {
        t0 += now - last;
        nextPop += now - last;
        last = now;
        return;
      }
      last = now;
      const el = now - t0;
      setLeft(Math.max(0, ROUND - el));
      if (el >= ROUND) {
        clearInterval(iv);
        if (!done.current) {
          done.current = true;
          setTimeout(() => onOver({ score: scoreRef.current, text: `Je tikte ${scoreRef.current} punten bij elkaar.` }), 500);
        }
        return;
      }
      setHoles((hs) => {
        const out = hs.map((h) => (h.kind && now > h.until ? { kind: null, until: 0, hit: false } : h));
        if (now >= nextPop) {
          const free = out.map((h, i) => (h.kind ? -1 : i)).filter((i) => i >= 0);
          if (free.length) {
            const i = rng.current.pick(free);
            const r = rng.current.next();
            const stay = Math.max(520, 1150 - el / 60);
            out[i] = { kind: r < 0.22 ? 'wesp' : r > 0.95 ? 'koningin' : 'bij', until: now + stay, hit: false };
          }
          nextPop = now + Math.max(320, 760 - el / 70);
        }
        return out;
      });
    }, 60);
    return () => clearInterval(iv);
  }, [started, onOver]);

  const tap = (i: number) => {
    onActivity();
    const h = holes[i];
    if (!h.kind || h.hit) return;
    const pts = h.kind === 'wesp' ? -2 : h.kind === 'koningin' ? 5 : 1;
    if (pts < 0) sfx.bump();
    else if (pts > 1) sfx.bonus();
    else sfx.plop();
    scoreRef.current = Math.max(0, scoreRef.current + pts);
    setScore(scoreRef.current);
    onScore(scoreRef.current);
    setHoles((hs) => hs.map((x, j) => (j === i ? { ...x, hit: true, until: performance.now() + 250 } : x)));
  };

  return (
    <div className="game-dom">
      <div className="game-status">
        <span>Punten: <strong>{score}</strong></span>
        <span className="time-bar"><span style={{ width: `${(left / ROUND) * 100}%` }} /></span>
      </div>
      <div className="whack-grid">
        {holes.map((h, i) => (
          <button key={i} type="button" className={`whack-hole ${h.kind ? 'is-up' : ''} ${h.hit ? 'is-hit' : ''}`} onPointerDown={() => tap(i)} aria-label={h.kind ?? 'leeg'}>
            <span className="whack-critter">
              {h.kind === 'wesp' ? <WaspIcon /> : h.kind === 'koningin' ? <Bee size={96} flap={false} look={{ body: '#F2B233', stripe: '#3B2F6B', wing: '#FFFFFF', extra: 'kroon' }} /> : h.kind ? <Bee size={96} flap={false} /> : null}
            </span>
          </button>
        ))}
      </div>
      {!started && (
        <div className="game-start">
          <p>Tik de bijen (+1) en de koningin (+5). Niet de wespen (−2).</p>
          <button type="button" className="btn btn-primary btn-big" onClick={() => { onActivity(); setStarted(true); }}>Start</button>
        </div>
      )}
    </div>
  );
}

function WaspIcon() {
  return (
    <svg viewBox="0 0 120 100" width={96} height={80} aria-hidden>
      <ellipse cx="50" cy="30" rx="12" ry="18" transform="rotate(-20 50 30)" fill="#E3EEFF" opacity="0.9" />
      <ellipse cx="64" cy="30" rx="10" ry="16" transform="rotate(20 64 30)" fill="#E3EEFF" opacity="0.9" />
      <clipPath id="wb"><ellipse cx="52" cy="58" rx="32" ry="18" /></clipPath>
      <ellipse cx="52" cy="58" rx="32" ry="18" fill="#F7D23E" />
      <g clipPath="url(#wb)" fill="#111">
        <rect x="26" y="30" width="7" height="60" />
        <rect x="40" y="30" width="7" height="60" />
        <rect x="54" y="30" width="7" height="60" />
      </g>
      <path d="M20 55 L8 58 L20 61 Z" fill="#111" />
      <circle cx="88" cy="55" r="14" fill="#111" />
      <path d="M82 47 L93 51" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="91" cy="56" r="2.2" fill="#fff" />
    </svg>
  );
}

/* ───────────── Schuifpuzzel: schuif de tegels tot het plaatje klopt ───────────── */

const N = 3;

export function Schuifpuzzel({ seed, onScore, onOver, onActivity }: GameProps) {
  const scene = seed % 3;
  const [tiles, setTiles] = useState<number[]>(() => {
    const rng = createRng(seed);
    const t = Array.from({ length: N * N }, (_, i) => i); // 8 = leeg
    let empty = N * N - 1;
    let prev = -1;
    for (let k = 0; k < 120; k++) {
      const opts = neighbors(empty).filter((n) => n !== prev);
      const n = rng.pick(opts);
      [t[empty], t[n]] = [t[n], t[empty]];
      prev = empty;
      empty = n;
    }
    if (t.every((v, i) => v === i)) {
      [t[6], t[7]] = [t[7], t[6]];
      [t[3], t[4]] = [t[4], t[3]];
    }
    return t;
  });
  const [moves, setMoves] = useState(0);
  const [solved, setSolved] = useState(false);

  const tap = (pos: number) => {
    if (solved) return;
    onActivity();
    const empty = tiles.indexOf(N * N - 1);
    if (!neighbors(empty).includes(pos)) return;
    const t = tiles.slice();
    [t[empty], t[pos]] = [t[pos], t[empty]];
    setTiles(t);
    sfx.tap();
    const m = moves + 1;
    setMoves(m);
    onScore(m);
    if (t.every((v, i) => v === i)) {
      setSolved(true);
      sfx.fanfare();
      setTimeout(() => onOver({ score: m, text: `Opgelost in ${m} zetten.` }), 1200);
    }
  };

  return (
    <div className="game-dom">
      <div className="game-status"><span>Zetten: <strong>{moves}</strong></span></div>
      <div className="slide-wrap">
        <div className={`slide-grid ${solved ? 'is-solved' : ''}`}>
          {tiles.map((v, pos) => (
            <button
              key={v}
              type="button"
              className={`slide-tile ${v === N * N - 1 && !solved ? 'is-empty' : ''}`}
              style={{ gridRow: Math.floor(pos / N) + 1, gridColumn: (pos % N) + 1 }}
              onClick={() => tap(pos)}
              aria-label={`Tegel ${v + 1}`}
            >
              <svg viewBox={`${(v % N) * 100} ${Math.floor(v / N) * 100} 100 100`} width="100%" height="100%" aria-hidden>
                <Scene kind={scene} />
              </svg>
            </button>
          ))}
        </div>
        <div className="slide-preview" aria-hidden>
          <svg viewBox="0 0 300 300" width="100%" height="100%"><Scene kind={scene} /></svg>
          <span>Zo moet het worden</span>
        </div>
      </div>
    </div>
  );
}

function neighbors(i: number): number[] {
  const r = Math.floor(i / N);
  const c = i % N;
  const out: number[] = [];
  if (r > 0) out.push(i - N);
  if (r < N - 1) out.push(i + N);
  if (c > 0) out.push(i - 1);
  if (c < N - 1) out.push(i + 1);
  return out;
}

/** Drie plaatjes van 300×300 voor de schuifpuzzel. */
function Scene({ kind }: { kind: number }) {
  if (kind === 1)
    return (
      <g>
        <rect width="300" height="300" fill="#1F2A4D" />
        <circle cx="225" cy="70" r="38" fill="#FCEFCF" />
        <circle cx="240" cy="60" r="34" fill="#1F2A4D" />
        {[[40, 50], [90, 30], [150, 80], [60, 120], [270, 140], [180, 40]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="#fff" />)}
        <path d="M0 230 Q80 180 150 220 T300 210 V300 H0 Z" fill="#3A4C7A" />
        <path d="M0 260 Q100 230 200 255 T300 250 V300 H0 Z" fill="#2B3A63" />
        <g transform="translate(70 140) scale(1.3)"><BeeShape /></g>
        <rect x="190" y="190" width="70" height="60" rx="10" fill="#F2B233" />
        <rect x="185" y="182" width="80" height="14" rx="6" fill="#1F2433" />
      </g>
    );
  if (kind === 2)
    return (
      <g>
        <rect width="300" height="300" fill="#FCE3EA" />
        {Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => (
          <polygon key={`${r}-${c}`} points={hexPts(c * 52 + (r % 2 ? 26 : 0), r * 45 + 20, 26)} fill={(r + c) % 3 === 0 ? '#F2B233' : (r + c) % 3 === 1 ? '#F5C55A' : '#FCEFCF'} stroke="#fff" strokeWidth="3" />
        )))}
        <circle cx="150" cy="160" r="70" fill="#C98A56" />
        <path d="M150 95 C190 95 215 125 212 160 C210 195 185 222 150 222 C112 222 88 196 88 160 C88 124 112 95 150 95 Z" fill="#E86A8E" />
        <circle cx="150" cy="160" r="22" fill="#FCE3EA" />
        {[[120, 125, '#fff'], [175, 120, '#6FA8DC'], [190, 170, '#F2B233'], [115, 190, '#2FA37A'], [160, 200, '#fff'], [130, 150, '#B9A6F0']].map(([x, y, col], i) => (
          <rect key={i} x={x as number} y={y as number} width="14" height="5" rx="2.5" fill={col as string} transform={`rotate(${i * 37} ${x} ${y})`} />
        ))}
      </g>
    );
  return (
    <g>
      <rect width="300" height="300" fill="#BFE0F5" />
      <circle cx="245" cy="55" r="30" fill="#FFD86B" />
      <path d="M0 220 Q90 170 170 210 T300 200 V300 H0 Z" fill="#9CCB8A" />
      <path d="M0 255 Q120 225 220 250 T300 245 V300 H0 Z" fill="#7DB56E" />
      {[[50, 225, '#E86A8E'], [110, 250, '#B9A6F0'], [240, 235, '#fff'], [190, 270, '#E9894A']].map(([x, y, col], i) => (
        <g key={i}>
          <rect x={(x as number) - 2} y={y as number} width="4" height="40" fill="#5E9E5A" />
          {Array.from({ length: 6 }, (_, k) => {
            const a = (Math.PI / 3) * k;
            return <circle key={k} cx={(x as number) + Math.cos(a) * 10} cy={(y as number) + Math.sin(a) * 10} r="8" fill={col as string} />;
          })}
          <circle cx={x as number} cy={y as number} r="6" fill="#F2B233" />
        </g>
      ))}
      <g transform="translate(95 85) scale(1.4)"><BeeShape /></g>
    </g>
  );
}

function hexPts(x: number, y: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${x + Math.cos(a) * r},${y + Math.sin(a) * r}`;
  }).join(' ');
}

function BeeShape() {
  return (
    <g>
      <ellipse cx="44" cy="28" rx="13" ry="20" transform="rotate(-22 44 28)" fill="#fff" opacity="0.9" />
      <ellipse cx="62" cy="26" rx="11" ry="18" transform="rotate(16 62 26)" fill="#fff" opacity="0.9" />
      <path d="M19 60 L9 63 L19 66 Z" fill="#1F2433" />
      <clipPath id="sbody"><ellipse cx="52" cy="60" rx="34" ry="25" /></clipPath>
      <ellipse cx="52" cy="60" rx="34" ry="25" fill="#F2B233" />
      <g clipPath="url(#sbody)" fill="#1F2433"><rect x="32" y="30" width="8" height="60" /><rect x="47" y="30" width="8" height="60" /></g>
      <circle cx="88" cy="55" r="17" fill="#1F2433" />
      <circle cx="84" cy="52" r="1.8" fill="#fff" />
      <circle cx="94" cy="52" r="1.8" fill="#fff" />
      <path d="M84 60 Q89 64 94 60" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </g>
  );
}

/* ───────────── Bloemenmelodie: onthoud de volgorde ───────────── */

const NOTES = [
  { color: '#E86A8E', freq: 392.0, name: 'roze' },
  { color: '#F2B233', freq: 493.88, name: 'geel' },
  { color: '#6FA8DC', freq: 587.33, name: 'blauw' },
  { color: '#2FA37A', freq: 783.99, name: 'groen' },
];

export function Bloemenmelodie({ seed, onScore, onOver, onActivity }: GameProps) {
  const rng = useRef(createRng(seed));
  const [seq, setSeq] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [mode, setMode] = useState<'start' | 'show' | 'input' | 'fout'>('start');
  const [pos, setPos] = useState(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const play = (s: number[]) => {
    setMode('show');
    const gap = Math.max(380, 700 - s.length * 25);
    s.forEach((n, i) => {
      timers.current.push(window.setTimeout(() => { setLit(n); sfx.note(NOTES[n].freq, 0.35); }, 600 + i * gap));
      timers.current.push(window.setTimeout(() => setLit(null), 600 + i * gap + gap * 0.6));
    });
    timers.current.push(window.setTimeout(() => { setMode('input'); setPos(0); }, 600 + s.length * gap));
  };
  const grow = (s: number[]) => {
    const next = [...s, rng.current.int(0, 3)];
    setSeq(next);
    play(next);
  };
  const tap = (n: number) => {
    onActivity();
    if (mode !== 'input') return;
    setLit(n);
    sfx.note(NOTES[n].freq, 0.3);
    timers.current.push(window.setTimeout(() => setLit(null), 220));
    if (seq[pos] !== n) {
      setMode('fout');
      const best = seq.length - 1;
      timers.current.push(window.setTimeout(() => onOver({ score: best, text: `Je onthield een melodie van ${best} ${best === 1 ? 'noot' : 'noten'}.` }), 1300));
      return;
    }
    if (pos + 1 === seq.length) {
      onScore(seq.length);
      timers.current.push(window.setTimeout(() => grow(seq), 500));
      setMode('show');
    } else setPos(pos + 1);
  };

  return (
    <div className="game-dom">
      <div className="game-status">
        <span>Lengte: <strong>{Math.max(0, mode === 'input' || mode === 'show' ? seq.length : seq.length - 1)}</strong></span>
        <span>{mode === 'show' ? 'Luister en kijk…' : mode === 'input' ? 'Jij bent!' : mode === 'fout' ? 'Oei, die klopte niet.' : ''}</span>
      </div>
      <div className="melody-grid">
        {NOTES.map((n, i) => (
          <button key={i} type="button" className={`melody-flower ${lit === i ? 'is-lit' : ''}`} style={{ ['--c' as string]: n.color }} onPointerDown={() => tap(i)} aria-label={`Bloem ${n.name}`}>
            <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden>
              {Array.from({ length: 8 }, (_, k) => {
                const a = (Math.PI / 4) * k;
                return <ellipse key={k} cx={50 + Math.cos(a) * 26} cy={50 + Math.sin(a) * 26} rx="17" ry="11" transform={`rotate(${(a * 180) / Math.PI} ${50 + Math.cos(a) * 26} ${50 + Math.sin(a) * 26})`} fill={n.color} />;
              })}
              <circle cx="50" cy="50" r="15" fill="#FCEFCF" />
            </svg>
          </button>
        ))}
      </div>
      {mode === 'start' && (
        <div className="game-start">
          <p>De bloemen spelen een melodie. Tik ze daarna in dezelfde volgorde.</p>
          <button type="button" className="btn btn-primary btn-big" onClick={() => { onActivity(); grow([]); }}>Start</button>
        </div>
      )}
    </div>
  );
}
