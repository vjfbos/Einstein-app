import type { Rng } from '../../lib/rng';
import type { Generator, Token } from '../types';
import { decStr, euro, gcd } from '../answers';
import { NAMES, fmt, makeGen, nearInts } from './util';

const F = (n: number, d: number): Token => ({ t: 'frac', n, d });
const op = (v: string): Token => ({ t: 'op', v });
const num = (v: number | string): Token => ({ t: 'num', v });
const blank: Token = { t: 'blank' };
const simplify = (n: number, d: number) => { const g = gcd(n, d); return { n: n / g, d: d / g }; };
const fs = (n: number, d: number) => `${n}/${d}`;

const DEN_NAME: Record<number, string> = { 2: 'halven', 3: 'derden', 4: 'kwarten', 5: 'vijfden', 6: 'zesden', 8: 'achtsten', 10: 'tienden', 12: 'twaalfden' };

// ── B1 Breukbegrip ─────────────────────────────────────────────

export const breukbegrip: Generator = makeGen('B1', (level, rng) => {
  const dens = level === 1 ? [2, 3, 4] : level === 2 ? [3, 4, 5, 6] : level === 3 ? [4, 5, 6, 8] : [6, 8, 10, 12];
  const d = rng.pick(dens);
  const n = rng.int(1, d - 1);
  const variant = level >= 3 ? rng.pick(['figuur', 'niet', 'verhaal']) : 'figuur';
  const shape = level >= 3 && rng.next() < 0.5 ? 'bar' : 'donut';
  if (variant === 'verhaal') {
    const name = rng.pick(NAMES);
    return {
      key: `b1v:${n}/${d}`,
      text: `${name} snijdt een taart in ${d} gelijke stukken en eet er ${n} op. Welk deel is op?`,
      tokens: [blank],
      prompt: `${name} snijdt een taart in ${d} gelijke stukken en eet er ${n} op. Welk deel van de taart is op?`,
      kind: 'frac',
      answer: fs(n, d),
      model: { type: 'fraction', parts: d, filled: n, shape: 'donut' },
      tags: [`noemer:${d}`],
      hint: 'De noemer (onder de streep) is in hoeveel stukken het geheel is verdeeld. De teller (boven) is hoeveel stukken je hebt.',
      steps: [`${d} stukken: noemer ${d}`, `${n} op: teller ${n}`, `${n}/${d}`],
      distractors: [fs(d, n), fs(d - n, d), fs(n, d + n)],
    };
  }
  const niet = variant === 'niet';
  const ans = niet ? d - n : n;
  return {
    key: `b1:${n}/${d}:${shape}:${niet ? 'n' : 'g'}`,
    text: niet ? `Welk deel is niet gekleurd?` : `Welk deel is gekleurd?`,
    tokens: [blank],
    prompt: niet ? 'Welk deel is níét gekleurd?' : shape === 'donut' ? 'Welk deel van de donut heeft glazuur?' : 'Welk deel van de strook is gekleurd?',
    figure: { type: 'fraction', parts: d, filled: n, shape },
    kind: 'frac',
    equivalent: true,
    answer: fs(ans, d),
    tags: [`noemer:${d}`],
    hint: `Tel eerst alle stukken: dat is de noemer. Tel dan de ${niet ? 'lege' : 'gekleurde'} stukken: dat is de teller. Typ teller / noemer.`,
    steps: [`${d} stukken in totaal`, `${ans} ${niet ? 'niet ' : ''}gekleurd`, `${ans}/${d}`],
    distractors: [fs(d, ans), fs(d - ans, d), fs(ans, d + 1)],
  };
});

// ── B2 Breuken vergelijken en op de getallenlijn ───────────────

export const breukenVergelijken: Generator = makeGen('B2', (level, rng) => {
  const type = level <= 2 ? 'vergelijk' : rng.pick(['vergelijk', 'lijn', ...(level >= 4 ? ['heel'] : [])]);
  if (type === 'lijn') {
    const d = rng.pick(level >= 4 ? [3, 4, 5, 6, 8] : [2, 4, 5, 10]);
    const max = level >= 4 ? 2 : 1;
    const n = rng.int(1, d * max - 1);
    return {
      key: `b2l:${n}/${d}`,
      text: 'Welke breuk hoort bij de pijl?',
      tokens: [blank],
      prompt: 'Welke breuk hoort bij de pijl?',
      figure: { type: 'numberline', min: 0, max, step: 1 / d, labelEvery: 1, fracDen: d, marks: [{ v: 0, label: '0' }, { v: max, label: String(max) }, ...(max === 2 ? [{ v: 1, label: '1' }] : []), { v: n / d, arrow: true }] },
      kind: 'frac',
      equivalent: true,
      answer: fs(n, d),
      tags: ['vorm:getallenlijn'],
      hint: `Tussen 0 en 1 zijn ${d} gelijke stapjes. Elk stapje is 1/${d}. Tel de stapjes tot de pijl.`,
      steps: [`elk stapje is 1/${d}`, `${n} stapjes`, `${n}/${d}`],
      distractors: [fs(n + 1, d), fs(n - 1 || n + 2, d), fs(n, d + 1)],
    };
  }
  if (type === 'heel') {
    const d = rng.pick([2, 3, 4, 5]);
    const w = rng.int(1, 3);
    const n = w * d + rng.int(1, d - 1);
    return {
      key: `b2h:${n}/${d}`,
      text: `Hoeveel hele zitten er in ${n}/${d}?`,
      tokens: [F(n, d), op('='), blank, { t: 'text', v: `hele en nog wat ${DEN_NAME[d] ?? ''}` }],
      prompt: `Hoeveel hele donuts kun je maken van ${n}/${d} donut?`,
      model: { type: 'fraction', parts: d, filled: n - w * d, shape: 'donut', wholes: w },
      answer: w,
      tags: ['vorm:gemengd'],
      hint: `${d}/${d} is één hele. Hoeveel keer ${d} past er in ${n}?`,
      steps: [`${d}/${d} = 1 hele`, `${n} : ${d} = ${w} rest ${n - w * d}`, `${w} hele en ${n - w * d}/${d}`],
      distractors: [w + 1, n - d, d],
    };
  }
  let a: { n: number; d: number };
  let b: { n: number; d: number };
  if (level === 1) {
    const d = rng.pick([4, 5, 6, 8, 10]);
    const x = rng.int(1, d - 1);
    let y = rng.int(1, d - 1);
    if (y === x) y = x === 1 ? 2 : x - 1;
    a = { n: x, d };
    b = { n: y, d };
  } else if (level === 2) {
    const n = rng.int(1, 3);
    const d1 = rng.int(n + 1, 8);
    let d2 = rng.int(n + 1, 10);
    if (d2 === d1) d2 = d1 + 1;
    a = { n, d: d1 };
    b = { n, d: d2 };
  } else {
    const pairs = [[1, 2, 2, 3], [3, 4, 2, 3], [2, 5, 1, 2], [3, 8, 1, 2], [5, 6, 3, 4], [2, 3, 3, 5], [4, 5, 3, 4], [1, 3, 2, 6], [3, 4, 6, 8], [5, 8, 2, 3], [7, 10, 3, 4], [2, 4, 1, 2]];
    const [p, q, r, s] = rng.pick(pairs);
    [a, b] = rng.next() < 0.5 ? [{ n: p, d: q }, { n: r, d: s }] : [{ n: r, d: s }, { n: p, d: q }];
  }
  const va = a.n / a.d;
  const vb = b.n / b.d;
  const ans = Math.abs(va - vb) < 1e-9 ? '=' : va > vb ? '>' : '<';
  const hint = a.d === b.d
    ? 'De stukken zijn even groot (zelfde noemer). Wie heeft meer stukken?'
    : a.n === b.n
      ? `Evenveel stukken, maar hoe groter de noemer, hoe kleiner elk stuk. 1/${Math.max(a.d, b.d)} is kleiner dan 1/${Math.min(a.d, b.d)}.`
      : 'Maak ze gelijknamig, of kijk hoe ver elke breuk van 1 hele af is.';
  const L = a.d * b.d / gcd(a.d, b.d);
  return {
    key: `b2v:${a.n}/${a.d}:${b.n}/${b.d}`,
    text: `${fs(a.n, a.d)} ? ${fs(b.n, b.d)}`,
    tokens: [F(a.n, a.d), blank, F(b.n, b.d)],
    prompt: 'Kies het goede teken.',
    kind: 'choice',
    choices: ['<', '=', '>'],
    answer: ans,
    model: { type: 'bars', items: [a, b] },
    tags: ['vorm:vergelijken', a.d === b.d ? 'zelfde-noemer' : a.n === b.n ? 'zelfde-teller' : 'ongelijknamig'],
    hint,
    steps: a.d === b.d || a.n === b.n
      ? [`${fs(a.n, a.d)} ${ans} ${fs(b.n, b.d)}`]
      : [`${fs(a.n, a.d)} = ${fs(a.n * L / a.d, L)}`, `${fs(b.n, b.d)} = ${fs(b.n * L / b.d, L)}`, `dus ${fs(a.n, a.d)} ${ans} ${fs(b.n, b.d)}`],
  };
});

// ── B3 Gelijkwaardige breuken ─────────────────────────────────

export const gelijkwaardig: Generator = makeGen('B3', (level, rng) => {
  const base = level <= 2 ? rng.pick([[1, 2], [1, 4], [3, 4], [1, 3], [2, 3]]) : rng.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8]]);
  const [n, d] = base;
  const k = level === 1 ? 2 : level === 2 ? rng.int(2, 3) : level === 5 && 100 % d === 0 ? 100 / d : rng.int(2, 6);
  const missingDen = level >= 4 && rng.next() < 0.5;
  const N = n * k;
  const D = d * k;
  if (missingDen) {
    return {
      key: `b3d:${n}/${d}:${k}`,
      text: `${fs(n, d)} = ${N}/?`,
      tokens: [F(n, d), op('='), { t: 'frac', n: N, d: '?' }],
      answer: D,
      label: `${fs(n, d)} = ${N}/…`,
      model: { type: 'bars', items: [{ n, d }, { n: N, d: D }] },
      tags: ['vorm:noemer'],
      hint: `De teller ging van ${n} naar ${N}: dat is × ${k}. Doe met de noemer hetzelfde.`,
      steps: [`${n} × ${k} = ${N}`, `${d} × ${k} = ${D}`, `${fs(n, d)} = ${fs(N, D)}`],
      distractors: [d + (N - n), D + k, D - d, N + d],
    };
  }
  return {
    key: `b3:${n}/${d}:${k}`,
    text: `${fs(n, d)} = ?/${D}`,
    tokens: [F(n, d), op('='), { t: 'frac', n: '?', d: D }],
    answer: N,
    label: `${fs(n, d)} = …/${D}`,
    model: { type: 'bars', items: [{ n, d }, { n: N, d: D }] },
    tags: ['vorm:teller'],
    hint: `De noemer ging van ${d} naar ${D}: dat is × ${k}. Doe met de teller hetzelfde.`,
    steps: [`${d} × ${k} = ${D}`, `${n} × ${k} = ${N}`, `${fs(n, d)} = ${fs(N, D)}`],
    distractors: [n + (D - d), N + 1, N - 1, D - N],
  };
});

// ── B4 Vereenvoudigen ─────────────────────────────────────────

export const vereenvoudigen: Generator = makeGen('B4', (level, rng) => {
  const simple = rng.pick(level <= 2 ? [[1, 2], [1, 3], [1, 4], [3, 4], [2, 3]] : [[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8], [7, 8], [3, 10], [7, 10]]);
  const [n, d] = simple;
  const k = level === 1 ? 2 : level === 2 ? rng.pick([2, 3, 5]) : level === 3 ? rng.int(2, 6) : rng.int(3, 9);
  const N = n * k;
  const D = d * k;
  const half = k % 2 === 0 && k > 2 ? simplify(N / 2, D / 2) : null;
  return {
    key: `b4:${N}/${D}`,
    text: `${fs(N, D)} = ?`,
    tokens: [F(N, D), op('='), blank],
    prompt: 'Vereenvoudig zo ver als het kan.',
    kind: 'frac',
    answer: fs(n, d),
    label: fs(N, D),
    model: { type: 'bars', items: [{ n: N, d: D }, { n, d }] },
    tags: [`deler:${k}`],
    hint: `Zoek een getal waar ${N} én ${D} allebei door te delen zijn. Hoe groter, hoe sneller je klaar bent.`,
    steps: [`${N} en ${D} zitten allebei in de tafel van ${k}`, `${N} : ${k} = ${n} en ${D} : ${k} = ${d}`, `${fs(n, d)} (verder kan niet)`],
    distractors: [half && half.n !== n ? fs(N / 2, D / 2) : fs(n + 1, d), fs(d, n), fs(N - n, D - d)],
  };
});

// ── B5 Gelijknamig maken ──────────────────────────────────────

export const gelijknamig: Generator = makeGen('B5', (level, rng) => {
  const pairs = level === 1 ? [[2, 4], [3, 6], [2, 8], [4, 8], [5, 10], [2, 6]] : level === 2 ? [[2, 3], [3, 4], [2, 5], [4, 5], [3, 5]] : [[4, 6], [6, 8], [3, 4], [6, 9], [4, 10], [8, 12], [5, 6], [3, 8]];
  const [d1, d2] = rng.pick(pairs);
  const L = d1 * d2 / gcd(d1, d2);
  const n1 = rng.int(1, d1 - 1);
  const n2 = rng.int(1, d2 - 1);
  const askNumerator = level >= 3 && rng.next() < 0.6;
  if (askNumerator) {
    const which = rng.next() < 0.5;
    const [n, d] = which ? [n1, d1] : [n2, d2];
    return {
      key: `b5n:${n}/${d}:${L}`,
      text: `${fs(n1, d1)} en ${fs(n2, d2)}: ${fs(n, d)} = ?/${L}`,
      tokens: [F(n, d), op('='), { t: 'frac', n: '?', d: L }],
      prompt: `Maak ${fs(n1, d1)} en ${fs(n2, d2)} gelijknamig met noemer ${L}.`,
      answer: n * (L / d),
      tags: ['vorm:teller'],
      hint: `Van ${d} naar ${L} is × ${L / d}. Dus de teller ook × ${L / d}.`,
      steps: [`${d} × ${L / d} = ${L}`, `${n} × ${L / d} = ${n * L / d}`],
      distractors: [n + L - d, n * L / d + 1, L - n],
    };
  }
  return {
    key: `b5:${d1}:${d2}`,
    text: `${fs(n1, d1)} en ${fs(n2, d2)}: kleinste gelijke noemer = ?`,
    tokens: [F(n1, d1), { t: 'text', v: 'en' }, F(n2, d2), { t: 'text', v: '→ noemer' }, blank],
    prompt: 'Wat is de kleinste noemer die bij allebei past?',
    answer: L,
    tags: [`noemers:${d1},${d2}`],
    hint: `Zoek het kleinste getal dat in de tafel van ${d1} én in de tafel van ${d2} zit.`,
    steps: [`tafel van ${d1}: ${[1, 2, 3, 4, 5, 6].map((x) => x * d1).filter((x) => x <= L).join(', ')}`, `tafel van ${d2}: ${[1, 2, 3, 4, 5, 6].map((x) => x * d2).filter((x) => x <= L).join(', ')}`, `de eerste die in allebei zit: ${L}`],
    distractors: [d1 + d2, d1 * d2 === L ? L * 2 : d1 * d2, Math.max(d1, d2)],
  };
});

// ── B6 Gelijknamige breuken + en − ────────────────────────────

export const gelijknamigPlusMin: Generator = makeGen('B6', (level, rng) => {
  const d = rng.pick(level <= 2 ? [4, 5, 6, 7, 8] : [5, 6, 8, 9, 10, 12]);
  let plus = level === 1 ? true : rng.next() < 0.55;
  let a: number;
  let b: number;
  if (level === 4 && rng.next() < 0.5) {
    plus = false;
    a = d;
    b = rng.int(1, d - 1);
  } else if (plus) {
    a = rng.int(1, d - 2);
    b = rng.int(1, level >= 3 ? d - 1 : d - 1 - a);
  } else {
    a = rng.int(2, d - 1);
    b = rng.int(1, a - 1);
  }
  const res = plus ? a + b : a - b;
  const one = a === d && !plus;
  return {
    key: `b6:${a}/${d}${plus ? '+' : '-'}${b}/${d}`,
    text: one ? `1 − ${fs(b, d)} = ?` : `${fs(a, d)} ${plus ? '+' : '−'} ${fs(b, d)} = ?`,
    tokens: [one ? num(1) : F(a, d), op(plus ? '+' : '−'), F(b, d), op('='), blank],
    kind: 'frac',
    equivalent: true,
    answer: res % d === 0 ? String(res / d) : fs(res, d),
    label: one ? `1 − ${fs(b, d)}` : `${fs(a, d)} ${plus ? '+' : '−'} ${fs(b, d)}`,
    model: { type: 'fraction', parts: d, filled: res, shape: 'bar' },
    tags: [plus ? 'vorm:plus' : 'vorm:min'],
    hint: one ? `1 hele is ${fs(d, d)}. Haal er ${fs(b, d)} vanaf.` : `De noemer blijft ${d}: de stukken blijven even groot. Reken alleen met de tellers.`,
    steps: [...(one ? [`1 = ${fs(d, d)}`] : []), `${a} ${plus ? '+' : '−'} ${b} = ${res}`, `${fs(res, d)}${res > d ? ` = ${Math.floor(res / d)} hele en ${fs(res % d, d)}` : ''}`],
    distractors: [fs(res, d * 2), fs(res, plus ? d + d : d), fs(res + 1, d), fs(Math.abs(res - 1) || 2, d)],
  };
});

// ── B7 Ongelijknamige breuken + en − ──────────────────────────

export const ongelijknamig: Generator = makeGen('B7', (level, rng) => {
  const sets = level === 1 ? [[2, 4], [2, 8], [4, 8], [3, 6], [5, 10]] : level === 2 ? [[2, 6], [3, 9], [4, 12], [2, 10]] : [[2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [6, 8], [4, 5]];
  const [d1, d2] = rng.shuffle(rng.pick(sets));
  const plus = level <= 3 ? rng.next() < 0.75 : rng.next() < 0.5;
  const n1 = level === 5 ? rng.int(1, d1 - 1) : 1 + (rng.next() < 0.3 ? rng.int(0, d1 - 2) : 0);
  const n2 = rng.int(1, d2 - 1);
  const L = d1 * d2 / gcd(d1, d2);
  const A = n1 * L / d1;
  const B = n2 * L / d2;
  let [x, y, X, Y] = [{ n: n1, d: d1 }, { n: n2, d: d2 }, A, B];
  if (!plus && A < B) [x, y, X, Y] = [y, x, B, A];
  if (!plus && X === Y) return { key: 'b7-skip', text: `${fs(1, 2)} + ${fs(1, 4)} = ?`, tokens: [F(1, 2), op('+'), F(1, 4), op('='), blank], kind: 'frac', equivalent: true, answer: '3/4', label: '1/2 + 1/4', hint: '1/2 = 2/4. Dan 2/4 + 1/4.', steps: ['1/2 = 2/4', '2/4 + 1/4 = 3/4'], distractors: ['2/6', '2/4', '1/4'] };
  const res = plus ? X + Y : X - Y;
  const s = simplify(res, L);
  return {
    key: `b7:${fs(x.n, x.d)}${plus ? '+' : '-'}${fs(y.n, y.d)}`,
    text: `${fs(x.n, x.d)} ${plus ? '+' : '−'} ${fs(y.n, y.d)} = ?`,
    tokens: [F(x.n, x.d), op(plus ? '+' : '−'), F(y.n, y.d), op('='), blank],
    kind: 'frac',
    equivalent: true,
    answer: s.d === 1 ? String(s.n) : fs(s.n, s.d),
    label: `${fs(x.n, x.d)} ${plus ? '+' : '−'} ${fs(y.n, y.d)}`,
    model: { type: 'bars', items: [{ n: X, d: L }, { n: Y, d: L }] },
    tags: [plus ? 'vorm:plus' : 'vorm:min'],
    hint: `Maak eerst gelijknamig: de noemer wordt ${L}. Daarna reken je met de tellers.`,
    steps: [`${fs(x.n, x.d)} = ${fs(X, L)}`, `${fs(y.n, y.d)} = ${fs(Y, L)}`, `${fs(X, L)} ${plus ? '+' : '−'} ${fs(Y, L)} = ${fs(res, L)}`],
    distractors: [fs(plus ? x.n + y.n : Math.abs(x.n - y.n) || 1, x.d + y.d), fs(res + 1, L), fs(plus ? x.n + y.n : x.n, L)],
  };
});

// ── B8 Breuk van een hoeveelheid ──────────────────────────────

export const breukVan: Generator = makeGen('B8', (level, rng) => {
  const d = level === 1 ? rng.pick([2, 3, 4]) : rng.pick([3, 4, 5, 6, 8, 10]);
  const n = level <= 2 ? 1 : rng.int(1, d - 1) || 1;
  const unit = level <= 3 ? rng.int(2, 10) : rng.int(4, 15);
  const total = d * unit;
  const ans = n * unit;
  const story = level === 5 && rng.next() < 0.6;
  const ctx = story ? rng.pick([
    { t: `Er zitten ${total} kinderen op school bij de bovenbouw. ${fs(n, d)} daarvan komt op de fiets. Hoeveel kinderen zijn dat?`, u: 'kinderen' },
    { t: `Een imker heeft ${total} potjes honing. Hij verkoopt ${fs(n, d)} op de markt. Hoeveel potjes verkoopt hij?`, u: 'potjes' },
    { t: `Een spel kost € ${total}. ${rng.pick(NAMES)} heeft al ${fs(n, d)} van het geld gespaard. Hoeveel euro is dat?`, u: 'euro' },
  ]) : null;
  return {
    key: `b8:${n}/${d}:${total}`,
    text: ctx ? ctx.t : `${fs(n, d)} van ${total} = ?`,
    tokens: ctx ? [blank, { t: 'text', v: ctx.u }] : [F(n, d), { t: 'text', v: 'van' }, num(total), op('='), blank],
    prompt: ctx?.t,
    answer: ans,
    label: ctx ? undefined : `${fs(n, d)} van ${total}`,
    model: { type: 'fraction', parts: d, filled: n, shape: 'bar' },
    tags: [`noemer:${d}`],
    hint: n === 1 ? `${fs(1, d)} van ${total}: verdeel ${total} in ${d} gelijke stukken.` : `Reken eerst ${fs(1, d)} van ${total} uit (${total} : ${d}). Hoeveel van die stukken heb je nodig?`,
    steps: n === 1 ? [`${total} : ${d} = ${unit}`] : [`${fs(1, d)} van ${total} = ${total} : ${d} = ${unit}`, `${fs(n, d)} = ${n} × ${unit} = ${ans}`],
    distractors: [unit, total - ans, total * n, ans + unit].filter((x) => x !== ans && x > 0),
  };
});

// ── K1 Tienden en honderdsten ─────────────────────────────────

export const tienden: Generator = makeGen('K1', (level, rng) => {
  const type = level === 1 ? rng.pick(['lijn1', 'tienden']) : level === 2 ? rng.pick(['schrijf', 'tienden', 'geld']) : level === 3 ? rng.pick(['lijn2', 'schrijf', 'geld']) : rng.pick(['lijn3', 'honderdsten', 'schrijf']);
  if (type === 'lijn1' || type === 'lijn2') {
    const start = type === 'lijn1' ? 0 : rng.int(1, 5);
    const v = start + rng.int(1, 9) / 10;
    return {
      key: `k1l:${v}`,
      text: 'Welk getal hoort bij de pijl?',
      tokens: [blank],
      prompt: 'Welk kommagetal hoort bij de pijl?',
      figure: { type: 'numberline', min: start, max: start + 1, step: 0.1, labelEvery: 1, decimals: 1, marks: [{ v: start, label: String(start) }, { v: start + 1, label: String(start + 1) }, { v, arrow: true }] },
      kind: 'dec',
      answer: decStr(v),
      tags: ['vorm:getallenlijn'],
      hint: `Tussen ${start} en ${start + 1} zitten 10 stapjes. Elk stapje is 0,1 (een tiende).`,
      steps: ['elk stapje is 0,1', `${Math.round((v - start) * 10)} stapjes na ${start}`, decStr(v)],
      distractors: [decStr(v + 0.1), decStr(v - 0.1), String(Math.round((v - start) * 10)), decStr(start + (v - start) / 10)],
    };
  }
  if (type === 'lijn3') {
    const start = rng.int(0, 4) + rng.int(1, 9) / 10;
    const v = Math.round((start + rng.int(1, 9) / 100) * 100) / 100;
    return {
      key: `k1h:${v}`,
      text: 'Welk getal hoort bij de pijl?',
      tokens: [blank],
      prompt: 'Welk kommagetal hoort bij de pijl? Let op: nu zijn de stapjes honderdsten.',
      figure: { type: 'numberline', min: start, max: Math.round((start + 0.1) * 10) / 10, step: 0.01, labelEvery: 0.1, decimals: 2, marks: [{ v: start, label: decStr(start) }, { v: Math.round((start + 0.1) * 10) / 10, label: decStr(Math.round((start + 0.1) * 10) / 10) }, { v, arrow: true }] },
      kind: 'dec',
      answer: decStr(v),
      tags: ['vorm:getallenlijn'],
      hint: `Tussen ${decStr(start)} en ${decStr(start + 0.1)} zitten 10 stapjes van 0,01.`,
      steps: ['elk stapje is 0,01', decStr(v)],
      distractors: [decStr(v + 0.01), decStr(v - 0.01), decStr(Math.round(v * 10) / 10)],
    };
  }
  if (type === 'tienden') {
    const t = rng.int(1, 9);
    const w = level === 1 ? 0 : rng.int(1, 5);
    const v = w + t / 10;
    return {
      key: `k1t:${v}`,
      text: `${decStr(v)} = ? tienden`,
      tokens: [num(decStr(v)), op('='), blank, { t: 'text', v: 'tienden' }],
      prompt: `Hoeveel tienden is ${decStr(v)}?`,
      answer: Math.round(v * 10),
      model: { type: 'fraction', parts: 10, filled: t, shape: 'bar', wholes: w },
      tags: ['vorm:tienden'],
      hint: `1 hele is 10 tienden. ${w ? `${w} hele zijn ${w * 10} tienden. ` : ''}Het cijfer achter de komma telt de tienden.`,
      steps: [...(w ? [`${w} hele = ${w * 10} tienden`] : []), `${t} tienden erbij`, `${Math.round(v * 10)} tienden`],
      distractors: [t, Math.round(v * 100), w + t],
    };
  }
  if (type === 'geld') {
    const e = rng.int(1, 19);
    const c = rng.pick([5, 10, 25, 35, 40, 50, 65, 75, 80, 95, rng.int(1, 9)]);
    const v = e + c / 100;
    return {
      key: `k1g:${v}`,
      text: `${e} euro en ${c} cent = € ?`,
      tokens: [{ t: 'text', v: `${e} euro en ${c} cent` }, op('='), { t: 'text', v: '€' }, blank],
      prompt: 'Schrijf als kommagetal.',
      kind: 'dec',
      answer: decStr(v),
      tags: ['vorm:geld'],
      hint: '100 cent is 1 euro. Cent staan achter de komma, altijd met twee cijfers: 5 cent is 0,05.',
      steps: [`${c} cent = € 0,${String(c).padStart(2, '0')}`, `€ ${decStr(v)}`],
      distractors: [`${e},${c}`, decStr(e + c / 10), decStr(e + c / 1000)],
    };
  }
  if (type === 'honderdsten') {
    const v = rng.int(1, 99) / 100;
    return {
      key: `k1o:${v}`,
      text: `${decStr(v)} = ? honderdsten`,
      tokens: [num(decStr(v)), op('='), blank, { t: 'text', v: 'honderdsten' }],
      prompt: `Hoeveel honderdsten is ${decStr(v)}?`,
      answer: Math.round(v * 100),
      model: { type: 'hundred', filled: Math.round(v * 100) },
      tags: ['vorm:honderdsten'],
      hint: '1 hele is 100 honderdsten. 0,1 is 10 honderdsten.',
      steps: [`${decStr(v)} = ${Math.round(v * 100)} van de 100`],
      distractors: [Math.round(v * 10), Math.round(v * 1000), Math.round(v * 100) + 10],
    };
  }
  // schrijf: 3 hele, 4 tienden en 5 honderdsten
  const w = rng.int(0, 12);
  const t = level <= 2 ? rng.int(1, 9) : rng.int(0, 9);
  const h = level <= 2 ? 0 : rng.int(1, 9);
  const v = w + t / 10 + h / 100;
  const parts = [`${w} ${w === 1 ? 'hele' : 'hele'}`, ...(t ? [`${t} ${t === 1 ? 'tiende' : 'tienden'}`] : []), ...(h ? [`${h} ${h === 1 ? 'honderdste' : 'honderdsten'}`] : [])];
  const words = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} en ${parts[parts.length - 1]}` : parts[0];
  return {
    key: `k1s:${v}`,
    text: `Schrijf als kommagetal: ${words}`,
    tokens: [blank],
    prompt: `Schrijf als kommagetal: ${words}.`,
    kind: 'dec',
    answer: decStr(v),
    model: { type: 'place', value: decStr(v), cols: ['H', 'T', 'E', ',', 't', 'h'] },
    tags: ['vorm:schrijven'],
    hint: 'Eerst de hele, dan de komma. Eerste plek na de komma: tienden. Tweede plek: honderdsten.',
    steps: [`${w} hele → ${w},`, `${t} tienden → ${w},${t}`, ...(h ? [`${h} honderdsten → ${decStr(v)}`] : [])],
    distractors: [decStr(w + h / 10 + t / 100), `${w},${h || t}`, decStr(w + t / 100)],
  };
});

// ── K2 Kommagetallen vergelijken ──────────────────────────────

export const kommaVergelijken: Generator = makeGen('K2', (level, rng) => {
  const w = rng.int(0, 9);
  if (level <= 2) {
    const a = w + rng.int(1, 9) / 10;
    // Valkuil: langer getal lijkt groter (0,5 vs 0,45)
    const b = level === 2 ? Math.round((w + rng.int(11, 99) / 100) * 100) / 100 : w + rng.int(1, 9) / 10;
    const [x, y] = rng.next() < 0.5 ? [a, b] : [b, a];
    const ans = x > y ? '>' : x < y ? '<' : '=';
    return {
      key: `k2:${x}:${y}`,
      text: `${decStr(x)} ? ${decStr(y)}`,
      tokens: [num(decStr(x)), blank, num(decStr(y))],
      prompt: 'Kies het goede teken.',
      kind: 'choice',
      choices: ['<', '=', '>'],
      answer: ans,
      tags: ['vorm:vergelijken', level === 2 ? 'lengte-valkuil' : 'tienden'],
      hint: 'Maak ze even lang: zet er een 0 achter. 0,5 = 0,50. Vergelijk dan.',
      steps: [`${decStr(x)} = ${x.toFixed(2).replace('.', ',')}`, `${decStr(y)} = ${y.toFixed(2).replace('.', ',')}`, `dus ${decStr(x)} ${ans} ${decStr(y)}`],
    };
  }
  if (level === 5) {
    const a = w + rng.int(1, 8) / 10;
    const b = Math.round((a + 0.1) * 10) / 10;
    const mid = Math.round((a + rng.int(1, 9) / 100) * 100) / 100;
    const wrong = [Math.round((b + 0.05) * 100) / 100, Math.round((a - 0.05) * 100) / 100];
    const choices = rng.shuffle([mid, ...wrong]).map(decStr);
    return {
      key: `k2t:${a}`,
      text: `Welk getal ligt tussen ${decStr(a)} en ${decStr(b)}?`,
      tokens: [num(decStr(a)), op('<'), blank, op('<'), num(decStr(b))],
      prompt: `Welk getal ligt tussen ${decStr(a)} en ${decStr(b)}?`,
      kind: 'choice',
      choices,
      answer: decStr(mid),
      tags: ['vorm:tussen'],
      hint: `${decStr(a)} = ${a.toFixed(2).replace('.', ',')} en ${decStr(b)} = ${b.toFixed(2).replace('.', ',')}. Wat zit daar tussen?`,
      steps: [`${a.toFixed(2).replace('.', ',')} < ${decStr(mid)} < ${b.toFixed(2).replace('.', ',')}`],
    };
  }
  const biggest = level === 3;
  const vals = new Set<number>();
  while (vals.size < 3) {
    const v = rng.pick([w + rng.int(1, 9) / 10, Math.round((w + rng.int(1, 99) / 100) * 100) / 100, Math.round((w + rng.int(1, 999) / 1000) * 1000) / 1000]);
    vals.add(v);
  }
  const list = [...vals];
  const ans = biggest ? Math.max(...list) : Math.min(...list);
  return {
    key: `k2r:${list.join(',')}:${biggest}`,
    text: `Welk getal is het ${biggest ? 'grootst' : 'kleinst'}?`,
    tokens: [{ t: 'text', v: biggest ? 'grootste:' : 'kleinste:' }, blank],
    prompt: `Welk getal is het ${biggest ? 'grootst' : 'kleinst'}?`,
    kind: 'choice',
    choices: list.map(decStr),
    answer: decStr(ans),
    tags: ['vorm:ordenen'],
    hint: 'Maak ze even lang met nullen achteraan. Vergelijk dan cijfer voor cijfer.',
    steps: list.map((v) => `${decStr(v)} = ${v.toFixed(3).replace('.', ',')}`).concat(`${biggest ? 'grootste' : 'kleinste'}: ${decStr(ans)}`),
  };
});

// ── K3 Kommagetallen + en − ───────────────────────────────────

const r2 = (x: number) => Math.round(x * 100) / 100;

export const kommaPlusMin: Generator = makeGen('K3', (level, rng) => {
  let a: number;
  let b: number;
  let plus = rng.next() < 0.55;
  if (level === 1) { a = rng.int(1, 6) / 10; b = rng.int(1, 9 - a * 10) / 10; plus = true; a += rng.int(0, 3); }
  else if (level === 2) { a = rng.int(0, 5) + rng.int(4, 9) / 10; b = rng.int(0, 3) + rng.int(3, 9) / 10; }
  else if (level === 3) { a = rng.int(1, 9) + rng.int(1, 9) / 10; b = r2(rng.int(1, 5) + rng.int(1, 99) / 100); }
  else if (level === 4) { a = rng.int(2, 10); b = r2(rng.int(0, a - 1) + rng.int(1, 99) / 100); plus = false; }
  else { a = r2(rng.int(5, 20) + rng.int(1, 99) / 100); b = r2(rng.int(1, 4) + rng.int(1, 9) / 10); }
  a = r2(a);
  b = r2(b);
  if (!plus && b > a) [a, b] = [b, a];
  const ans = r2(plus ? a + b : a - b);
  const o = plus ? '+' : '−';
  const misalign = plus ? r2(a + b / 10) : r2(a - b / 10); // komma's niet onder elkaar
  return {
    key: `k3:${a}${o}${b}`,
    text: `${decStr(a)} ${o} ${decStr(b)} = ?`,
    kind: 'dec',
    answer: decStr(ans),
    label: `${decStr(a)} ${o} ${decStr(b)}`,
    model: { type: 'column', op: plus ? '+' : '−', lines: [a.toFixed(2).replace('.', ','), b.toFixed(2).replace('.', ',')], result: ans.toFixed(2).replace('.', ',') },
    tags: [plus ? 'vorm:plus' : 'vorm:min'],
    hint: 'Zet de komma’s onder elkaar. Maak de getallen even lang met nullen: 3 = 3,00 en 0,5 = 0,50.',
    steps: [`${a.toFixed(2).replace('.', ',')} ${o} ${b.toFixed(2).replace('.', ',')}`, `= ${decStr(ans)}`],
    distractors: [decStr(misalign), decStr(r2(ans + 0.1)), decStr(r2(ans + 1)), decStr(r2(Math.abs(ans - 0.1)))],
  };
});

// ── K4 Kommagetallen ×10, ×100, :10, :100 ─────────────────────

export const kommaVerschuiven: Generator = makeGen('K4', (level, rng) => {
  const keer = level === 1 ? true : level === 2 ? false : rng.next() < 0.5;
  const f = level <= 2 ? 10 : rng.pick([10, 100, 1000].slice(0, level >= 4 ? 3 : 2));
  let a: number;
  if (keer) a = level <= 2 ? rng.int(1, 99) / 10 : rng.int(1, 999) / 100;
  else a = level <= 2 ? rng.int(1, 99) : rng.pick([rng.int(1, 999), rng.int(1, 99) / 10]);
  a = Math.round(a * 1000) / 1000;
  const ans = Math.round((keer ? a * f : a / f) * 100000) / 100000;
  const zeros = String(f).length - 1;
  return {
    key: `k4:${a}${keer ? 'x' : ':'}${f}`,
    text: `${decStr(a)} ${keer ? '×' : ':'} ${f} = ?`,
    kind: 'dec',
    answer: decStr(ans),
    label: `${decStr(a)} ${keer ? '×' : ':'} ${f}`,
    model: { type: 'place', value: decStr(ans), cols: ['D', 'H', 'T', 'E', ',', 't', 'h', 'd'] },
    tags: [keer ? 'vorm:keer' : 'vorm:deel', `factor:${f}`],
    hint: keer
      ? `Bij × ${f} wordt alles ${f} keer zo groot: elk cijfer schuift ${zeros} ${zeros === 1 ? 'plek' : 'plekken'} naar links.`
      : `Bij : ${f} wordt alles ${f} keer zo klein: elk cijfer schuift ${zeros} ${zeros === 1 ? 'plek' : 'plekken'} naar rechts.`,
    steps: [`cijfers ${zeros} ${zeros === 1 ? 'plek' : 'plekken'} naar ${keer ? 'links' : 'rechts'}`, `${decStr(a)} ${keer ? '×' : ':'} ${f} = ${decStr(ans)}`],
    distractors: [decStr(keer ? a / f : a * f), decStr(keer ? a * f * 10 : a / f / 10), decStr(keer ? a * f / 10 : a / f * 10), keer ? `${decStr(a)}0` : decStr(a)].filter((x) => x !== decStr(ans)),
  };
});

// ── K5 Kommagetal × heel getal ───────────────────────────────

export const kommaKeer: Generator = makeGen('K5', (level, rng) => {
  let a: number;
  let b: number;
  if (level === 1) { a = rng.int(1, 9) / 10; b = rng.int(2, 9); }
  else if (level === 2) { a = rng.int(1, 4) + rng.int(1, 9) / 10; b = rng.int(2, 6); }
  else if (level === 3) { a = rng.int(1, 99) / 100; b = rng.int(2, 9); }
  else if (level === 4) { a = rng.int(1, 3) + rng.int(1, 9) / 10; b = rng.pick([10, 11, 12, 15, 20, 25]); }
  else { a = rng.int(1, 6) + rng.pick([25, 45, 50, 75, 95, 35]) / 100; b = rng.int(2, 6); }
  a = r2(a);
  const ans = r2(a * b);
  const tenths = Math.abs(a * 10 - Math.round(a * 10)) < 1e-9;
  const k = Math.round(a * (tenths ? 10 : 100));
  const unit = tenths ? 'tienden' : 'honderdsten';
  const money = level === 5;
  return {
    key: `k5:${a}x${b}`,
    text: money ? `${b} × € ${decStr(a)} = ?` : `${b} × ${decStr(a)} = ?`,
    tokens: money ? [num(b), op('×'), num(`€ ${a.toFixed(2).replace('.', ',')}`), op('='), { t: 'text', v: '€' }, blank] : undefined,
    kind: 'dec',
    answer: decStr(ans),
    label: `${b} × ${decStr(a)}`,
    tags: ['vorm:komma-keer'],
    hint: `Reken zonder komma: ${decStr(a)} is ${k} ${unit}. ${b} × ${k} = ? ${unit}. Zet daarna de komma terug.`,
    steps: [`${decStr(a)} = ${k} ${unit}`, `${b} × ${k} = ${b * k} ${unit}`, `${b * k} ${unit} = ${decStr(ans)}`],
    distractors: [decStr(r2(ans * 10)), decStr(r2(ans / 10)), String(b * k), decStr(r2(ans + a))],
  };
});

// ── K6 Breuk ↔ kommagetal ─────────────────────────────────────

export const breukKomma: Generator = makeGen('K6', (level, rng) => {
  const pool: [number, number][] = level === 1 ? [[1, 2], [1, 4], [3, 4], [1, 10], [3, 10], [7, 10]]
    : level === 2 ? [[1, 5], [2, 5], [3, 5], [4, 5], [1, 4], [3, 4], [9, 10]]
      : level === 3 ? [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [7, 10], [1, 20], [3, 20]]
        : level === 4 ? [[7, 100], [23, 100], [45, 100], [1, 20], [7, 20], [1, 25], [3, 25], [3, 50]]
          : [[1, 8], [3, 8], [5, 8], [7, 8], [3, 2], [5, 4], [7, 5]];
  const [n, d] = rng.pick(pool);
  const v = n / d;
  const toDec = rng.next() < 0.55;
  const how = d === 10 || d === 100 ? `${d === 10 ? 'tienden' : 'honderdsten'}: zet het getal achter de komma` : `maak de noemer 10 of 100: ${fs(n, d)} = ${100 % d === 0 ? fs(n * 100 / d, 100) : `${n} : ${d}`}`;
  if (toDec) {
    return {
      key: `k6d:${n}/${d}`,
      text: `${fs(n, d)} = ?`,
      tokens: [F(n, d), op('='), blank],
      prompt: 'Schrijf als kommagetal.',
      kind: 'dec',
      answer: decStr(v),
      label: fs(n, d),
      model: { type: 'numberline', min: 0, max: Math.max(1, Math.ceil(v)), step: 0.1, labelEvery: 1, decimals: 1, marks: [{ v: 0, label: '0' }, { v: Math.max(1, Math.ceil(v)), label: String(Math.max(1, Math.ceil(v))) }, { v, arrow: true, label: decStr(v) }] },
      tags: [`breuk:${n}/${d}`],
      hint: `Maak de noemer 10 of 100. Of: ${fs(n, d)} betekent ${n} : ${d}.`,
      steps: [how, `${fs(n, d)} = ${decStr(v)}`],
      distractors: [`${n},${d}`, decStr(d / n > 10 ? n / 10 : d / 100), decStr(v / 10), decStr(n / 10)].filter((x) => x !== decStr(v)),
    };
  }
  return {
    key: `k6b:${n}/${d}`,
    text: `${decStr(v)} = ?`,
    tokens: [num(decStr(v)), op('='), blank],
    prompt: 'Schrijf als breuk.',
    kind: 'frac',
    equivalent: true,
    answer: fs(n, d),
    label: decStr(v),
    tags: [`breuk:${n}/${d}`],
    hint: `${decStr(v)} is ${Math.round(v * 100)} honderdsten: ${Math.round(v * 100)}/100. Vereenvoudigen mag, hoeft niet.`,
    steps: [`${decStr(v)} = ${fs(Math.round(v * 100), 100)}`, `= ${fs(n, d)}`],
    distractors: [fs(Math.round(v * 10), 100), fs(n, d + 1), fs(d, n)],
  };
});

// ── P1 Procentbegrip ──────────────────────────────────────────

export const procentBegrip: Generator = makeGen('P1', (level, rng) => {
  const type = level <= 2 ? 'veld' : rng.pick(['veld', 'deel', 'niet', ...(level >= 4 ? ['heel'] : [])]);
  if (type === 'deel') {
    const pairs: [number, string][] = level === 3 ? [[50, '1/2'], [25, '1/4'], [10, '1/10'], [100, '1']] : [[75, '3/4'], [20, '1/5'], [1, '1/100'], [50, '1/2'], [25, '1/4']];
    const [p, f] = rng.pick(pairs);
    const all = ['1/2', '1/4', '3/4', '1/10', '1/5', '1/100', '1'];
    const choices = rng.shuffle([f, ...rng.shuffle(all.filter((x) => x !== f)).slice(0, 2)]);
    return {
      key: `p1d:${p}`,
      text: `${p}% is welk deel van het geheel?`,
      tokens: [num(`${p}%`), op('='), blank],
      prompt: `${p}% is welk deel van het geheel?`,
      kind: 'choice',
      choices,
      answer: f,
      model: { type: 'hundred', filled: p },
      tags: [`procent:${p}`],
      hint: `Procent betekent "van de honderd". ${p}% is ${p} van de 100 hokjes.`,
      steps: [`${p}% = ${p}/100`, `= ${f}`],
    };
  }
  if (type === 'heel') {
    const total = rng.pick([20, 40, 50, 80, 200, 300]);
    return {
      key: `p1h:${total}`,
      text: `100% van ${total} = ?`,
      answer: total,
      tags: ['procent:100'],
      hint: '100% is alles, het hele getal.',
      steps: [`100% = alles`, `100% van ${total} = ${total}`],
      distractors: [total / 2, 100, total * 100],
    };
  }
  const filled = level === 1 ? rng.int(1, 9) * 10 : rng.int(1, 99);
  const niet = type === 'niet';
  const ans = niet ? 100 - filled : filled;
  return {
    key: `p1v:${filled}:${niet}`,
    text: niet ? 'Hoeveel procent is niet gekleurd?' : 'Hoeveel procent is gekleurd?',
    tokens: [blank, { t: 'text', v: '%' }],
    prompt: niet ? 'Hoeveel procent van het honderdveld is níét gekleurd?' : 'Hoeveel procent van het honderdveld is gekleurd?',
    figure: { type: 'hundred', filled },
    answer: ans,
    unit: '%',
    tags: ['vorm:honderdveld'],
    hint: 'Het veld heeft 100 hokjes. Elk hokje is 1%. Tel per rij van 10.',
    steps: [`${Math.floor(filled / 10)} volle rijen = ${Math.floor(filled / 10) * 10}`, ...(filled % 10 ? [`nog ${filled % 10} hokjes`] : []), niet ? `gekleurd ${filled}%, dus niet gekleurd ${ans}%` : `${ans}%`],
    distractors: [100 - ans, ans + 10, ans - 10, ans + 1].filter((x) => x > 0 && x < 100),
  };
});

// ── P2 Procent ↔ breuk ↔ kommagetal ───────────────────────────

const PCT: [number, number, number][] = [[50, 1, 2], [25, 1, 4], [75, 3, 4], [10, 1, 10], [20, 1, 5], [40, 2, 5], [60, 3, 5], [80, 4, 5], [30, 3, 10], [70, 7, 10], [90, 9, 10], [5, 1, 20], [1, 1, 100], [12.5, 1, 8], [35, 7, 20], [45, 9, 20]];

export const procentOmzetten: Generator = makeGen('P2', (level, rng) => {
  const pool = PCT.slice(0, level === 1 ? 4 : level === 2 ? 8 : level === 3 ? 11 : level === 4 ? 13 : 16);
  const [p, n, d] = rng.pick(pool);
  const dir = rng.pick(['p2b', 'b2p', 'p2k', 'k2p']);
  const ps = decStr(p);
  const k = decStr(p / 100);
  const common = { model: { type: 'hundred' as const, filled: Math.round(p) }, tags: [`procent:${ps}`] };
  if (dir === 'p2b') return { ...common, key: `p2:${dir}:${p}`, text: `${ps}% = ?`, tokens: [num(`${ps}%`), op('='), blank], prompt: 'Schrijf als breuk.', kind: 'frac', equivalent: true, answer: fs(n, d), hint: `${ps}% = ${ps}/100. Vereenvoudig als je wilt.`, steps: [`${ps}% = ${ps}/100`, `= ${fs(n, d)}`], distractors: [fs(1, Math.round(p)), fs(d, n), fs(n, 10)] };
  if (dir === 'b2p') return { ...common, key: `p2:${dir}:${p}`, text: `${fs(n, d)} = ?%`, tokens: [F(n, d), op('='), blank, { t: 'text', v: '%' }], kind: 'dec', answer: ps, unit: '%', hint: `Maak de noemer 100: hoeveel van de 100 is ${fs(n, d)}?`, steps: [`${fs(n, d)} = ${ps}/100`, `= ${ps}%`], distractors: [decStr(n * 10), decStr(d), decStr(100 / d)] };
  if (dir === 'p2k') return { ...common, key: `p2:${dir}:${p}`, text: `${ps}% = ?`, tokens: [num(`${ps}%`), op('='), blank], prompt: 'Schrijf als kommagetal.', kind: 'dec', answer: k, hint: `${ps}% = ${ps} honderdsten. Deel door 100.`, steps: [`${ps}% = ${ps} : 100`, `= ${k}`], distractors: [decStr(p / 10), ps, decStr(p / 1000)] };
  return { ...common, key: `p2:${dir}:${p}`, text: `${k} = ?%`, tokens: [num(k), op('='), blank, { t: 'text', v: '%' }], kind: 'dec', answer: ps, unit: '%', hint: `Keer 100: ${k} × 100.`, steps: [`${k} × 100 = ${ps}`, `${ps}%`], distractors: [decStr(p / 10), decStr(p * 10), k] };
});

// ── P3 Percentage van een hoeveelheid ─────────────────────────

export const procentVan: Generator = makeGen('P3', (level, rng) => {
  const ps = level === 1 ? [50, 10, 100] : level === 2 ? [25, 20, 50, 10] : level === 3 ? [30, 40, 60, 75, 70] : level === 4 ? [5, 15, 35, 45, 90] : [12.5, 65, 85, 2, 1];
  const p = rng.pick(ps);
  const unit = p === 12.5 ? 8 : p % 25 === 0 ? 4 : p % 20 === 0 ? 5 : p % 10 === 0 ? 10 : p % 5 === 0 ? 20 : 100;
  const total = unit * (level <= 2 ? rng.int(1, 12) : rng.int(2, 30)) * (unit === 100 ? 1 : 1);
  const t = unit === 100 ? 100 * rng.int(1, 9) : total;
  const ans = (t * p) / 100;
  const ten = t / 10;
  const how = p === 50 ? [`50% is de helft`, `${t} : 2 = ${ans}`]
    : p === 25 ? [`25% is een kwart`, `${t} : 4 = ${ans}`]
      : p === 75 ? [`25% = ${t / 4}`, `75% = 3 × ${t / 4} = ${ans}`]
        : p === 100 ? [`100% is alles: ${t}`]
          : p === 12.5 ? [`12,5% = 1/8`, `${t} : 8 = ${ans}`]
            : p % 10 === 0 ? [`10% = ${t} : 10 = ${fmt(ten)}`, `${p}% = ${p / 10} × ${fmt(ten)} = ${fmt(ans)}`]
              : p % 5 === 0 ? [`10% = ${fmt(ten)}`, `5% = de helft daarvan: ${fmt(ten / 2)}`, `${p}% = ${fmt(ans)}`]
                : [`1% = ${t} : 100 = ${fmt(t / 100)}`, `${p}% = ${p} × ${fmt(t / 100)} = ${fmt(ans)}`];
  return {
    key: `p3:${p}:${t}`,
    text: `${decStr(p)}% van ${t} = ?`,
    kind: Number.isInteger(ans) ? 'int' : 'dec',
    answer: Number.isInteger(ans) ? ans : decStr(ans),
    label: `${decStr(p)}% van ${t}`,
    model: { type: 'hundred', filled: Math.round(p) },
    tags: [`procent:${p}`],
    hint: p === 50 || p === 25 ? 'Denk aan de breuk: 50% is de helft, 25% een kwart.' : 'Reken eerst 10% uit (delen door 10). Daarmee kun je verder.',
    steps: how,
    distractors: nearInts(ans, [t - ans, ten, p, t / p]).filter((x) => Number.isFinite(x)).map((x) => (Number.isInteger(x) ? x : decStr(x))),
  };
});

// ── P4 Korting en prijzen ────────────────────────────────────

export const korting: Generator = makeGen('P4', (level, rng) => {
  const p = rng.pick(level <= 2 ? [50, 25, 10, 20] : [30, 40, 15, 75, 35]);
  const price = (p % 25 === 0 ? 4 : p % 20 === 0 ? 5 : p % 10 === 0 ? 10 : 20) * rng.int(2, level <= 2 ? 10 : 25);
  const off = (price * p) / 100;
  const item = rng.pick(['spel', 'paar schoenen', 'skateboard', 'boek', 'koptelefoon', 'tent', 'jas', 'lamp']);
  const type = level === 1 ? 'korting' : level === 2 ? 'betaal' : rng.pick(['betaal', 'korting', 'welkpct', 'duurder']);
  const steps10 = p % 10 === 0 ? `10% van € ${price} = € ${fmt(price / 10)}, ${p}% = ${p / 10} × ${fmt(price / 10)} = € ${fmt(off)}` : `${p}% van € ${price} = € ${fmt(off)}`;
  const mk = (q: string, ans: number, steps: string[], hint: string, distractors: number[]) => ({
    key: `p4:${type}:${p}:${price}`,
    text: q,
    tokens: [{ t: 'text' as const, v: '€' }, blank],
    prompt: q,
    kind: Number.isInteger(ans) ? ('int' as const) : ('dec' as const),
    answer: Number.isInteger(ans) ? ans : decStr(ans),
    model: { type: 'hundred' as const, filled: p },
    tags: [`procent:${p}`, `korting:${type}`],
    hint,
    steps,
    distractors: distractors.filter((x) => x > 0 && x !== ans).map((x) => (Number.isInteger(x) ? x : decStr(x))),
  });
  if (type === 'korting') return mk(`Een ${item} kost € ${price}. Je krijgt ${p}% korting. Hoeveel euro korting is dat?`, off, [steps10], 'Reken uit hoeveel euro het percentage is. Tip: eerst 10%.', [price - off, p, price / p]);
  if (type === 'betaal') return mk(`Een ${item} kost € ${price}. Er is ${p}% korting. Hoeveel moet je nog betalen?`, price - off, [steps10, `€ ${price} − € ${fmt(off)} = € ${fmt(price - off)}`], 'Reken eerst de korting uit. Haal die van de prijs af.', [off, price - p, price]);
  if (type === 'duurder') {
    const q = rng.pick([10, 20, 25]);
    const up = (price * q) / 100;
    return { ...mk(`Een ${item} kost € ${price}. Volgende week wordt hij ${q}% duurder. Wat kost hij dan?`, price + up, [`${q}% van € ${price} = € ${fmt(up)}`, `€ ${price} + € ${fmt(up)} = € ${fmt(price + up)}`], 'Reken uit hoeveel euro erbij komt, en tel het op bij de prijs.', [up, price + q, price - up]), key: `p4:duur:${q}:${price}` };
  }
  return {
    key: `p4:welk:${p}:${price}`,
    text: `Een ${item} kostte € ${price}. Nu kost hij € ${fmt(price - off)}. Hoeveel procent korting is dat?`,
    tokens: [blank, { t: 'text', v: '%' }],
    prompt: `Een ${item} kostte € ${price}. Nu kost hij € ${fmt(price - off)}. Hoeveel procent korting is dat?`,
    answer: p,
    unit: '%',
    model: { type: 'hundred', filled: p },
    tags: [`procent:${p}`, 'korting:welkpct'],
    hint: `De korting is € ${fmt(off)}. Welk deel van € ${price} is dat?`,
    steps: [`korting: € ${price} − € ${fmt(price - off)} = € ${fmt(off)}`, `${fmt(off)} van de ${price} = ${p} van de 100`, `${p}%`],
    distractors: [100 - p, Math.round(off), p + 10],
  };
});

export { euro };
export type { Rng };
