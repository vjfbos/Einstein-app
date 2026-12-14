import type { Rng } from '../../lib/rng';
import type { Generator } from '../types';
import { factKey } from './tables';
import { NAMES, fmt, makeGen, nearInts, splitPlaces } from './util';
import { numberWords } from './numbers';

// ── T5 Deeltafels ────────────────────────────────────────────────

export const deeltafels: Generator = makeGen('T5', (level, rng) => {
  const tables = level === 1 ? [2, 5, 10] : level === 2 ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9];
  const a = rng.pick(tables);
  const b = level >= 5 ? rng.int(2, 9) : rng.int(level === 1 ? 1 : 2, 10);
  const p = a * b;
  const missingDivisor = level >= 4 && rng.next() < 0.35;
  const tags = [`feit:${factKey(a, b)}`, `tafel:${a}`, 'vorm:deel'];
  if (missingDivisor) {
    return {
      key: `dm:${p}:${a}`,
      text: `${p} : ? = ${b}`,
      answer: a,
      label: `${p} : … = ${b}`,
      tags,
      model: { type: 'array', rows: b, cols: a },
      hint: `Door welk getal deel je ${p} om ${b} te krijgen? Denk aan de keersom ${b} × ? = ${p}.`,
      steps: [`${b} × ${a} = ${p}`, `dus ${p} : ${a} = ${b}`],
      distractors: nearInts(a, [b, a + 1, a - 1]),
    };
  }
  return {
    key: `d:${p}:${a}`,
    text: `${p} : ${a} = ?`,
    answer: b,
    label: `${p} : ${a}`,
    tags,
    model: { type: 'array', rows: b, cols: a },
    hint: `Delen is de keersom omgekeerd. Hoeveel keer ${a} is ${p}?`,
    steps: [`? × ${a} = ${p}`, `${b} × ${a} = ${p}`, `dus ${p} : ${a} = ${b}`],
    distractors: nearInts(b, [b + 1, b - 1, a, p - a].filter((x) => x > 0)),
  };
});

// ── O1 Hoofdrekenen + en − tot 1000 ───────────────────────────────

export const hoofdrekenen: Generator = makeGen('O1', (level, rng) => {
  const plus = rng.next() < 0.5;
  let a: number;
  let b: number;
  if (level === 1) {
    a = rng.int(2, 9) * 10 + rng.int(1, 5);
    b = rng.int(1, 9 - (a % 10));
    if (!plus) {
      a = rng.int(2, 9) * 10 + rng.int(5, 9);
      b = rng.int(1, a % 10);
    }
  } else if (level === 2) {
    a = rng.int(2, 8) * 10 + rng.int(4, 9);
    b = rng.int(10 - (a % 10), 9);
    if (!plus) {
      a = rng.int(3, 9) * 10 + rng.int(0, 5);
      b = rng.int((a % 10) + 1, 9);
    }
  } else if (level === 3) {
    a = rng.int(25, 69);
    b = rng.int(12, 99 - a);
    if (!plus) {
      a = rng.int(51, 98);
      b = rng.int(12, a - 10);
    }
  } else if (level === 4) {
    a = rng.int(120, 880);
    b = rng.pick([rng.int(2, 9) * 10, rng.int(12, 89)]);
    if (plus && a + b > 999) a = 999 - b;
  } else {
    const comp = rng.next() < 0.35;
    a = comp ? rng.int(2, 8) * 100 - rng.pick([1, 2]) : rng.int(150, 700);
    b = rng.int(120, 450);
    if (plus && a + b > 999) b = 999 - a;
    if (!plus && b > a) [a, b] = [b, a];
  }
  const ans = plus ? a + b : a - b;
  const op = plus ? '+' : '−';
  const steps = plusMinSteps(a, b, plus);
  const aanvullen = level >= 3 && rng.next() < 0.2;
  if (aanvullen) {
    return {
      key: `o1a:${a}${op}${b}`,
      text: plus ? `${a} + ? = ${ans}` : `${a} − ? = ${ans}`,
      answer: b,
      label: plus ? `${a} + … = ${ans}` : `${a} − … = ${ans}`,
      tags: ['vorm:aanvullen'],
      model: { type: 'numberline', min: Math.min(a, ans), max: Math.max(a, ans), step: 0, marks: [{ v: a, label: fmt(a) }, { v: ans, label: fmt(ans) }] },
      hint: plus ? `Spring van ${a} naar ${ans}. Eerst naar een mooi rond getal.` : `Hoeveel moet je van ${a} afhalen om op ${ans} te komen?`,
      steps: plus ? [`van ${a} naar ${ans} is ${b}`] : [`${a} − ${ans} = ${b}`],
      distractors: nearInts(b, [b + 10, b - 10, ans]),
    };
  }
  const near = plus ? [ans - 10, ans + 10, ans - 1, ans + 1, ans + 100] : [ans + 10, ans - 10, ans + 1, ans - 1, a + b];
  return {
    key: `o1:${a}${op}${b}`,
    text: `${a} ${op} ${b} = ?`,
    answer: ans,
    label: `${a} ${op} ${b}`,
    tags: [plus ? 'vorm:plus' : 'vorm:min'],
    model: jumpLine(a, steps.jumps, plus),
    hint: steps.hint,
    steps: steps.text,
    distractors: near,
  };
});

/** Splitsen/rijgen: eerst de honderdtallen, dan tientallen, dan eenheden erbij of eraf. Compenseren bij 98/99. */
function plusMinSteps(a: number, b: number, plus: boolean): { hint: string; text: string[]; jumps: number[] } {
  const op = plus ? '+' : '−';
  const r = Math.ceil(a / 100) * 100;
  if (r - a > 0 && r - a <= 2 && a > 100 && plus) {
    const d = r - a;
    return {
      hint: `${a} is bijna ${r}. Reken ${r} + ${b} en haal er daarna ${d} af.`,
      text: [`${r} + ${b} = ${r + b}`, `${r + b} − ${d} = ${r + b - d}`],
      jumps: [b],
    };
  }
  const parts = splitPlaces(b);
  const text: string[] = [];
  let cur = a;
  for (const p of parts) {
    const next = plus ? cur + p : cur - p;
    text.push(`${cur} ${op} ${p} = ${next}`);
    cur = next;
  }
  const hint = parts.length > 1
    ? `Splits ${b} in ${parts.join(' en ')}. Doe eerst ${op} ${parts[0]}, dan de rest.`
    : plus
      ? `Ga eerst naar het volgende tiental en tel dan de rest erbij.`
      : `Ga eerst terug naar het tiental en haal dan de rest eraf.`;
  if (parts.length === 1 && b < 10) {
    const toTen = plus ? 10 - (a % 10) : a % 10;
    if (toTen > 0 && toTen < b) {
      const mid = plus ? a + toTen : a - toTen;
      return { hint, text: [`${a} ${op} ${toTen} = ${mid}`, `${mid} ${op} ${b - toTen} = ${plus ? mid + b - toTen : mid - (b - toTen)}`], jumps: [toTen, b - toTen] };
    }
  }
  return { hint, text, jumps: parts };
}

function jumpLine(a: number, jumps: number[], plus: boolean) {
  const marks = [{ v: a, label: fmt(a) }];
  let cur = a;
  for (const j of jumps) {
    cur = plus ? cur + j : cur - j;
    marks.push({ v: cur, label: fmt(cur) });
  }
  return { type: 'numberline' as const, min: Math.min(a, cur), max: Math.max(a, cur), step: 0, marks };
}

// ── O2 Kolomsgewijs optellen en aftrekken ────────────────────────

function digitsNoCarry(a: number, b: number): number {
  const sa = String(a), sb = String(b).padStart(sa.length, '0');
  return Number(sa.split('').map((d, i) => (Number(d) + Number(sb[i])) % 10).join(''));
}
function digitsSmallFromLarge(a: number, b: number): number {
  const sa = String(a), sb = String(b).padStart(sa.length, '0');
  return Number(sa.split('').map((d, i) => Math.abs(Number(d) - Number(sb[i]))).join(''));
}

export const kolomPlusMin: Generator = makeGen('O2', (level, rng) => {
  const digits = level <= 2 ? 3 : level === 3 ? 4 : level === 4 ? 5 : 6;
  const plus = level === 1 ? true : level === 2 ? false : rng.next() < 0.5;
  const lo = 10 ** (digits - 1);
  let a = rng.int(lo * 2, lo * 10 - 1);
  let b = rng.int(lo, a - 1);
  if (plus) {
    a = rng.int(lo, lo * 6);
    b = rng.int(lo, lo * 10 - 1 - a > lo ? lo * 10 - 1 - a : lo * 3);
  } else if (level === 5 && rng.next() < 0.5) {
    a = rng.int(2, 9) * lo + rng.int(1, 9); // lenen over nullen: 400.003 − …
  }
  if (!plus && b >= a) b = Math.floor(a / 2);
  const ans = plus ? a + b : a - b;
  const op = plus ? '+' : '−';
  const err = plus ? digitsNoCarry(a, b) : digitsSmallFromLarge(a, b);
  return {
    key: `o2:${a}${op}${b}`,
    text: `${fmt(a)} ${op} ${fmt(b)} = ?`,
    prompt: 'Reken onder elkaar uit.',
    figure: { type: 'column', op, lines: [fmt(a), fmt(b)], result: '' },
    model: { type: 'column', op, lines: [fmt(a), fmt(b)], result: fmt(ans) },
    answer: ans,
    tags: [plus ? 'vorm:plus' : 'vorm:min', 'kolom'],
    hint: plus
      ? 'Begin rechts bij de eenheden. Is het samen 10 of meer? Schrijf de eenheden op en onthoud de 1 boven de volgende kolom.'
      : 'Begin rechts. Is het bovenste cijfer te klein? Leen dan 1 van de kolom links ervan: daar wordt het 1 minder, hier 10 meer.',
    steps: columnSteps(a, b, plus),
    distractors: [err, ans + 10, ans - 10, ans + 100, ans - 100].filter((x) => x !== ans),
  };
});

function columnSteps(a: number, b: number, plus: boolean): string[] {
  const names = ['eenheden', 'tientallen', 'honderdtallen', 'duizendtallen', 'tienduizendtallen', 'honderdduizendtallen'];
  const sa = String(a).split('').reverse().map(Number);
  const sb = String(b).split('').reverse().map(Number);
  const out: string[] = [];
  let carry = 0;
  for (let i = 0; i < sa.length && out.length < 4; i++) {
    const x = sa[i] ?? 0;
    const y = sb[i] ?? 0;
    if (plus) {
      const s = x + y + carry;
      out.push(`${names[i]}: ${x} + ${y}${carry ? ' + 1' : ''} = ${s}${s >= 10 ? `, schrijf ${s % 10} en onthoud 1` : ''}`);
      carry = s >= 10 ? 1 : 0;
    } else {
      let top = x - carry;
      carry = 0;
      if (top < y) {
        out.push(`${names[i]}: ${top} − ${y} kan niet, leen: ${top + 10} − ${y} = ${top + 10 - y}`);
        carry = 1;
        top += 10;
      } else out.push(`${names[i]}: ${top} − ${y} = ${top - y}`);
    }
  }
  out.push(`antwoord: ${fmt(plus ? a + b : a - b)}`);
  return out;
}

// ── G1 Getallen tot 1.000.000 ───────────────────────────────────

const PLACE_NAMES = ['eenheden', 'tientallen', 'honderdtallen', 'duizendtallen', 'tienduizendtallen', 'honderdduizendtallen'];

export const groteGetallen: Generator = makeGen('G1', (level, rng) => {
  const max = level === 1 ? 9_999 : level === 2 ? 99_999 : 999_999;
  const min = level === 1 ? 1000 : level === 2 ? 10_000 : 100_000;
  let n = rng.int(min, max);
  // Mooie getallen met wat nullen erin (zoals in het echt)
  if (rng.next() < 0.5) n = Math.round(n / 100) * 100 + (rng.next() < 0.4 ? rng.int(0, 99) : 0);
  n = Math.min(max, Math.max(min, n));
  const s = String(n);
  const cols = PLACE_NAMES.slice(0, s.length).reverse();
  const type = rng.weighted(['waarde', 'cijfers', 'meer', ...(level >= 4 ? ['hoeveel'] : [])], (t) => (t === 'cijfers' ? 1.3 : 1));
  if (type === 'waarde') {
    const positions = s.split('').map((d, i) => ({ d: Number(d), i })).filter((x) => x.d > 0 && x.i < s.length - 1);
    const pos = positions.length ? rng.pick(positions) : { d: Number(s[0]), i: 0 };
    const place = s.length - 1 - pos.i;
    const val = pos.d * 10 ** place;
    const marked = s.split('').map((d, i) => (i === pos.i ? `[${d}]` : d)).join('');
    return {
      key: `g1w:${n}:${pos.i}`,
      text: `Hoeveel is de ${pos.d} waard in ${fmt(n)}?`,
      tokens: [{ t: 'text', v: `De ${pos.d} in` }, { t: 'num', v: fmtMarked(marked) }, { t: 'text', v: 'is' }, { t: 'blank' }],
      prompt: `Hoeveel is de ${pos.d} waard? Kijk naar de plaats.`,
      answer: val,
      figure: { type: 'place', value: s, cols },
      tags: ['vorm:plaatswaarde'],
      hint: `De ${pos.d} staat bij de ${PLACE_NAMES[place]}. Dan is hij ${pos.d} × ${fmt(10 ** place)} waard.`,
      steps: [`de ${pos.d} staat op de plek van de ${PLACE_NAMES[place]}`, `${pos.d} × ${fmt(10 ** place)} = ${fmt(val)}`],
      distractors: [val * 10, val / 10, pos.d, val * 100].filter((x) => Number.isInteger(x)),
    };
  }
  if (type === 'cijfers') {
    return {
      key: `g1c:${n}`,
      text: `Schrijf in cijfers: ${numberWords(n)}`,
      tokens: [{ t: 'blank' }],
      prompt: `Schrijf in cijfers: ${numberWords(n)}`,
      answer: n,
      tags: ['vorm:schrijven'],
      model: { type: 'place', value: s, cols },
      hint: 'Kijk eerst wat er vóór "duizend" staat. Dat zijn de duizendtallen. Daarna komen nog drie cijfers.',
      steps: [`${numberWords(Math.floor(n / 1000))} duizend = ${fmt(Math.floor(n / 1000) * 1000)}`, `${numberWords(n % 1000) || 'nul'} = ${n % 1000}`, `samen ${fmt(n)}`],
      distractors: [Number(String(Math.floor(n / 1000)) + String(n % 1000)), n + 1000, n * 10, Math.floor(n / 10)].filter((x) => x > 0),
    };
  }
  if (type === 'meer') {
    const stap = rng.pick(level === 1 ? [10, 100, 1000] : [100, 1000, 10_000]);
    const meer = rng.next() < 0.6;
    const ans = meer ? n + stap : n - stap;
    return {
      key: `g1m:${n}:${meer ? '+' : '-'}${stap}`,
      text: `Wat is ${fmt(stap)} ${meer ? 'meer' : 'minder'} dan ${fmt(n)}?`,
      tokens: [{ t: 'num', v: fmt(n) }, { t: 'op', v: meer ? '+' : '−' }, { t: 'num', v: fmt(stap) }, { t: 'op', v: '=' }, { t: 'blank' }],
      prompt: `Wat is ${fmt(stap)} ${meer ? 'meer' : 'minder'} dan ${fmt(n)}?`,
      answer: ans,
      figure: { type: 'place', value: s, cols },
      tags: ['vorm:sprong'],
      hint: `Alleen het cijfer bij de ${PLACE_NAMES[String(stap).length - 1]} verandert (tenzij het over de 9 heen gaat).`,
      steps: [`${fmt(n)} ${meer ? '+' : '−'} ${fmt(stap)} = ${fmt(ans)}`],
      distractors: [meer ? n + stap / 10 : n - stap / 10, meer ? n + stap * 10 : n - stap * 10, meer ? n - stap : n + stap],
    };
  }
  const hoeveel = Math.floor(n / 1000);
  return {
    key: `g1h:${n}`,
    text: `Hoeveel duizendtallen zitten er in ${fmt(n)}?`,
    tokens: [{ t: 'blank' }, { t: 'text', v: 'duizendtallen' }],
    prompt: `Hoeveel duizendtallen zitten er in ${fmt(n)}? (Alle, niet alleen het cijfer op die plek.)`,
    answer: hoeveel,
    figure: { type: 'place', value: s, cols },
    tags: ['vorm:hoeveel'],
    hint: 'Alles vanaf de duizendtallen naar links telt mee: streep de laatste drie cijfers weg.',
    steps: [`${fmt(n)} = ${fmt(hoeveel)} duizend en ${n % 1000}`, `dus ${fmt(hoeveel)} duizendtallen`],
    distractors: [Number(s[s.length - 4]), Math.floor(n / 100), Math.floor(n / 10000)],
  };
});

function fmtMarked(marked: string): string {
  // 4[7]3215 → 4[7]3.215 met punten op de goede plaats
  const plain = marked.replace(/[[\]]/g, '');
  const grouped = fmt(Number(plain));
  let out = '';
  let j = 0;
  for (const ch of grouped) {
    if (ch === '.') { out += '.'; continue; }
    if (marked[j] === '[') { out += `[${ch}]`; j += 3; } else { out += ch; j++; }
  }
  return out;
}

// ── G2 Getallenlijn en ordenen ──────────────────────────────────

export const getallenlijn: Generator = makeGen('G2', (level, rng) => {
  const compare = level >= 2 && rng.next() < 0.35;
  if (compare) {
    const big = level >= 4 ? rng.int(10_000, 999_999) : rng.int(1000, 99_999);
    const s = String(big);
    // Verschil op één plek, of omgewisselde cijfers
    const i = rng.int(1, s.length - 1);
    const other = Number(s.slice(0, i) + String((Number(s[i]) + rng.int(1, 8)) % 10) + s.slice(i + 1));
    const [x, y] = rng.next() < 0.5 ? [big, other] : [other, big];
    const ans = x > y ? '>' : x < y ? '<' : '=';
    return {
      key: `g2v:${x}:${y}`,
      text: `${fmt(x)} ? ${fmt(y)}`,
      tokens: [{ t: 'num', v: fmt(x) }, { t: 'blank' }, { t: 'num', v: fmt(y) }],
      prompt: 'Kies het goede teken.',
      kind: 'choice',
      choices: ['<', '=', '>'],
      answer: ans,
      tags: ['vorm:vergelijken'],
      hint: 'Vergelijk de cijfers van links naar rechts. Het eerste cijfer dat verschilt, beslist.',
      steps: [`${fmt(x)} is ${ans === '>' ? 'groter' : ans === '<' ? 'kleiner' : 'gelijk'} dan ${fmt(y)}`, `de bek van het teken wijst naar het grootste getal`],
    };
  }
  const cfg = [
    { min: 0, max: 100, step: 10, unit: 5 },
    { min: 0, max: 1000, step: 100, unit: 50 },
    { min: 1000 * rng.int(1, 8), max: 0, step: 100, unit: 50 },
    { min: 0, max: 10_000, step: 1000, unit: 250 },
    { min: 0, max: 100_000, step: 10_000, unit: 2500 },
  ][level - 1];
  const min = cfg.min;
  const max = cfg.max || min + 1000;
  const slots = (max - min) / cfg.unit;
  const v = min + cfg.unit * rng.int(1, slots - 1);
  const label = (n: number) => fmt(n);
  return {
    key: `g2l:${min}:${v}`,
    text: `Welk getal hoort bij de pijl?`,
    tokens: [{ t: 'blank' }],
    prompt: 'Welk getal hoort bij de pijl?',
    figure: { type: 'numberline', min, max, step: cfg.step, labelEvery: cfg.step * (level >= 3 ? 5 : 1), marks: [{ v: min, label: label(min) }, { v: max, label: label(max) }, { v, arrow: true }] },
    answer: v,
    tags: ['vorm:getallenlijn'],
    hint: `Eén grote streep is ${fmt(cfg.step)}. Tel vanaf het dichtstbijzijnde getal.`,
    steps: [`elke streep is ${fmt(cfg.step)}`, `de pijl staat bij ${fmt(v)}`],
    distractors: [v + cfg.step, v - cfg.step, v + cfg.unit, v - cfg.unit, v * 10].filter((x) => x >= 0),
  };
});

// ── G3 Afronden ─────────────────────────────────────────────────

const ROUND_NAMES: Record<number, string> = { 10: 'tientallen', 100: 'honderdtallen', 1000: 'duizendtallen', 10000: 'tienduizendtallen' };

export const afronden: Generator = makeGen('G3', (level, rng) => {
  const to = level === 1 ? 10 : level === 2 ? 100 : level === 3 ? 1000 : rng.pick([10, 100, 1000, 10000]);
  const max = to * (level >= 4 ? 100 : 50);
  let n = rng.int(to + 1, max);
  if (level === 5 && rng.next() < 0.5) n = Math.max(1, Math.round(n / (to * 10))) * to * 10 - rng.int(1, Math.floor(to / 2)); // net onder een groot rond getal
  if (n % to === 0) n += rng.int(1, to - 1);
  const down = Math.floor(n / to) * to;
  const up = down + to;
  const ans = n - down >= to / 2 ? up : down;
  return {
    key: `g3:${n}:${to}`,
    text: `Rond ${fmt(n)} af op ${ROUND_NAMES[to]}.`,
    tokens: [{ t: 'num', v: fmt(n) }, { t: 'op', v: '≈' }, { t: 'blank' }],
    prompt: `Rond ${fmt(n)} af op ${ROUND_NAMES[to]}.`,
    figure: { type: 'numberline', min: down, max: up, step: to / 10 >= 1 ? to / 10 : 1, labelEvery: to, marks: [{ v: down, label: fmt(down) }, { v: up, label: fmt(up) }, { v: n, arrow: true }] },
    answer: ans,
    tags: [`afronden:${to}`],
    hint: `Ligt ${fmt(n)} dichter bij ${fmt(down)} of bij ${fmt(up)}? Precies in het midden rond je naar boven af.`,
    steps: [`${fmt(n)} ligt tussen ${fmt(down)} en ${fmt(up)}`, `het midden is ${fmt(down + to / 2)}`, `${fmt(n)} ${ans === up ? 'is het midden of ligt erboven' : 'ligt eronder'}, dus ${fmt(ans)}`],
    distractors: [ans === up ? down : up, Math.round(n / (to / 10 || 1)) * (to / 10 || 1), Math.round(n / (to * 10)) * to * 10].filter((x) => x > 0),
  };
});

// ── G4 Schatten ─────────────────────────────────────────────────

export const schatten: Generator = makeGen('G4', (level, rng) => {
  if (level <= 2) {
    const to = level === 1 ? 10 : 100;
    const plus = rng.next() < 0.6;
    const a = rng.int(to * 2, to * (level === 1 ? 9 : 20)) + rng.int(1, to / 2 - 1);
    const b = rng.int(to, to * (level === 1 ? 5 : 9)) + rng.int(to / 2 + 1, to - 1);
    const ra = Math.round(a / to) * to;
    const rb = Math.round(b / to) * to;
    const x = plus ? a : Math.max(a, b);
    const y = plus ? b : Math.min(a, b);
    const rx = plus ? ra : Math.max(ra, rb);
    const ry = plus ? rb : Math.min(ra, rb);
    const ans = plus ? rx + ry : rx - ry;
    return {
      key: `g4:${x}${plus ? '+' : '-'}${y}`,
      text: `${fmt(x)} ${plus ? '+' : '−'} ${fmt(y)} ≈ ?`,
      prompt: `Schat: rond eerst beide getallen af op ${ROUND_NAMES[to]}.`,
      answer: ans,
      tags: ['vorm:schatten'],
      hint: `${fmt(x)} wordt ${fmt(rx)} en ${fmt(y)} wordt ${fmt(ry)}. Reken daarmee.`,
      steps: [`${fmt(x)} ≈ ${fmt(rx)}`, `${fmt(y)} ≈ ${fmt(ry)}`, `${fmt(rx)} ${plus ? '+' : '−'} ${fmt(ry)} = ${fmt(ans)}`],
      distractors: [plus ? x + y : x - y, ans + to, ans - to, ans * 10],
    };
  }
  // Grootte-orde kiezen bij × en :
  const times = level === 3 || rng.next() < 0.5;
  if (times) {
    const ra = rng.int(2, 9) * (level >= 5 ? 100 : 10);
    const rb = rng.int(2, 9) * 10;
    const a = ra + rng.pick([-2, -1, 1, 2, 3]);
    const b = rb + rng.pick([-1, 1, 2]);
    const est = ra * rb;
    const choices = [est / 10, est, est * 10].map((x) => fmt(x));
    return {
      key: `g4x:${a}x${b}`,
      text: `${a} × ${b} ≈ ?`,
      prompt: 'Ongeveer hoeveel is het? Kies.',
      kind: 'choice',
      choices,
      answer: fmt(est),
      tags: ['vorm:schatten-keer'],
      hint: `Rond af: ${a} is ongeveer ${ra} en ${b} is ongeveer ${rb}.`,
      steps: [`${a} ≈ ${ra}`, `${b} ≈ ${rb}`, `${ra} × ${rb} = ${fmt(est)}`],
    };
  }
  const d = rng.int(3, 9);
  const q = rng.int(2, 9) * (level >= 5 ? 100 : 10);
  const n = d * q + rng.int(-d + 1, d - 1);
  const est = q;
  return {
    key: `g4d:${n}:${d}`,
    text: `${fmt(n)} : ${d} ≈ ?`,
    prompt: 'Ongeveer hoeveel is het? Kies.',
    kind: 'choice',
    choices: [est / 10, est, est * 10].map((x) => fmt(x)),
    answer: fmt(est),
    tags: ['vorm:schatten-deel'],
    hint: `Zoek een handig getal dicht bij ${fmt(n)} dat goed deelbaar is door ${d}.`,
    steps: [`${fmt(n)} ≈ ${fmt(d * q)}`, `${fmt(d * q)} : ${d} = ${fmt(q)}`],
  };
});

// ── V1 ×10, ×100, ×1000 en rekenen met nullen ──────────────────

export const keerNullen: Generator = makeGen('V1', (level, rng) => {
  let a: number;
  let b: number;
  if (level === 1) {
    a = rng.int(2, 99);
    b = rng.pick([10, 100]);
  } else if (level === 2) {
    a = rng.int(2, 99);
    b = rng.pick([100, 1000]);
  } else if (level === 3) {
    a = rng.int(2, 9) * 10;
    b = rng.int(2, 9);
  } else if (level === 4) {
    a = rng.int(2, 9) * rng.pick([10, 100]);
    b = rng.int(2, 9) * 10;
  } else {
    a = rng.int(2, 9) * rng.pick([100, 1000]);
    b = rng.int(2, 9) * rng.pick([10, 100]);
  }
  if (rng.next() < 0.5) [a, b] = [b, a];
  const ans = a * b;
  const core = (n: number) => { let c = n; let z = 0; while (c % 10 === 0 && c >= 10) { c /= 10; z++; } return { c, z }; };
  const A = core(a), B = core(b);
  const zeros = A.z + B.z;
  const missing = level >= 4 && rng.next() < 0.25;
  const steps = [`${A.c} × ${B.c} = ${A.c * B.c}`, `er komen ${zeros} nullen bij: ${fmt(ans)}`];
  if (missing) {
    return {
      key: `v1m:${a}x${b}`,
      text: `${a} × ? = ${fmt(ans)}`,
      answer: b,
      label: `${a} × … = ${fmt(ans)}`,
      tags: ['vorm:ontbrekend'],
      hint: `Welk getal maal ${a} geeft ${fmt(ans)}? Kijk eerst naar het getal zonder nullen.`,
      steps: [`${a} × ${b} = ${fmt(ans)}`],
      distractors: [b * 10, b / 10, B.c].filter((x) => Number.isInteger(x) && x > 0),
    };
  }
  return {
    key: `v1:${a}x${b}`,
    text: `${fmt(a)} × ${fmt(b)} = ?`,
    answer: ans,
    label: `${fmt(a)} × ${fmt(b)}`,
    tags: [`nullen:${zeros}`],
    hint: `Reken eerst ${A.c} × ${B.c}. Tel daarna hoeveel nullen er samen in ${fmt(a)} en ${fmt(b)} zitten.`,
    steps,
    distractors: [ans * 10, ans / 10, A.c * B.c * 10 ** Math.max(0, zeros - 1), ans * 100].filter((x) => Number.isInteger(x) && x > 0),
  };
});

// ── V2 2-cijferig × 1-cijferig ─────────────────────────────────

export const keerSplitsen: Generator = makeGen('V2', (level, rng) => {
  const m = level <= 2 ? rng.int(2, 5) : rng.int(3, 9);
  const n = level === 1 ? rng.int(12, 19) : level <= 4 ? rng.int(21, 98) : rng.int(102, 389);
  const parts = splitPlaces(n);
  const prods = parts.map((p) => p * m);
  const ans = n * m;
  return {
    key: `v2:${m}x${n}`,
    text: `${m} × ${n} = ?`,
    answer: ans,
    label: `${m} × ${n}`,
    model: { type: 'area', a: [m], b: parts },
    tags: ['vorm:splitsen'],
    hint: `Splits ${n} in ${parts.join(' en ')}. Reken ${parts.map((p) => `${m} × ${p}`).join(' en ')}, en tel op.`,
    steps: [...parts.map((p, i) => `${m} × ${p} = ${prods[i]}`), `${prods.join(' + ')} = ${fmt(ans)}`],
    distractors: [prods[0], ans + m, ans - m, ans + 10, Number(prods.map(String).join('')) || ans + 100].filter((x) => x > 0 && x < 100000),
  };
});

// ── V3 2-cijferig × 2-cijferig ─────────────────────────────────

export const keerRechthoek: Generator = makeGen('V3', (level, rng) => {
  let a: number;
  let b: number;
  if (level === 1) { a = rng.int(11, 19); b = rng.int(11, 19); }
  else if (level === 2) { a = rng.int(21, 49); b = rng.int(11, 19); }
  else if (level === 3) { a = rng.int(21, 49); b = rng.int(21, 49); }
  else if (level === 4) { a = rng.int(21, 98); b = rng.int(21, 98); }
  else { a = rng.pick([19, 29, 39, 49, 59, 99, 98]); b = rng.int(12, 45); }
  const ans = a * b;
  const comp = level === 5 && a % 10 >= 8;
  if (comp) {
    const r = Math.ceil(a / 10) * 10;
    const d = r - a;
    return {
      key: `v3:${a}x${b}`,
      text: `${a} × ${b} = ?`,
      answer: ans,
      label: `${a} × ${b}`,
      model: { type: 'area', a: [r], b: [b] },
      tags: ['vorm:compenseren'],
      hint: `${a} is bijna ${r}. Reken ${r} × ${b} en haal er daarna ${d} × ${b} af.`,
      steps: [`${r} × ${b} = ${fmt(r * b)}`, `${d} × ${b} = ${d * b}`, `${fmt(r * b)} − ${d * b} = ${fmt(ans)}`],
      distractors: [r * b, ans + b, ans - b, ans + 10],
    };
  }
  const A = splitPlaces(a);
  const B = splitPlaces(b);
  const parts = A.flatMap((x) => B.map((y) => ({ x, y, p: x * y })));
  return {
    key: `v3:${a}x${b}`,
    text: `${a} × ${b} = ?`,
    answer: ans,
    label: `${a} × ${b}`,
    model: { type: 'area', a: A, b: B },
    tags: ['vorm:rechthoek'],
    hint: `Splits allebei: ${A.join(' + ')} en ${B.join(' + ')}. Maak de vier keersommen in het rechthoekmodel.`,
    steps: [...parts.map((q) => `${q.x} × ${q.y} = ${fmt(q.p)}`), `samen ${fmt(ans)}`],
    distractors: [A[0] * B[0] + (A[1] ?? 0) * (B[1] ?? 0), ans + 10, ans - 10, ans + 100, ans - a],
  };
});

// ── V4 Kolomsgewijs vermenigvuldigen ───────────────────────────

export const kolomKeer: Generator = makeGen('V4', (level, rng) => {
  const [a, b] =
    level === 1 ? [rng.int(112, 899), rng.int(3, 9)]
      : level === 2 ? [rng.int(1102, 8999), rng.int(3, 9)]
        : level === 3 ? [rng.int(23, 98), rng.int(13, 98)]
          : level === 4 ? [rng.int(123, 899), rng.int(13, 98)]
            : [rng.int(1203, 8999), rng.int(13, 98)];
  const ans = a * b;
  const bt = Math.floor(b / 10);
  const bu = b % 10;
  const steps = b < 10
    ? [`reken van rechts naar links: elk cijfer van ${fmt(a)} keer ${b}`, `onthoud steeds wat er boven de 9 uitkomt`, `${fmt(a)} × ${b} = ${fmt(ans)}`]
    : [`${fmt(a)} × ${bu} = ${fmt(a * bu)}`, `${fmt(a)} × ${bt * 10} = ${fmt(a * bt * 10)} (eerst een 0 neerzetten)`, `${fmt(a * bu)} + ${fmt(a * bt * 10)} = ${fmt(ans)}`];
  return {
    key: `v4:${a}x${b}`,
    text: `${fmt(a)} × ${b} = ?`,
    prompt: 'Reken onder elkaar uit.',
    figure: { type: 'column', op: '×', lines: [fmt(a), String(b)], result: '' },
    model: { type: 'column', op: '×', lines: [fmt(a), String(b)], result: fmt(ans) },
    answer: ans,
    tags: ['kolom'],
    hint: b < 10 ? 'Begin rechts. Schrijf de eenheden op en onthoud de tientallen voor de volgende stap.' : `Doe eerst × ${bu}, dan × ${bt * 10} (met een 0 vooraan in de tweede regel), en tel de twee regels op.`,
    steps,
    distractors: b < 10 ? [ans + 10 * b, ans - 10, ans + 100] : [a * bu + a * bt, ans + 100, ans - 10],
  };
});

// ── D1 Delen met rest ──────────────────────────────────────────

export const delenRest: Generator = makeGen('D1', (level, rng) => {
  const d = level === 1 ? rng.pick([2, 5, 10]) : level === 2 ? rng.pick([3, 4]) : rng.int(3, 9);
  const q = level >= 4 ? rng.int(4, 11) : rng.int(2, 9);
  const r = level === 5 && rng.next() < 0.2 ? 0 : rng.int(1, d - 1);
  const n = q * d + r;
  return {
    key: `d1:${n}:${d}`,
    text: `${n} : ${d} = ?`,
    kind: 'rest',
    answer: `${q}r${r}`,
    label: `${n} : ${d}`,
    model: { type: 'groups', groups: q, size: d },
    tags: [`tafel:${d}`, 'vorm:rest'],
    hint: `Welke keersom met ${d} komt het dichtst bij ${n} zonder erover te gaan? Wat blijft er over? Typ het antwoord, dan "rest", dan wat over is.`,
    steps: [`${q} × ${d} = ${q * d}`, `${n} − ${q * d} = ${r}`, `${n} : ${d} = ${q} rest ${r}`],
    distractors: [`${q}r${r + 1}`, `${q + 1}r${r}`, `${q - 1}r${r + d}`, `${q}r${d - r}`].filter((x) => !x.includes('-')),
  };
});

// ── D2 :10, :100 en delen met nullen ───────────────────────────

export const delenNullen: Generator = makeGen('D2', (level, rng) => {
  let n: number;
  let d: number;
  let ans: number;
  if (level <= 2) {
    d = level === 1 ? rng.pick([10, 100]) : rng.pick([100, 1000]);
    ans = rng.int(2, 99) * (level === 2 ? rng.pick([1, 10]) : 1);
    n = ans * d;
  } else {
    const t = rng.int(2, 9);
    const q = rng.int(2, 9);
    const dz = level >= 4 && rng.next() < 0.5 ? 10 : 1;
    const qz = level === 3 ? 10 : level === 4 ? rng.pick([10, 100]) : rng.pick([10, 100, 1000]);
    d = t * dz;
    ans = q * qz;
    n = d * ans;
  }
  const core = (x: number) => { let c = x; while (c % 10 === 0 && c >= 10) c /= 10; return c; };
  return {
    key: `d2:${n}:${d}`,
    text: `${fmt(n)} : ${fmt(d)} = ?`,
    answer: ans,
    label: `${fmt(n)} : ${fmt(d)}`,
    tags: ['vorm:nullen'],
    hint: d % 10 === 0 && core(d) === 1
      ? `Delen door ${fmt(d)}: er gaan ${String(d).length - 1} nullen af.`
      : `Denk aan de deeltafel: ${core(n)} : ${core(d)}. Zet daarna de nullen goed.`,
    steps: d % 10 === 0 && core(d) === 1
      ? [`${fmt(n)} : ${fmt(d)}: ${String(d).length - 1} nullen eraf`, `= ${fmt(ans)}`]
      : [`${fmt(n)} = ${fmt(ans)} × ${d}`, `want ${fmt(d)} × ${fmt(ans)} = ${fmt(n)}`],
    distractors: [ans * 10, ans / 10, core(ans)].filter((x) => Number.isInteger(x) && x > 0),
  };
});

// ── D3 Groot getal : 1-cijferig ────────────────────────────────

export const delenSplitsen: Generator = makeGen('D3', (level, rng) => {
  const d = level <= 2 ? rng.int(2, 4) : rng.int(3, 9);
  let q: number;
  if (level === 1) q = rng.int(11, 24);
  else if (level === 2) q = rng.pick([111, 121, 112, 211, 122, 212, 123, 231].filter((x) => x * d < 1000)) ?? 111;
  else if (level === 3) q = rng.int(12, 19);
  else if (level === 4) q = rng.int(21, 99);
  else q = rng.int(101, Math.floor(999 / d));
  const n = q * d;
  // Splits n in een handig veelvoud (10× of 100× de deler) en de rest
  const big = q >= 100 ? Math.floor(q / 100) * 100 : Math.floor(q / 10) * 10;
  const p1 = big * d;
  const p2 = n - p1;
  return {
    key: `d3:${n}:${d}`,
    text: `${fmt(n)} : ${d} = ?`,
    answer: q,
    label: `${fmt(n)} : ${d}`,
    tags: [`tafel:${d}`, 'vorm:splitsen'],
    hint: `Splits ${fmt(n)} in stukken die je makkelijk door ${d} kunt delen, bijvoorbeeld ${fmt(p1)} en ${p2}.`,
    steps: [`${fmt(p1)} : ${d} = ${big}`, `${p2} : ${d} = ${p2 / d}`, `${big} + ${p2 / d} = ${q}`],
    distractors: [q + 1, q - 1, q + 10, q - 10, big],
  };
});

// ── D4 Staartdeling (happen) ───────────────────────────────────

export function happen(n: number, d: number): { take: number; times: number; rest: number }[] {
  const out: { take: number; times: number; rest: number }[] = [];
  let rest = n;
  for (const m of [1000, 100, 10, 1]) {
    const times = Math.floor(rest / (d * m)) * m;
    if (times > 0) {
      rest -= times * d;
      out.push({ take: times * d, times, rest });
    }
  }
  return out;
}

export const staartdeling: Generator = makeGen('D4', (level, rng) => {
  const d = level <= 2 ? rng.int(3, 9) : rng.int(12, 35);
  const q = level === 1 ? rng.int(34, 199) : level === 2 ? rng.int(210, 999) : level === 3 ? rng.int(12, 39) : rng.int(41, 299);
  const r = level === 5 ? rng.int(1, d - 1) : 0;
  const n = q * d + r;
  const steps = happen(n, d);
  const kind = r ? 'rest' : 'int';
  return {
    key: `d4:${n}:${d}`,
    text: `${fmt(n)} : ${d} = ?`,
    prompt: r ? 'Reken uit met happen. Er blijft iets over: typ ook de rest.' : 'Reken uit met happen.',
    kind,
    answer: r ? `${q}r${r}` : q,
    model: { type: 'division', dividend: n, divisor: d, steps },
    tags: ['vorm:staartdeling'],
    hint: `Neem grote happen: hoeveel keer ${d} past er in ${fmt(n)}? Begin met 10× of 100× ${d}.`,
    steps: [...steps.map((s) => `${fmt(s.times)} × ${d} = ${fmt(s.take)}, over ${fmt(s.rest)}`), `${steps.map((s) => fmt(s.times)).join(' + ')} = ${fmt(q)}${r ? ` rest ${r}` : ''}`],
    distractors: r ? [`${q + 1}r${r}`, `${q}r${r + 1}`, `${q - 1}r${r}`] : [q + 1, q - 1, q + 10, q * 10],
  };
});

// ── D5 De rest in verhaalsommen ────────────────────────────────

interface RestStory { make(rng: Rng): { text: string; n: number; d: number; mode: 'op' | 'af' | 'rest'; unit?: string; why: string } }

const REST_STORIES: RestStory[] = [
  { make: (rng) => { const d = rng.pick([25, 30, 40, 50]); const n = d * rng.int(2, 6) + rng.int(1, d - 1); return { text: `Er gaan ${n} kinderen op schoolreis. In een bus passen ${d} kinderen. Hoeveel bussen zijn er nodig?`, n, d, mode: 'op', unit: 'bussen', why: 'de kinderen die over zijn moeten ook mee: één bus extra' }; } },
  { make: (rng) => { const d = rng.int(3, 9); const n = d * rng.int(3, 9) + rng.int(1, d - 1); return { text: `Je hebt € ${n}. Een kaartje voor het zwembad kost € ${d}. Hoeveel kaartjes kun je kopen?`, n, d, mode: 'af', unit: 'kaartjes', why: 'voor de rest kun je geen heel kaartje meer kopen' }; } },
  { make: (rng) => { const d = rng.pick([4, 6, 8, 12]); const n = d * rng.int(3, 12) + rng.int(1, d - 1); return { text: `Een imker vult potjes met honing. In een doos passen ${d} potjes. Er zijn ${n} potjes. Hoeveel dozen worden helemaal vol?`, n, d, mode: 'af', unit: 'dozen', why: 'de laatste doos is niet vol, die telt niet mee' }; } },
  { make: (rng) => { const d = rng.pick([6, 8, 10]); const n = d * rng.int(3, 9) + rng.int(1, d - 1); return { text: `Er moeten ${n} donuts in dozen van ${d}. Hoeveel dozen heb je nodig om alle donuts in te doen?`, n, d, mode: 'op', unit: 'dozen', why: 'ook de laatste donuts moeten in een doos' }; } },
  { make: (rng) => { const d = rng.int(3, 8); const n = d * rng.int(4, 12) + rng.int(1, d - 1); return { text: `${rng.pick(NAMES)} verdeelt ${n} stickers eerlijk over ${d} vrienden. Iedereen krijgt evenveel. Hoeveel stickers blijven er over?`, n, d, mode: 'rest', unit: 'stickers', why: 'wat overblijft is de rest' }; } },
  { make: (rng) => { const d = rng.pick([4, 5, 6]); const n = d * rng.int(4, 9) + rng.int(1, d - 1); return { text: `Op een bank passen ${d} kinderen. Hoeveel banken zijn er nodig voor ${n} kinderen?`, n, d, mode: 'op', unit: 'banken', why: 'iedereen wil zitten: één bank extra' }; } },
  { make: (rng) => { const d = rng.pick([12, 15, 20, 25]); const n = d * rng.int(2, 8) + rng.int(1, d - 1); return { text: `Een rol lint is ${n} cm lang. Voor één strik heb je ${d} cm nodig. Hoeveel strikken kun je maken?`, n, d, mode: 'af', unit: 'strikken', why: 'met het stukje dat over is kun je geen hele strik maken' }; } },
];

export const restVerhaal: Generator = makeGen('D5', (level, rng) => {
  const story = REST_STORIES[rng.int(0, level <= 2 ? 3 : REST_STORIES.length - 1)].make(rng);
  const { n, d, mode } = story;
  const q = Math.floor(n / d);
  const r = n % d;
  const ans = mode === 'op' ? q + 1 : mode === 'af' ? q : r;
  return {
    key: `d5:${story.text}`,
    text: story.text,
    tokens: [{ t: 'blank' }, { t: 'text', v: story.unit ?? '' }],
    prompt: story.text,
    answer: ans,
    tags: [`rest:${mode}`],
    hint: `Reken eerst ${n} : ${d}. Kijk dan goed: wat doe je met wat er over is?`,
    steps: [`${n} : ${d} = ${q} rest ${r}`, story.why, `antwoord: ${ans}`],
    distractors: [q, q + 1, r, q - 1].filter((x) => x > 0),
  };
});
