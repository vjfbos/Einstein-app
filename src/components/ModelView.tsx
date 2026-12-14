import type { Model } from '../curriculum/types';
import { fmt } from '../curriculum/answers';
import { ArrayModel } from './ArrayModel';

interface Props {
  model: Model;
  /** 'vraag' = groot plaatje bij de opgave; 'uitleg' = compact bij de hint. */
  size?: 'vraag' | 'uitleg';
}

const HONING = 'var(--honing)';
const GLAZUUR = 'var(--glazuur)';
const LINE = 'rgba(45,35,70,.55)';
const SOFT = 'rgba(45,35,70,.12)';

/** Eén plek voor alle visuele modellen: als plaatje bij de vraag én bij de uitleg. */
export function ModelView({ model, size = 'uitleg' }: Props) {
  const big = size === 'vraag';
  switch (model.type) {
    case 'array':
      return <ArrayModel rows={model.rows} cols={model.cols} split={model.split} cell={model.rows * model.cols > 60 ? 16 : 22} />;
    case 'groups':
      return <ArrayModel rows={model.groups} cols={model.size} cell={model.groups * model.size > 60 ? 14 : 20} labels={false} />;
    case 'fraction':
      return <FractionFig parts={model.parts} filled={model.filled} shape={model.shape ?? 'donut'} wholes={model.wholes ?? 0} big={big} />;
    case 'bars':
      return <Bars items={model.items} big={big} />;
    case 'numberline':
      return <NumberLine m={model} big={big} />;
    case 'hundred':
      return <Hundred filled={model.filled} big={big} />;
    case 'clock':
      return <Clock h={model.h} m={model.m} big={big} />;
    case 'table':
      return <RatioTable head={model.head} rows={model.rows} />;
    case 'column':
      return <Column op={model.op} lines={model.lines} result={model.result} big={big} />;
    case 'area':
      return <Area a={model.a} b={model.b} />;
    case 'place':
      return <PlaceChart value={model.value} cols={model.cols} />;
    case 'stairs':
      return <Stairs units={model.units} from={model.from} to={model.to} />;
    case 'rect':
      return <Rect w={model.w} h={model.h} unit={model.unit} grid={model.grid} big={big} />;
    case 'division':
      return <Division dividend={model.dividend} divisor={model.divisor} steps={model.steps} />;
    case 'coins':
      return <Coins cents={model.cents} />;
  }
}

// ── Breuken ─────────────────────────────────────────────────

function FractionFig({ parts, filled, shape, wholes, big }: { parts: number; filled: number; shape: 'donut' | 'bar'; wholes: number; big: boolean }) {
  const extraWholes = Math.floor(filled / parts);
  const rest = filled % parts;
  const totalWholes = wholes + extraWholes;
  const items = [...Array.from({ length: totalWholes }, () => parts), ...(rest > 0 || totalWholes === 0 ? [rest] : [])];
  if (shape === 'bar') {
    const w = big ? 420 : 300;
    const h = big ? 54 : 36;
    return (
      <div className="fig-stack" role="img" aria-label={`${filled} van de ${parts} stukken gekleurd`}>
        {items.map((f, k) => (
          <svg key={k} viewBox={`-2 -2 ${w + 4} ${h + 4}`} width={w} className="fig">
            {Array.from({ length: parts }, (_, i) => (
              <rect key={i} x={(i * w) / parts} y={0} width={w / parts} height={h} fill={i < f ? HONING : '#fff'} stroke={LINE} strokeWidth="2" rx={i === 0 || i === parts - 1 ? 6 : 0} />
            ))}
          </svg>
        ))}
      </div>
    );
  }
  const r = big ? 92 : 62;
  return (
    <div className="fig-row" role="img" aria-label={`${filled} van de ${parts} stukken gekleurd`}>
      {items.map((f, k) => (
        <svg key={k} viewBox={`${-r - 4} ${-r - 4} ${2 * r + 8} ${2 * r + 8}`} width={2 * r + 8} className="fig">
          {Array.from({ length: parts }, (_, i) => {
            const a0 = (i / parts) * 2 * Math.PI - Math.PI / 2;
            const a1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
            const ri = r * 0.38;
            const large = a1 - a0 > Math.PI ? 1 : 0;
            const p = (rad: number, a: number) => `${(rad * Math.cos(a)).toFixed(2)} ${(rad * Math.sin(a)).toFixed(2)}`;
            const d = parts === 1
              ? `M ${p(r, 0)} A ${r} ${r} 0 1 1 ${p(r, Math.PI)} A ${r} ${r} 0 1 1 ${p(r, 0)} Z`
              : `M ${p(ri, a0)} L ${p(r, a0)} A ${r} ${r} 0 ${large} 1 ${p(r, a1)} L ${p(ri, a1)} A ${ri} ${ri} 0 ${large} 0 ${p(ri, a0)} Z`;
            return <path key={i} d={d} fill={i < f ? GLAZUUR : '#F3D9A4'} stroke="#fff" strokeWidth="3" />;
          })}
          <circle r={r * 0.38} fill="var(--kaart, #fff)" stroke="#E2BE77" strokeWidth="2" />
        </svg>
      ))}
    </div>
  );
}

function Bars({ items, big }: { items: { n: number; d: number }[]; big: boolean }) {
  const w = big ? 420 : 300;
  const h = big ? 40 : 30;
  return (
    <div className="fig-stack" role="img" aria-label="breukstroken">
      {items.map((it, k) => (
        <div key={k} className="bar-row">
          <svg viewBox={`-2 -2 ${w + 4} ${h + 4}`} width={w} className="fig">
            {Array.from({ length: it.d }, (_, i) => (
              <rect key={i} x={(i * w) / it.d} y={0} width={w / it.d} height={h} fill={i < it.n ? (k % 2 ? GLAZUUR : HONING) : '#fff'} stroke={LINE} strokeWidth="1.6" />
            ))}
          </svg>
          <span className="bar-label">{it.n}/{it.d}</span>
        </div>
      ))}
    </div>
  );
}

// ── Getallenlijn ────────────────────────────────────────────

function NumberLine({ m, big }: { m: Extract<Model, { type: 'numberline' }>; big: boolean }) {
  const W = big ? 620 : 440;
  const pad = 36;
  const y = 64;
  const span = m.max - m.min || 1;
  const X = (v: number) => pad + ((v - m.min) / span) * (W - 2 * pad);
  const nTicks = m.step > 0 ? Math.round(span / m.step) : 0;
  const ticks = nTicks > 0 && nTicks <= 120 ? Array.from({ length: nTicks + 1 }, (_, i) => m.min + i * m.step) : [];
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b));
  const labelEvery = m.labelEvery ?? 0;
  const isLabel = (v: number) => labelEvery > 0 && near(Math.round((v - m.min) / labelEvery) * labelEvery + m.min, v);
  const fmtV = (v: number) => (m.fracDen ? (near(v, Math.round(v)) ? String(Math.round(v)) : '') : m.decimals ? String(Math.round(v * 10 ** m.decimals) / 10 ** m.decimals).replace('.', ',') : fmt(v));
  const jumps = m.step === 0 ? m.marks.filter((mk) => !mk.arrow).sort((a, b) => a.v - b.v) : [];
  return (
    <svg viewBox={`0 0 ${W} 110`} width={W} className="fig numberline" role="img" aria-label="getallenlijn">
      <line x1={pad - 12} x2={W - pad + 12} y1={y} y2={y} stroke={LINE} strokeWidth="3" strokeLinecap="round" />
      {ticks.map((v, i) => {
        const major = isLabel(v) || i === 0 || i === ticks.length - 1;
        const half = !major && nTicks % 2 === 0 && i === nTicks / 2;
        return <line key={i} x1={X(v)} x2={X(v)} y1={y - (major ? 14 : half ? 11 : 7)} y2={y + (major ? 14 : half ? 11 : 7)} stroke={LINE} strokeWidth={major ? 2.6 : 1.6} />;
      })}
      {ticks.filter((v) => isLabel(v) && !m.marks.some((mk) => mk.label && near(mk.v, v))).map((v, i) => (
        <text key={`l${i}`} x={X(v)} y={y + 36} textAnchor="middle" className="nl-label">{fmtV(v)}</text>
      ))}
      {jumps.slice(1).map((mk, i) => {
        const a = X(jumps[i].v);
        const b = X(mk.v);
        const mid = (a + b) / 2;
        return (
          <g key={`j${i}`}>
            <path d={`M ${a} ${y - 6} Q ${mid} ${y - 52} ${b} ${y - 6}`} fill="none" stroke={HONING} strokeWidth="3" />
            <text x={mid} y={y - 40} textAnchor="middle" className="nl-jump">{fmt(Math.abs(mk.v - jumps[i].v))}</text>
          </g>
        );
      })}
      {m.marks.map((mk, i) =>
        mk.arrow ? (
          <g key={`m${i}`} transform={`translate(${X(mk.v)} ${y - 18})`}>
            <path d="M 0 0 L -11 -20 L -4 -20 L -4 -38 L 4 -38 L 4 -20 L 11 -20 Z" fill={GLAZUUR} stroke="#9B3B57" strokeWidth="1.5" strokeLinejoin="round" />
            {mk.label && <text y={-44} textAnchor="middle" className="nl-label nl-strong">{mk.label}</text>}
          </g>
        ) : (
          <g key={`m${i}`}>
            {m.step === 0 && <circle cx={X(mk.v)} cy={y} r="6" fill={HONING} stroke={LINE} strokeWidth="1.5" />}
            {mk.label && <text x={X(mk.v)} y={y + 36} textAnchor="middle" className="nl-label nl-strong">{mk.label}</text>}
          </g>
        ),
      )}
    </svg>
  );
}

// ── Honderdveld ─────────────────────────────────────────────

function Hundred({ filled, big }: { filled: number; big: boolean }) {
  const c = big ? 22 : 15;
  const g = 2;
  const s = 10 * (c + g);
  return (
    <svg viewBox={`-2 -2 ${s + 4} ${s + 4}`} width={s + 4} className="fig" role="img" aria-label={`honderdveld, ${filled} hokjes gekleurd`}>
      {Array.from({ length: 100 }, (_, i) => {
        const r = Math.floor(i / 10);
        const k = i % 10;
        return <rect key={i} x={k * (c + g)} y={r * (c + g)} width={c} height={c} rx={3} fill={i < filled ? HONING : '#fff'} stroke={SOFT} strokeWidth="1.4" />;
      })}
    </svg>
  );
}

// ── Klok ────────────────────────────────────────────────────

function Clock({ h, m, big }: { h: number; m: number; big: boolean }) {
  const R = big ? 120 : 80;
  const hourA = (((h % 12) + m / 60) / 12) * 2 * Math.PI - Math.PI / 2;
  const minA = (m / 60) * 2 * Math.PI - Math.PI / 2;
  return (
    <svg viewBox={`${-R - 6} ${-R - 6} ${2 * R + 12} ${2 * R + 12}`} width={2 * R + 12} className="fig clock" role="img" aria-label="klok">
      <circle r={R} fill="#fff" stroke="var(--inkt, #2D2346)" strokeWidth={big ? 6 : 4} />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * 2 * Math.PI;
        const major = i % 5 === 0;
        const r1 = R - (major ? 14 : 7);
        return <line key={i} x1={Math.sin(a) * r1} y1={-Math.cos(a) * r1} x2={Math.sin(a) * (R - 3)} y2={-Math.cos(a) * (R - 3)} stroke={LINE} strokeWidth={major ? 3 : 1.2} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n / 12) * 2 * Math.PI;
        return <text key={n} x={Math.sin(a) * (R - 32)} y={-Math.cos(a) * (R - 32) + (big ? 9 : 6)} textAnchor="middle" className={big ? 'clock-num' : 'clock-num-s'}>{n}</text>;
      })}
      <line x1="0" y1="0" x2={Math.cos(hourA) * R * 0.5} y2={Math.sin(hourA) * R * 0.5} stroke="var(--inkt, #2D2346)" strokeWidth={big ? 9 : 6} strokeLinecap="round" />
      <line x1="0" y1="0" x2={Math.cos(minA) * R * 0.8} y2={Math.sin(minA) * R * 0.8} stroke={GLAZUUR} strokeWidth={big ? 6 : 4} strokeLinecap="round" />
      <circle r={big ? 8 : 5} fill="var(--inkt, #2D2346)" />
    </svg>
  );
}

// ── Tabellen en schema's ────────────────────────────────────

function RatioTable({ head, rows }: { head?: string[]; rows: (string | null)[][] }) {
  return (
    <table className="fig-table" aria-label="verhoudingstabel">
      <tbody>
        {rows.map((row, r) => (
          <tr key={r}>
            {head && <th>{head[r]}</th>}
            {row.map((c, i) => (
              <td key={i} className={c === null ? 'is-ask' : ''}>{c === null ? '?' : /^\d+$/.test(c) ? fmt(Number(c)) : c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Column({ op, lines, result, big }: { op: string; lines: string[]; result: string; big: boolean }) {
  const width = Math.max(...lines.map((l) => l.length), result.length) + 1;
  return (
    <div className={`fig-column ${big ? 'is-big' : ''}`} aria-label="onder elkaar">
      {lines.map((l, i) => (
        <div key={i} className="col-line">
          <span className="col-op">{i === lines.length - 1 ? op : ''}</span>
          <span className="col-num" style={{ minWidth: `${width}ch` }}>{l}</span>
        </div>
      ))}
      <div className="col-rule" />
      <div className="col-line">
        <span className="col-op" />
        <span className="col-num col-result" style={{ minWidth: `${width}ch` }}>{result || ' '}</span>
      </div>
    </div>
  );
}

function Area({ a, b }: { a: number[]; b: number[] }) {
  const tot = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  const W = 360;
  const H = a.length > 1 ? 200 : 110;
  const bw = b.map((x) => Math.max(70, (x / tot(b)) * W));
  const ah = a.map((x) => Math.max(56, (x / tot(a)) * H));
  const sw = bw.reduce((s, x) => s + x, 0);
  const sh = ah.reduce((s, x) => s + x, 0);
  let yy = 0;
  return (
    <svg viewBox={`-50 -30 ${sw + 60} ${sh + 40}`} width={Math.min(460, sw + 60)} className="fig" role="img" aria-label="rechthoekmodel">
      {b.map((x, j) => {
        const x0 = bw.slice(0, j).reduce((s, v) => s + v, 0);
        return <text key={`b${j}`} x={x0 + bw[j] / 2} y={-10} textAnchor="middle" className="nl-label nl-strong">{fmt(x)}</text>;
      })}
      {a.map((y, i) => {
        const y0 = yy;
        yy += ah[i];
        return (
          <g key={i}>
            <text x={-12} y={y0 + ah[i] / 2 + 6} textAnchor="end" className="nl-label nl-strong">{fmt(y)}</text>
            {b.map((x, j) => {
              const x0 = bw.slice(0, j).reduce((s, v) => s + v, 0);
              return (
                <g key={j}>
                  <rect x={x0} y={y0} width={bw[j]} height={ah[i]} fill={(i + j) % 2 ? 'var(--glazuur-l, #F8D3DE)' : 'var(--honing-l, #FCE7B4)'} stroke={LINE} strokeWidth="2" />
                  <text x={x0 + bw[j] / 2} y={y0 + ah[i] / 2 + 6} textAnchor="middle" className="nl-label">{fmt(x * y)}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function PlaceChart({ value, cols }: { value: string; cols: string[] }) {
  // value zonder punten; met komma voor kommagetallen
  const hasComma = cols.includes(',');
  let cells: string[];
  if (hasComma) {
    const [int, dec = ''] = value.split(',');
    const ci = cols.indexOf(',');
    const left = int.padStart(ci, ' ').slice(-ci).split('');
    const right = dec.padEnd(cols.length - ci - 1, ' ').slice(0, cols.length - ci - 1).split('');
    cells = [...left, ',', ...right];
  } else cells = value.padStart(cols.length, ' ').slice(-cols.length).split('');
  const abbr = (c: string) => ({ eenheden: 'E', tientallen: 'T', honderdtallen: 'H', duizendtallen: 'D', tienduizendtallen: 'TD', honderdduizendtallen: 'HD' } as Record<string, string>)[c] ?? c;
  return (
    <table className="fig-table fig-place" aria-label="plaatswaarde">
      <thead>
        <tr>{cols.map((c, i) => <th key={i} title={c}>{c === ',' ? '' : abbr(c)}</th>)}</tr>
      </thead>
      <tbody>
        <tr>{cells.map((c, i) => <td key={i} className={c === ',' ? 'is-comma' : ''}>{c.trim()}</td>)}</tr>
      </tbody>
    </table>
  );
}

function Stairs({ units, from, to }: { units: string[]; from: string; to: string }) {
  const i0 = units.indexOf(from);
  const i1 = units.indexOf(to);
  const lo = Math.min(i0, i1);
  const hi = Math.max(i0, i1);
  const step = 52;
  const rise = 22;
  const W = units.length * step + 20;
  const H = units.length * rise + 50;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} className="fig" role="img" aria-label={`metriek trapje van ${from} naar ${to}`}>
      {units.map((u, i) => {
        const x = 10 + i * step;
        const y = 16 + i * rise;
        const on = i >= lo && i <= hi;
        const end = i === i0 || i === i1;
        return (
          <g key={u}>
            <rect x={x} y={y} width={step} height={H - y - 6} fill={on ? (end ? HONING : 'var(--honing-l, #FCE7B4)') : '#fff'} stroke={LINE} strokeWidth="1.6" />
            <text x={x + step / 2} y={y + 18} textAnchor="middle" className="nl-label nl-strong">{u}</text>
          </g>
        );
      })}
      <text x={W - 8} y={12} textAnchor="end" className="nl-jump">{i1 > i0 ? `omlaag: × 10 per tree` : `omhoog: : 10 per tree`}</text>
    </svg>
  );
}

function Rect({ w, h, unit, grid, big }: { w: number; h: number; unit: string; grid?: boolean; big: boolean }) {
  const maxW = big ? 380 : 260;
  const c = Math.min(maxW / w, (big ? 220 : 150) / h, 40);
  const W = w * c;
  const H = h * c;
  return (
    <svg viewBox={`-50 -34 ${W + 70} ${H + 60}`} width={W + 70} className="fig" role="img" aria-label={`rechthoek ${w} bij ${h} ${unit}`}>
      <rect x={0} y={0} width={W} height={H} fill="var(--honing-l, #FCE7B4)" stroke="var(--inkt, #2D2346)" strokeWidth="3" />
      {grid && Array.from({ length: w - 1 }, (_, i) => <line key={`v${i}`} x1={(i + 1) * c} x2={(i + 1) * c} y1={0} y2={H} stroke={SOFT} strokeWidth="1.5" />)}
      {grid && Array.from({ length: h - 1 }, (_, i) => <line key={`h${i}`} y1={(i + 1) * c} y2={(i + 1) * c} x1={0} x2={W} stroke={SOFT} strokeWidth="1.5" />)}
      <text x={W / 2} y={-12} textAnchor="middle" className="nl-label nl-strong">{w} {unit}</text>
      <text x={-12} y={H / 2 + 6} textAnchor="end" className="nl-label nl-strong">{h} {unit}</text>
    </svg>
  );
}

function Division({ dividend, divisor, steps }: { dividend: number; divisor: number; steps: { take: number; times: number; rest: number }[] }) {
  return (
    <table className="fig-table fig-division" aria-label="happen">
      <tbody>
        <tr><td className="div-num">{fmt(dividend)}</td><td className="div-note">: {divisor}</td></tr>
        {steps.map((s, i) => (
          <tr key={i}>
            <td className="div-num">− {fmt(s.take)}<br /><span className="div-rest">{fmt(s.rest)}</span></td>
            <td className="div-note">{fmt(s.times)} × {divisor}</td>
          </tr>
        ))}
        <tr><td className="div-num" /><td className="div-note div-total">samen {fmt(steps.reduce((x, s) => x + s.times, 0))}</td></tr>
      </tbody>
    </table>
  );
}

function Coins({ cents }: { cents: number[] }) {
  return (
    <div className="fig-coins" role="img" aria-label="munten">
      {cents.map((c, i) => (
        <span key={i} className={`coin coin-${c >= 100 ? 'euro' : c >= 10 ? 'goud' : 'koper'}`}>
          <span>{c >= 100 ? `€${c / 100}` : c}</span>
          {c < 100 && <small>cent</small>}
        </span>
      ))}
    </div>
  );
}
