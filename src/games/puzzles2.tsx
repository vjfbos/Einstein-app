import { useMemo, useRef, useState } from 'react';
import { createRng, type Rng } from '../lib/rng';
import { sfx } from '../audio/sound';
import type { GameProps } from './types';
import { Donut } from '../components/art/Donut';

/* ───────────── Vier op een raat: vier op een rij tegen Zoem ───────────── */

const COLS = 7;
const ROWS = 6;
type Cell = 0 | 1 | 2; // 1 = Jolie (honing), 2 = Zoem (paars)

export function VierOpEenRaat({ seed, onScore, onOver, onActivity }: GameProps) {
  const rng = useRef(createRng(seed));
  const [board, setBoard] = useState<Cell[]>(() => Array(COLS * ROWS).fill(0));
  const [turn, setTurn] = useState<1 | 2>(1);
  const [win, setWin] = useState<number[] | null>(null);
  const [msg, setMsg] = useState('Jij begint. Tik een kolom.');
  const [last, setLast] = useState(-1);
  const over = useRef(false);

  const finish = (b: Cell[], who: 0 | 1 | 2, line: number[] | null) => {
    over.current = true;
    setWin(line);
    if (who === 1) {
      sfx.fanfare();
      setMsg('Vier op een rij. Gewonnen!');
      onScore(1);
      setTimeout(() => onOver({ score: 1, text: 'Je won van Zoem!' }), 1600);
    } else if (who === 2) {
      sfx.tryAgain();
      setMsg('Zoem heeft er vier. Revanche?');
      setTimeout(() => onOver({ score: 0, text: 'Zoem won deze keer. Probeer het nog eens.' }), 1600);
    } else {
      setMsg('Het bord is vol: gelijkspel.');
      setTimeout(() => onOver({ score: 0, text: 'Gelijkspel.' }), 1400);
    }
    void b;
  };

  const drop = (b: Cell[], col: number, who: 1 | 2): number => {
    for (let r = ROWS - 1; r >= 0; r--) if (b[r * COLS + col] === 0) {
      b[r * COLS + col] = who;
      return r * COLS + col;
    }
    return -1;
  };

  const tap = (col: number) => {
    onActivity();
    if (over.current || turn !== 1) return;
    const b = board.slice();
    const i = drop(b, col, 1);
    if (i < 0) return;
    sfx.tap();
    setBoard(b);
    setLast(i);
    const w = winLine(b, 1);
    if (w) return finish(b, 1, w);
    if (b.every((c) => c !== 0)) return finish(b, 0, null);
    setTurn(2);
    setMsg('Zoem denkt na…');
    setTimeout(() => {
      const b2 = b.slice();
      const c = aiMove(b2, rng.current);
      const j = drop(b2, c, 2);
      sfx.plop();
      setBoard(b2);
      setLast(j);
      const w2 = winLine(b2, 2);
      if (w2) return finish(b2, 2, w2);
      if (b2.every((x) => x !== 0)) return finish(b2, 0, null);
      setTurn(1);
      setMsg('Jouw beurt.');
    }, 650);
  };

  return (
    <div className="game-dom">
      <div className="game-status"><span className="c4-legend"><i className="c4-dot c4-1" /> Jij</span><span>{msg}</span><span className="c4-legend"><i className="c4-dot c4-2" /> Zoem</span></div>
      <div className="c4-board" role="grid" aria-label="Speelbord">
        {Array.from({ length: COLS }, (_, c) => (
          <button key={c} type="button" className="c4-col" onClick={() => tap(c)} aria-label={`Kolom ${c + 1}`}>
            {Array.from({ length: ROWS }, (_, r) => {
              const i = r * COLS + c;
              const v = board[i];
              return (
                <span key={r} className={`c4-cell ${v ? `c4-${v}` : ''} ${i === last ? 'is-last' : ''} ${win?.includes(i) ? 'is-win' : ''}`} style={{ ['--r' as string]: r }} />
              );
            })}
          </button>
        ))}
      </div>
    </div>
  );
}

function winLine(b: Cell[], who: 1 | 2): number[] | null {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of dirs) {
        const line: number[] = [];
        for (let k = 0; k < 4; k++) {
          const rr = r + dr * k;
          const cc = c + dc * k;
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || b[rr * COLS + cc] !== who) break;
          line.push(rr * COLS + cc);
        }
        if (line.length === 4) return line;
      }
  return null;
}

/**
 * Tegenstander Zoem: wint als het kan, blokkeert altijd, geeft geen winst weg en kiest verder de zet
 * met de meeste kansen (met een snufje toeval, zodat hij te verslaan blijft).
 */
function aiMove(b: Cell[], rng: Rng): number {
  const open = Array.from({ length: COLS }, (_, c) => c).filter((c) => b[c] === 0);
  const place = (board: Cell[], col: number, who: 1 | 2) => {
    const t = board.slice();
    for (let r = ROWS - 1; r >= 0; r--) if (t[r * COLS + col] === 0) {
      t[r * COLS + col] = who;
      break;
    }
    return t;
  };
  for (const c of open) if (winLine(place(b, c, 2), 2)) return c;
  for (const c of open) if (winLine(place(b, c, 1), 1)) return c;
  const safe = open.filter((c) => {
    const t = place(b, c, 2);
    return !open.some((c2) => t[c2] === 0 && winLine(place(t, c2, 1), 1));
  });
  const pool = safe.length ? safe : open;
  let best = pool[0];
  let bestScore = -Infinity;
  for (const c of pool) {
    const sc = evaluate(place(b, c, 2)) + (3 - Math.abs(3 - c)) * 0.6 + rng.next() * 2.2;
    if (sc > bestScore) {
      bestScore = sc;
      best = c;
    }
  }
  return best;
}

/** Telt kansrijke "vensters" van vier: eigen stenen tellen positief, die van Jolie negatief. */
function evaluate(b: Cell[]): number {
  let score = 0;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of dirs) {
        let mine = 0;
        let hers = 0;
        let ok = true;
        for (let k = 0; k < 4; k++) {
          const rr = r + dr * k;
          const cc = c + dc * k;
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) { ok = false; break; }
          const v = b[rr * COLS + cc];
          if (v === 2) mine++;
          else if (v === 1) hers++;
        }
        if (!ok || (mine && hers)) continue;
        if (mine === 3) score += 6;
        else if (mine === 2) score += 2;
        if (hers === 3) score -= 7;
        else if (hers === 2) score -= 1.5;
      }
  return score;
}

/* ───────────── Honingvloed: kleur het hele veld in zo weinig mogelijk zetten ───────────── */

const FLOOD_COLORS = ['#F2B233', '#E86A8E', '#6FA8DC', '#2FA37A', '#B9A6F0', '#E9894A'];
const FN = 12;

export function Honingvloed({ seed, onScore, onOver, onActivity }: GameProps) {
  const MAX = 24;
  const [grid, setGrid] = useState<number[]>(() => {
    const rng = createRng(seed);
    return Array.from({ length: FN * FN }, () => rng.int(0, FLOOD_COLORS.length - 1));
  });
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);

  const pickColor = (col: number) => {
    onActivity();
    if (done || grid[0] === col) return;
    const g = grid.slice();
    const from = g[0];
    const stack = [0];
    const seen = new Set<number>();
    while (stack.length) {
      const i = stack.pop()!;
      if (seen.has(i) || g[i] !== from) continue;
      seen.add(i);
      g[i] = col;
      const r = Math.floor(i / FN);
      const c = i % FN;
      if (r > 0) stack.push(i - FN);
      if (r < FN - 1) stack.push(i + FN);
      if (c > 0) stack.push(i - 1);
      if (c < FN - 1) stack.push(i + 1);
    }
    const m = moves + 1;
    setGrid(g);
    setMoves(m);
    onScore(m);
    sfx.plop();
    if (g.every((x) => x === g[0])) {
      setDone(true);
      sfx.fanfare();
      setTimeout(() => onOver({ score: m, text: `Het hele veld in ${m} zetten!` }), 1100);
    } else if (m >= MAX) {
      setDone(true);
      const owned = floodSize(g);
      setTimeout(() => onOver({ score: m, text: `Bijna: ${Math.round((owned / (FN * FN)) * 100)}% van het veld was van jou.` }), 900);
    }
  };

  return (
    <div className="game-dom">
      <div className="game-status"><span>Zetten: <strong>{moves}</strong> / {MAX}</span><span>Begin linksboven en kleur alles in één kleur.</span></div>
      <div className="flood-wrap">
        <div className="flood-grid" style={{ gridTemplateColumns: `repeat(${FN}, 1fr)` }}>
          {grid.map((c, i) => <span key={i} style={{ background: FLOOD_COLORS[c] }} />)}
        </div>
        <div className="flood-buttons">
          {FLOOD_COLORS.map((c, i) => (
            <button key={c} type="button" className={`flood-btn ${grid[0] === i ? 'is-current' : ''}`} style={{ background: c }} onClick={() => pickColor(i)} aria-label={`Kleur ${i + 1}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

function floodSize(g: number[]) {
  const from = g[0];
  const stack = [0];
  const seen = new Set<number>();
  while (stack.length) {
    const i = stack.pop()!;
    if (seen.has(i) || g[i] !== from) continue;
    seen.add(i);
    const r = Math.floor(i / FN);
    const c = i % FN;
    if (r > 0) stack.push(i - FN);
    if (r < FN - 1) stack.push(i + FN);
    if (c > 0) stack.push(i - 1);
    if (c < FN - 1) stack.push(i + 1);
  }
  return seen.size;
}

/* ───────────── Donutpop: tik groepjes dezelfde donuts weg ───────────── */

const DC = 10;
const DR = 7;
const GLAZES = ['#E86A8E', '#6B3F25', '#F2B233', '#6FA8DC', '#2FA37A'];

export function Donutpop({ seed, onScore, onOver, onActivity }: GameProps) {
  // kolommen van onder naar boven; -1 = leeg
  const [cols, setCols] = useState<number[][]>(() => {
    const rng = createRng(seed);
    return Array.from({ length: DC }, () => Array.from({ length: DR }, () => rng.int(0, GLAZES.length - 1)));
  });
  const [score, setScore] = useState(0);
  const [hover, setHover] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const seeds = useMemo(() => Array.from({ length: DC * DR }, (_, i) => (i * 7) % 11), []);

  const group = (c: number, r: number, cs = cols): string[] => {
    const col = cs[c]?.[r];
    if (col === undefined || col < 0) return [];
    const out: string[] = [];
    const stack = [[c, r]];
    const seen = new Set<string>();
    while (stack.length) {
      const [x, y] = stack.pop()!;
      const k = `${x},${y}`;
      if (seen.has(k) || cs[x]?.[y] !== col) continue;
      seen.add(k);
      out.push(k);
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return out;
  };

  const tap = (c: number, r: number) => {
    onActivity();
    if (finished) return;
    const g = group(c, r);
    if (g.length < 2) {
      setHover(g);
      sfx.tryAgain();
      return;
    }
    const rm = new Set(g);
    let next = cols.map((col, x) => col.filter((_, y) => !rm.has(`${x},${y}`)));
    next = next.filter((col) => col.length > 0);
    const pts = (g.length - 1) * (g.length - 1);
    let sc = score + pts;
    sfx.plop();
    if (g.length >= 6) sfx.bonus();
    setHover([]);
    const empty = next.length === 0;
    if (empty) sc += 100;
    setCols(next);
    setScore(sc);
    onScore(sc);
    const anyMove = next.some((col, x) => col.some((_, y) => group(x, y, next).length >= 2));
    if (!anyMove) {
      setFinished(true);
      const left = next.reduce((s, col) => s + col.length, 0);
      setTimeout(() => onOver({ score: sc, text: empty ? `Alles weg! ${sc} punten (met 100 bonus).` : `${sc} punten. Er bleven ${left} donuts over.` }), 900);
    }
  };

  return (
    <div className="game-dom">
      <div className="game-status"><span>Punten: <strong>{score}</strong></span><span>Grote groepen geven veel meer punten.</span></div>
      <div className="pop-board" style={{ ['--cols' as string]: DC, ['--rows' as string]: DR }}>
        {cols.map((col, x) =>
          col.map((g, y) => (
            <button
              key={`${x}-${y}-${g}`}
              type="button"
              className={`pop-cell ${hover.includes(`${x},${y}`) ? 'is-alone' : ''}`}
              style={{ left: `${(x / DC) * 100}%`, bottom: `${(y / DR) * 100}%` }}
              onClick={() => tap(x, y)}
              aria-label="Donut"
            >
              <Donut size={60} glaze={GLAZES[g]} toppings={g === 1 ? [] : ['spikkels']} seed={seeds[(x * DR + y) % seeds.length]} />
            </button>
          )),
        )}
      </div>
    </div>
  );
}
