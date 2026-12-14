import type { Rng } from '../../lib/rng';
import type { Generator, Token } from '../types';
import { decStr, euro } from '../answers';
import { NAMES, fmt, makeGen, nearInts, type Spec } from './util';

const blank: Token = { t: 'blank' };
const num = (v: number | string): Token => ({ t: 'num', v });
const txt = (v: string): Token => ({ t: 'text', v });
const op = (v: string): Token => ({ t: 'op', v });
const dec = (x: number) => decStr(x);

// ── M1–M3 Metriek stelsel ─────────────────────────────────────

interface Ladder { id: string; units: string[]; base: string; name: string }
const LENGTE: Ladder = { id: 'M1', units: ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'], base: 'm', name: 'lengte' };
const GEWICHT: Ladder = { id: 'M2', units: ['kg', 'hg', 'dag', 'g', 'dg', 'cg', 'mg'], base: 'g', name: 'gewicht' };
const INHOUD: Ladder = { id: 'M3', units: ['kl', 'hl', 'dal', 'l', 'dl', 'cl', 'ml'], base: 'l', name: 'inhoud' };

/** Gangbare omrekeningen per niveau (index in de trap). */
const COMMON: Record<string, [string, string][][]> = {
  M1: [
    [['m', 'cm'], ['cm', 'mm'], ['km', 'm']],
    [['m', 'cm'], ['km', 'm'], ['m', 'dm'], ['dm', 'cm'], ['m', 'mm']],
    [['cm', 'm'], ['m', 'km'], ['mm', 'cm'], ['cm', 'dm']],
    [['km', 'm'], ['cm', 'm'], ['m', 'km'], ['mm', 'm'], ['km', 'cm']],
    [['m', 'km'], ['mm', 'm'], ['dm', 'km'], ['hm', 'm'], ['dam', 'dm']],
  ],
  M2: [
    [['kg', 'g']],
    [['kg', 'g'], ['g', 'kg'], ['kg', 'hg'], ['hg', 'g']],
    [['g', 'kg'], ['g', 'mg'], ['hg', 'kg'], ['ton', 'kg']],
    [['kg', 'g'], ['mg', 'g'], ['kg', 'ton'], ['dag', 'g']],
    [['g', 'kg'], ['kg', 'ton'], ['mg', 'g'], ['hg', 'g'], ['ton', 'kg']],
  ],
  M3: [
    [['l', 'dl'], ['l', 'ml']],
    [['l', 'cl'], ['dl', 'ml'], ['l', 'ml'], ['hl', 'l']],
    [['ml', 'l'], ['dl', 'l'], ['cl', 'l'], ['l', 'hl']],
    [['dm³', 'l'], ['cm³', 'ml'], ['l', 'cm³'], ['ml', 'l']],
    [['ml', 'l'], ['m³', 'l'], ['l', 'dm³'], ['cl', 'dl'], ['dl', 'ml']],
  ],
};

/** Factor van eenheid a naar eenheid b (hoeveel b in 1 a). */
function factor(l: Ladder, a: string, b: string): number {
  const special: Record<string, [string, number]> = { ton: ['kg', 1000], 'dm³': ['l', 1], 'cm³': ['ml', 1], 'm³': ['l', 1000] };
  if (special[a]) return special[a][1] * factor(l, special[a][0], b);
  if (special[b]) return factor(l, a, special[b][0]) / special[b][1];
  const ia = l.units.indexOf(a);
  const ib = l.units.indexOf(b);
  return 10 ** (ib - ia);
}

function metric(l: Ladder): Generator {
  return makeGen(l.id, (level, rng) => {
    const [from, to] = rng.pick(COMMON[l.id][level - 1]);
    const f = factor(l, from, to);
    const toSmaller = f >= 1;
    // Mooie startwaarden: hele getallen; bij grote → kleine eenheid ook kommagetallen vanaf niveau 3
    let v: number;
    if (toSmaller) v = level >= 3 && rng.next() < 0.5 ? rng.int(1, 9) + rng.pick([0.5, 0.25, 0.75, 0.1, 0.2]) : rng.int(2, level <= 2 ? 12 : 25);
    else v = rng.int(1, 99) * (1 / f) / rng.pick([1, 10]) * (level <= 3 ? 1 : 1);
    v = Math.round(v * 1000) / 1000;
    if (!toSmaller && v * f < 0.01) v = 1 / f;
    const ans = Math.round(v * f * 1e6) / 1e6;
    const isInt = Number.isInteger(ans);
    const stairsFrom = ['ton', 'dm³', 'cm³', 'm³'].includes(from) ? null : from;
    const stairsTo = ['ton', 'dm³', 'cm³', 'm³'].includes(to) ? null : to;
    const steps = Math.abs(Math.log10(f));
    const special = !stairsFrom || !stairsTo;
    const mixed = level === 5 && toSmaller && rng.next() < 0.3 && l.id === 'M1';
    if (mixed) {
      const m = rng.int(1, 9);
      const cm = rng.int(1, 99);
      return {
        key: `${l.id}:mix:${m}:${cm}`,
        text: `${m} m en ${cm} cm = ? cm`,
        tokens: [num(m), txt('m en'), num(cm), txt('cm'), op('='), blank],
        answer: m * 100 + cm,
        unit: 'cm',
        model: { type: 'stairs', units: l.units, from: 'm', to: 'cm' },
        tags: ['vorm:samengesteld'],
        hint: '1 m = 100 cm. Reken de meters om en tel de centimeters erbij.',
        steps: [`${m} m = ${m * 100} cm`, `${m * 100} + ${cm} = ${m * 100 + cm} cm`],
        distractors: [m * 10 + cm, m + cm, m * 100 + cm * 10],
      };
    }
    return {
      key: `${l.id}:${v}${from}:${to}`,
      text: `${dec(v)} ${from} = ? ${to}`,
      tokens: [num(fmtUnit(v)), txt(from), op('='), blank],
      kind: isInt ? 'int' : 'dec',
      answer: isInt ? ans : dec(ans),
      unit: to,
      label: `${fmtUnit(v)} ${from} → ${to}`,
      model: special ? undefined : { type: 'stairs', units: l.units, from, to },
      tags: [`eenheid:${from}-${to}`],
      hint: special
        ? specialHint(from, to)
        : `Van ${from} naar ${to} is ${steps} ${steps === 1 ? 'tree' : 'treden'} ${toSmaller ? 'omlaag: elke tree × 10' : 'omhoog: elke tree : 10'}.`,
      steps: special
        ? [`1 ${from} = ${fmtUnit(f)} ${to}`, `${fmtUnit(v)} ${from} = ${fmtUnit(ans)} ${to}`]
        : [`${steps} ${steps === 1 ? 'tree' : 'treden'} ${toSmaller ? 'omlaag' : 'omhoog'}: ${toSmaller ? '×' : ':'} ${fmt(10 ** steps)}`, `${fmtUnit(v)} ${toSmaller ? '×' : ':'} ${fmt(10 ** steps)} = ${fmtUnit(ans)}`],
      distractors: [ans * 10, ans / 10, ans * 100, ans / 100].map((x) => Math.round(x * 1e6) / 1e6).map((x) => (Number.isInteger(x) ? x : dec(x))),
    };
  });
}

function fmtUnit(x: number): string {
  return Number.isInteger(x) ? fmt(x) : dec(x);
}

function specialHint(a: string, b: string): string {
  const pair = [a, b].join('-');
  if (pair.includes('ton')) return '1 ton = 1000 kg.';
  if (pair.includes('dm³')) return '1 dm³ is precies 1 liter (een pak melk).';
  if (pair.includes('cm³')) return '1 cm³ is precies 1 ml (een suikerklontje).';
  return '1 m³ = 1000 liter.';
}

export const lengte = metric(LENGTE);
export const gewicht = metric(GEWICHT);
export const inhoud = metric(INHOUD);

// ── M4 Omtrek en oppervlakte ──────────────────────────────────

export const omtrekOpp: Generator = makeGen('M4', (level, rng) => {
  const unit = level >= 4 && rng.next() < 0.4 ? 'm' : 'cm';
  const w = rng.int(2, level <= 2 ? 8 : 15);
  const h = rng.int(2, level <= 2 ? 6 : 12);
  const grid = level <= 2;
  const what = level === 1 ? 'omtrek' : level === 2 ? rng.pick(['omtrek', 'opp']) : rng.pick(['omtrek', 'opp', ...(level >= 4 ? ['zijde-opp', 'zijde-omtrek'] : [])]);
  const fig = { type: 'rect' as const, w, h, unit, grid };
  if (what === 'omtrek') {
    return {
      key: `m4o:${w}x${h}${unit}`,
      text: `Omtrek van een rechthoek van ${w} bij ${h} ${unit}`,
      tokens: [txt('omtrek ='), blank],
      prompt: 'Wat is de omtrek van de rechthoek?',
      figure: fig,
      answer: 2 * (w + h),
      unit,
      tags: ['vorm:omtrek'],
      hint: 'De omtrek is de lengte van de hele rand. Loop er één keer omheen: vier zijden.',
      steps: [`${w} + ${h} + ${w} + ${h}`, `= ${2 * (w + h)} ${unit}`],
      distractors: [w * h, w + h, 2 * w + h, 4 * w],
    };
  }
  if (what === 'opp') {
    return {
      key: `m4a:${w}x${h}${unit}`,
      text: `Oppervlakte van een rechthoek van ${w} bij ${h} ${unit}`,
      tokens: [txt('oppervlakte ='), blank],
      prompt: 'Wat is de oppervlakte van de rechthoek?',
      figure: fig,
      answer: w * h,
      unit: `${unit}²`,
      tags: ['vorm:oppervlakte'],
      hint: `Hoeveel vierkantjes van 1 ${unit}² passen erin? Rijen × kolommen.`,
      steps: [`${h} rijen van ${w}`, `${h} × ${w} = ${w * h} ${unit}²`],
      distractors: [2 * (w + h), w + h, w * h + w],
    };
  }
  if (what === 'zijde-opp') {
    const area = w * h;
    return {
      key: `m4z:${area}:${w}${unit}`,
      text: `Een rechthoek heeft een oppervlakte van ${area} ${unit}². Eén zijde is ${w} ${unit}. Hoe lang is de andere zijde?`,
      tokens: [txt('andere zijde ='), blank],
      prompt: `Een rechthoek heeft een oppervlakte van ${area} ${unit}². Eén zijde is ${w} ${unit}. Hoe lang is de andere zijde?`,
      answer: h,
      unit,
      tags: ['vorm:terugrekenen'],
      hint: `Oppervlakte = lengte × breedte. Dus ${w} × ? = ${area}.`,
      steps: [`${w} × ? = ${area}`, `${area} : ${w} = ${h}`],
      distractors: [area - w, h + 1, area / 2],
    };
  }
  const per = 2 * (w + h);
  return {
    key: `m4p:${per}:${w}${unit}`,
    text: `Een rechthoek heeft een omtrek van ${per} ${unit}. Eén zijde is ${w} ${unit}. Hoe lang is de andere zijde?`,
    tokens: [txt('andere zijde ='), blank],
    prompt: `Een rechthoek heeft een omtrek van ${per} ${unit}. Eén zijde is ${w} ${unit}. Hoe lang is de andere zijde?`,
    answer: h,
    unit,
    tags: ['vorm:terugrekenen'],
    hint: `De omtrek is twee lange en twee korte zijden. Haal 2 × ${w} eraf en deel de rest door 2.`,
    steps: [`${per} − 2 × ${w} = ${per - 2 * w}`, `${per - 2 * w} : 2 = ${h}`],
    distractors: [per - w, per - 2 * w, per / 4],
  };
});

// ── TG1 Klokkijken ───────────────────────────────────────────

const HOUR_WORDS = ['twaalf', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];

/** "tien voor half vier" */
export function timeWords(h: number, m: number): string {
  const h12 = (x: number) => HOUR_WORDS[((x % 12) + 12) % 12 || 12];
  const next = h + 1;
  if (m === 0) return `${h12(h)} uur`;
  if (m === 15) return `kwart over ${h12(h)}`;
  if (m === 30) return `half ${h12(next)}`;
  if (m === 45) return `kwart voor ${h12(next)}`;
  const w = (x: number) => ['', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien'][x] ?? String(x);
  if (m < 15) return `${w(m)} over ${h12(h)}`;
  if (m < 30) return `${w(30 - m)} voor half ${h12(next)}`;
  if (m < 45) return `${w(m - 30)} over half ${h12(next)}`;
  return `${w(60 - m)} voor ${h12(next)}`;
}

const hhmm = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;

export const klokkijken: Generator = makeGen('TG1', (level, rng) => {
  const mins = level === 1 ? [0, 30] : level === 2 ? [0, 15, 30, 45] : level === 3 ? [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] : Array.from({ length: 60 }, (_, i) => i);
  let m = rng.pick(mins);
  if (level === 4 && m % 5 === 0) m = (m + rng.int(1, 4)) % 60;
  const h = rng.int(1, 11);
  const words = level >= 3 && rng.next() < 0.4;
  if (level === 5) {
    const pm = h + 12;
    const deel = pm < 18 ? 'middag' : 'avond';
    return {
      key: `tg1p:${pm}:${m}`,
      text: `Het is ${timeWords(h, m)} 's ${deel}. Hoe laat is dat in 24-uursnotatie?`,
      tokens: [blank],
      prompt: `Het is ${timeWords(h, m)} ’s ${deel}. Hoe schrijf je dat op een digitale klok (24 uur)?`,
      figure: { type: 'clock', h, m },
      kind: 'time',
      answer: hhmm(pm, m),
      tags: ['vorm:24uur'],
      hint: `Na 12 uur ’s middags tel je door: 1 uur ’s middags is 13:00. Tel er 12 bij op.`,
      steps: [`op de klok: ${hhmm(h, m)}`, `’s ${deel}: ${h} + 12 = ${pm}`, hhmm(pm, m)],
      distractors: [hhmm(h, m), hhmm(pm - 1, m), hhmm(pm + 1, m)],
    };
  }
  if (words) {
    return {
      key: `tg1w:${h}:${m}`,
      text: `Hoe schrijf je "${timeWords(h, m)}" (ochtend)?`,
      tokens: [blank],
      prompt: `Typ de tijd zoals op een digitale klok: “${timeWords(h, m)}” ’s ochtends.`,
      kind: 'time',
      answer: hhmm(h, m),
      model: { type: 'clock', h, m },
      tags: ['vorm:woorden'],
      hint: '"Half vier" is 3:30: half op weg naar vier. "Voor half" en "over half" tel je vanaf de halve.',
      steps: [timeWords(h, m), `= ${hhmm(h, m)}`],
      distractors: [hhmm(h + 1, m), hhmm(h, (m + 30) % 60), hhmm(h, 60 - m === 60 ? 0 : 60 - m)],
    };
  }
  return {
    key: `tg1:${h}:${m}`,
    text: 'Hoe laat is het?',
    tokens: [blank],
    prompt: 'Hoe laat is het? Het is ochtend. Typ de tijd zoals op een digitale klok.',
    figure: { type: 'clock', h, m },
    kind: 'time',
    answer: hhmm(h, m),
    tags: [`klok:${m % 15 === 0 ? 'kwartier' : m % 5 === 0 ? 'vijf' : 'minuut'}`],
    hint: 'De korte wijzer wijst het uur aan (of zit er net voorbij). De lange wijzer de minuten: elk cijfer is 5 minuten.',
    steps: [`korte wijzer: ${h} uur geweest`, `lange wijzer: ${m} minuten`, `${hhmm(h, m)} (${timeWords(h, m)})`],
    distractors: [hhmm(h + 1, m), hhmm(h, (m + 30) % 60), hhmm(Math.round(m / 5) || 12, h * 5 % 60)],
  };
});

// ── TG2 Tijdsduur ───────────────────────────────────────────

export const tijdsduur: Generator = makeGen('TG2', (level, rng) => {
  const step = level <= 2 ? 15 : 5;
  const sh = rng.int(7, 16);
  const startM = level <= 2 ? rng.pick([0, 15, 30, 45]) : rng.int(0, 11) * 5;
  const durMax = level === 1 ? 60 : level === 2 ? 120 : 180;
  const dur = rng.int(2, durMax / step) * step;
  const start = sh * 60 + startM;
  const end = start + dur;
  const eh = Math.floor(end / 60);
  const em = end % 60;
  const activity = rng.pick(['De film', 'De schoolreis', 'Het zwemuur', 'De voetbalwedstrijd', 'De les', 'Het concert', 'De bootreis']);
  if (level >= 4 && rng.next() < 0.5) {
    return {
      key: `tg2e:${start}:${dur}`,
      text: `${activity} begint om ${hhmm(sh, startM)} en duurt ${dur} minuten. Hoe laat is het afgelopen?`,
      tokens: [blank],
      prompt: `${activity} begint om ${hhmm(sh, startM)} en duurt ${dur} minuten. Hoe laat is het afgelopen?`,
      kind: 'time',
      answer: hhmm(eh, em),
      tags: ['vorm:eindtijd'],
      hint: `Tel eerst de hele uren erbij (60 minuten = 1 uur), dan de rest.`,
      steps: durSteps(start, end, true),
      distractors: [hhmm(eh, (em + 10) % 60), hhmm(sh + Math.floor(dur / 100), startM + (dur % 100) > 59 ? 0 : startM + (dur % 100)), hhmm(eh + 1, em)],
    };
  }
  return {
    key: `tg2:${start}:${dur}`,
    text: `${activity} begint om ${hhmm(sh, startM)} en is om ${hhmm(eh, em)} afgelopen. Hoeveel minuten duurt het?`,
    tokens: [blank, txt('minuten')],
    prompt: `${activity} begint om ${hhmm(sh, startM)} en is om ${hhmm(eh, em)} afgelopen. Hoeveel minuten duurt het?`,
    answer: dur,
    unit: undefined,
    model: { type: 'numberline', min: start, max: end, step: 0, marks: durMarks(start, end) },
    tags: ['vorm:duur'],
    hint: 'Spring eerst naar het volgende hele uur, dan in hele uren, dan de laatste minuten. Tel de sprongen op.',
    steps: durSteps(start, end, false),
    distractors: [Math.abs(eh * 100 + em - (sh * 100 + startM)), dur + 60, dur - 60, dur + 10].filter((x) => x > 0),
  };
});

function durMarks(start: number, end: number) {
  const out: { v: number; label: string }[] = [{ v: start, label: hhmm(Math.floor(start / 60), start % 60) }];
  let t = Math.ceil(start / 60) * 60;
  while (t < end) {
    if (t > start) out.push({ v: t, label: hhmm(t / 60, 0) });
    t += 60;
  }
  out.push({ v: end, label: hhmm(Math.floor(end / 60), end % 60) });
  return out;
}

function durSteps(start: number, end: number, endTime: boolean): string[] {
  const marks = durMarks(start, end);
  const steps: string[] = [];
  for (let i = 1; i < marks.length; i++) steps.push(`${marks[i - 1].label} → ${marks[i].label}: ${marks[i].v - marks[i - 1].v} min`);
  steps.push(endTime ? `afgelopen om ${marks[marks.length - 1].label}` : `samen ${end - start} minuten`);
  return steps.length > 5 ? [steps[0], `… ${Math.floor((end - start) / 60)} hele uren …`, ...steps.slice(-2)] : steps;
}

// ── TG3 Tijdseenheden ───────────────────────────────────────

const TIME_UNITS: [string, string, number][] = [
  ['uur', 'minuten', 60], ['minuten', 'seconden', 60], ['dagen', 'uur', 24], ['weken', 'dagen', 7], ['jaar', 'maanden', 12], ['eeuw', 'jaar', 100],
];

export const tijdseenheden: Generator = makeGen('TG3', (level, rng) => {
  const pool = TIME_UNITS.slice(0, level <= 2 ? 4 : 6);
  const [big, small, f] = rng.pick(pool);
  const type = level === 1 ? 'down' : level === 2 ? rng.pick(['down', 'up']) : rng.pick(['down', 'up', 'half', ...(level >= 4 ? ['mix'] : [])]);
  if (type === 'half' && (f === 60 || f === 24 || f === 12)) {
    const v = rng.int(1, 4) + 0.5;
    return {
      key: `tg3h:${v}:${big}`,
      text: `${dec(v)} ${big} = ? ${small}`,
      tokens: [num(dec(v)), txt(big), op('='), blank],
      answer: v * f,
      unit: small,
      label: `${dec(v)} ${big} → ${small}`,
      tags: [`tijd:${big}`],
      hint: `Een half ${big === 'uur' ? 'uur' : big} is ${f / 2} ${small}.`,
      steps: [`${Math.floor(v)} ${big} = ${Math.floor(v) * f} ${small}`, `een halve = ${f / 2}`, `samen ${v * f} ${small}`],
      distractors: [Math.floor(v) * f + 50, v * 100, Math.floor(v) * f + 5],
    };
  }
  if (type === 'mix' && f === 60) {
    const a = rng.int(1, 3);
    const b = rng.int(5, 55);
    return {
      key: `tg3m:${a}:${b}:${big}`,
      text: `${a} ${big} en ${b} ${small} = ? ${small}`,
      tokens: [num(a), txt(`${big} en`), num(b), txt(small), op('='), blank],
      answer: a * 60 + b,
      unit: small,
      tags: [`tijd:${big}`],
      hint: `1 ${big} = 60 ${small}. Reken om en tel de rest erbij.`,
      steps: [`${a} × 60 = ${a * 60}`, `${a * 60} + ${b} = ${a * 60 + b}`],
      distractors: [a * 100 + b, a + b, a * 60],
    };
  }
  const v = rng.int(2, level <= 2 ? 5 : 9);
  if (type === 'up') {
    return {
      key: `tg3u:${v}:${big}`,
      text: `${fmt(v * f)} ${small} = ? ${big}`,
      tokens: [num(fmt(v * f)), txt(small), op('='), blank],
      answer: v,
      unit: big,
      label: `${fmt(v * f)} ${small} → ${big}`,
      tags: [`tijd:${big}`],
      hint: `In 1 ${big === 'jaar' || big === 'uur' ? big : big.replace(/en$/, '')} zitten ${f} ${small}. Hoeveel keer ${f} past er in ${fmt(v * f)}?`,
      steps: [`${fmt(v * f)} : ${f} = ${v}`],
      distractors: [v * 10, Math.round((v * f) / 100), v + 1],
    };
  }
  return {
    key: `tg3d:${v}:${big}`,
    text: `${v} ${big} = ? ${small}`,
    tokens: [num(v), txt(big), op('='), blank],
    answer: v * f,
    unit: small,
    label: `${v} ${big} → ${small}`,
    tags: [`tijd:${big}`],
    hint: `1 ${big === 'dagen' ? 'dag' : big === 'weken' ? 'week' : big === 'minuten' ? 'minuut' : big} = ${f} ${small}.`,
    steps: [`${v} × ${f} = ${fmt(v * f)}`],
    distractors: [v * 100, v * f + f, v * 10],
  };
});

// ── TG4 Rekenen met geld ─────────────────────────────────────

const centsTok = (c: number): Token => num(euro(c).replace('€ ', '€ '));

export const geld: Generator = makeGen('TG4', (level, rng) => {
  const type = level === 1 ? rng.pick(['tel', 'munten']) : level === 2 ? rng.pick(['terug', 'tel']) : level === 3 ? rng.pick(['terug', 'afronden', 'munten']) : rng.pick(['terug', 'afronden', 'samen']);
  const answerDec = (c: number) => dec(c / 100);
  if (type === 'munten') {
    const coins = [200, 100, 50, 20, 10, 5];
    const chosen = Array.from({ length: rng.int(3, level === 1 ? 5 : 7) }, () => rng.pick(coins)).sort((a, b) => b - a);
    const total = chosen.reduce((s, c) => s + c, 0);
    return {
      key: `tg4m:${chosen.join(',')}`,
      text: 'Hoeveel geld is dit?',
      tokens: [txt('€'), blank],
      prompt: 'Hoeveel geld is dit samen? Typ het bedrag in euro’s.',
      figure: { type: 'coins', cents: chosen },
      kind: 'dec',
      answer: answerDec(total),
      tags: ['vorm:munten'],
      hint: 'Begin met de grootste munten. 100 cent is € 1.',
      steps: [chosen.map((c) => (c >= 100 ? `€ ${c / 100}` : `${c} ct`)).join(' + '), `= ${euro(total)}`],
      distractors: [dec(total / 10), dec(total / 100 + 0.1), dec(total / 100 - 0.05)],
    };
  }
  if (type === 'tel') {
    const a = rng.int(1, level === 1 ? 5 : 15) * 100 + rng.int(1, 19) * 5;
    const b = rng.int(0, level === 1 ? 3 : 9) * 100 + rng.int(1, 19) * 5;
    return {
      key: `tg4t:${a}+${b}`,
      text: `${euro(a)} + ${euro(b)} = ?`,
      tokens: [centsTok(a), op('+'), centsTok(b), op('='), txt('€'), blank],
      kind: 'dec',
      answer: answerDec(a + b),
      tags: ['vorm:optellen'],
      hint: 'Tel eerst de hele euro’s, dan de centen. 100 cent is weer € 1 erbij.',
      steps: [`euro's: ${Math.floor(a / 100)} + ${Math.floor(b / 100)} = ${Math.floor(a / 100) + Math.floor(b / 100)}`, `centen: ${a % 100} + ${b % 100} = ${(a % 100) + (b % 100)}`, `samen ${euro(a + b)}`],
      distractors: [dec((a + b) / 100 + 1), dec((a + b) / 100 - 1), `${Math.floor(a / 100) + Math.floor(b / 100)},${(a % 100) + (b % 100)}`],
    };
  }
  if (type === 'terug') {
    const pay = rng.pick(level <= 2 ? [500, 1000] : [1000, 2000, 5000]);
    const cost = rng.int(Math.floor(pay / 300), pay / 100 - 1) * 100 + rng.int(1, 19) * 5;
    const back = pay - cost;
    return {
      key: `tg4r:${pay}:${cost}`,
      text: `Je betaalt met ${euro(pay)} voor iets van ${euro(cost)}. Hoeveel krijg je terug?`,
      tokens: [txt('€'), blank],
      prompt: `Je koopt iets van ${euro(cost)} en betaalt met een briefje van ${euro(pay)}. Hoeveel krijg je terug?`,
      kind: 'dec',
      answer: answerDec(back),
      tags: ['vorm:wisselgeld'],
      hint: `Tel op vanaf ${euro(cost)}: eerst naar de hele euro, dan naar ${euro(pay)}. Zo doet de kassa het ook.`,
      steps: [`${euro(cost)} → ${euro(Math.ceil(cost / 100) * 100)}: ${euro(Math.ceil(cost / 100) * 100 - cost)}`, `${euro(Math.ceil(cost / 100) * 100)} → ${euro(pay)}: ${euro(pay - Math.ceil(cost / 100) * 100)}`, `samen ${euro(back)}`],
      distractors: [dec(back / 100 + 1), dec((pay - Math.floor(cost / 100) * 100 - (100 - (cost % 100))) / 100), dec(back / 100 - 0.1)],
    };
  }
  if (type === 'afronden') {
    const c = rng.int(100, 2500);
    const r5 = Math.round(c / 5) * 5;
    const cc = c % 5 === 0 ? c + 2 : c;
    const rr = Math.round(cc / 5) * 5;
    return {
      key: `tg4a:${cc}`,
      text: `Je moet ${euro(cc)} betalen. Afgerond op 5 cent is dat?`,
      tokens: [centsTok(cc), op('≈'), txt('€'), blank],
      prompt: `In de winkel wordt afgerond op 5 cent. Je moet ${euro(cc)} betalen. Hoeveel betaal je?`,
      kind: 'dec',
      answer: answerDec(rr),
      tags: ['vorm:afronden5'],
      hint: 'Kijk naar de laatste cijfer: 1 en 2 → naar 0 omlaag; 3 en 4 → naar 5; 6 en 7 → naar 5; 8 en 9 → naar 10 omhoog.',
      steps: [`${euro(cc)} ligt tussen ${euro(Math.floor(cc / 5) * 5)} en ${euro(Math.ceil(cc / 5) * 5)}`, `het dichtst bij ${euro(rr)}`],
      distractors: [dec(Math.floor(cc / 5) * 5 / 100), dec(Math.ceil(cc / 5) * 5 / 100), dec(Math.round(cc / 10) * 10 / 100), dec(r5 / 100)],
    };
  }
  const price = rng.int(1, 9) * 100 + rng.pick([25, 45, 50, 75, 95, 15]);
  const n = rng.int(2, 6);
  return {
    key: `tg4s:${price}:${n}`,
    text: `${n} pakjes van ${euro(price)}. Wat kost dat samen?`,
    tokens: [num(n), op('×'), centsTok(price), op('='), txt('€'), blank],
    prompt: `Een pakje stickers kost ${euro(price)}. Wat kosten ${n} pakjes samen?`,
    kind: 'dec',
    answer: answerDec(price * n),
    tags: ['vorm:keer'],
    hint: `Reken in centen: ${price} × ${n}. Of: ${n} × de euro's, en ${n} × de centen.`,
    steps: [`${n} × ${euro(Math.floor(price / 100) * 100)} = ${euro(Math.floor(price / 100) * 100 * n)}`, `${n} × ${price % 100} ct = ${(price % 100) * n} ct`, `samen ${euro(price * n)}`],
    distractors: [dec((price * n) / 100 + 1), dec((price * n) / 1000), dec((price + n * 100) / 100)],
  };
});

// ── R1 Verhoudingstabel ──────────────────────────────────────

interface RatioCtx { head: [string, string]; per: () => number }
const RATIO_CTX = (rng: Rng): RatioCtx => rng.pick([
  { head: ['pakjes', 'koekjes'], per: () => rng.pick([4, 6, 8, 12]) },
  { head: ['dozen', 'donuts'], per: () => rng.pick([6, 8, 12]) },
  { head: ['kasten', 'bijen'], per: () => rng.pick([20, 25, 50]) },
  { head: ['uur', 'km'], per: () => rng.pick([15, 20, 45, 60]) },
  { head: ['kaartjes', 'euro'], per: () => rng.pick([3, 4, 5, 7]) },
]);

export const verhoudingstabel: Generator = makeGen('R1', (level, rng) => {
  const ctx = RATIO_CTX(rng);
  const per = ctx.per();
  let top: number[];
  let ask: number; // index van de lege cel (onderste rij)
  let how: string;
  if (level === 1) { top = [1, 2, 4, 8]; ask = rng.int(1, 3); how = 'steeds × 2 (verdubbelen)'; }
  else if (level === 2) { top = [8, 4, 2, 1]; ask = rng.int(1, 3); how = 'steeds : 2 (halveren)'; }
  else if (level === 3) { top = [1, 10, 5]; ask = rng.int(1, 2); how = '× 10, daarna de helft'; }
  else if (level === 4) { const a = rng.int(2, 4); top = [a, a * 10, a * 5]; ask = rng.int(1, 2); how = '× 10, en daarna : 2'; }
  else { const a = rng.int(2, 3); const b = rng.int(4, 5); top = [1, a, b, a + b]; ask = 3; how = `de kolommen van ${a} en ${b} optellen`; }
  const vals = top.map((t) => t * per);
  const ans = vals[ask];
  return {
    key: `r1:${ctx.head.join('-')}:${per}:${top.join(',')}:${ask}`,
    text: `Verhoudingstabel: ${ctx.head[0]} ${top.join(', ')} → ${ctx.head[1]} ${vals.map((v, i) => (i === ask ? '?' : v)).join(', ')}`,
    tokens: [blank],
    prompt: `Vul het lege vakje in. (${top[0]} ${ctx.head[0]} = ${vals[0]} ${ctx.head[1]})`,
    figure: { type: 'table', head: [ctx.head[0], ctx.head[1]], rows: [top.map(String), vals.map((v, i) => (i === ask ? null : String(v)))] },
    answer: ans,
    unit: ctx.head[1],
    tags: [`verhouding:${how}`],
    hint: `Kijk wat er in de bovenste rij gebeurt. Doe in de onderste rij precies hetzelfde.`,
    steps: [`boven: ${how}`, `onder hetzelfde: ${ans}`],
    distractors: nearInts(ans, [ans + per, ans - per, top[ask]]),
  };
});

// ── R2 Rekenen met de verhoudingstabel ─────────────────────

export const verhoudingRekenen: Generator = makeGen('R2', (level, rng) => {
  const ctxs = [
    () => { const a = rng.pick([2, 4, 5]); const per = rng.pick([50, 75, 100, 125]); const b = rng.pick([a * 2, a * 3, 6, 10, 12].filter((x) => x !== a)); return { q: `Voor ${a} pannenkoeken heb je ${a * per} ml melk nodig. Hoeveel ml melk heb je nodig voor ${b} pannenkoeken?`, a, A: a * per, b, unit: 'ml', head: ['pannenkoeken', 'ml melk'] }; },
    () => { const a = rng.pick([2, 3, 4]); const per = rng.pick([150, 200, 250, 300]); const b = rng.pick([6, 9, 10, 12].filter((x) => x % a === 0 || level >= 4)); return { q: `${a} broodjes kosten samen ${per * a} cent. Hoeveel cent kosten ${b} broodjes?`, a, A: per * a, b, unit: 'cent', head: ['broodjes', 'cent'] }; },
    () => { const a = rng.pick([2, 3]); const per = rng.pick([12, 15, 18, 20]); const b = rng.pick([5, 6, 7, 9]); return { q: `Een fietser rijdt ${per * a} km in ${a} uur. Hoeveel km rijdt hij in ${b} uur (even snel)?`, a, A: per * a, b, unit: 'km', head: ['uur', 'km'] }; },
    () => { const a = rng.pick([3, 4, 6]); const per = rng.pick([40, 60, 80]); const b = rng.pick([9, 10, 12, 15]); return { q: `Voor ${a} personen heb je ${per * a} gram pasta nodig. Hoeveel gram voor ${b} personen?`, a, A: per * a, b, unit: 'gram', head: ['personen', 'gram'] }; },
    () => { const a = rng.pick([5, 10]); const per = rng.pick([3, 4, 6]); const b = rng.pick([15, 25, 35]); return { q: `In ${a} minuten vliegt een bij langs ${per * a} bloemen. Hoeveel bloemen in ${b} minuten?`, a, A: per * a, b, unit: 'bloemen', head: ['minuten', 'bloemen'] }; },
  ];
  const c = ctxs[rng.int(0, level <= 2 ? 2 : ctxs.length - 1)]();
  const per = c.A / c.a;
  const ans = per * c.b;
  return {
    key: `r2:${c.q}`,
    text: c.q,
    tokens: [blank, txt(c.unit)],
    prompt: c.q,
    answer: ans,
    model: { type: 'table', head: c.head, rows: [[String(c.a), '1', String(c.b)], [String(c.A), String(per), String(ans)]] },
    tags: ['vorm:verhouding'],
    hint: `Maak een verhoudingstabel. Reken eerst uit wat er bij 1 hoort (${c.A} : ${c.a}), of zoek een handige tussenstap.`,
    steps: [`${c.a} → ${c.A}`, `1 → ${c.A} : ${c.a} = ${per}`, `${c.b} → ${c.b} × ${per} = ${fmt(ans)}`],
    distractors: nearInts(ans, [c.A + (c.b - c.a), c.A * c.b, per]),
  };
});

// ── R3 Schaal en kaart ──────────────────────────────────────

export const schaal: Generator = makeGen('R3', (level, rng) => {
  const type = level <= 2 ? 'kaart' : rng.pick(['kaart', 'terug', 'schaal100', ...(level >= 4 ? ['schaalgroot'] : [])]);
  if (type === 'kaart' || type === 'terug') {
    const km = rng.pick(level <= 2 ? [2, 5, 10] : [3, 4, 5, 20, 25]);
    const cm = rng.int(2, level <= 2 ? 6 : 12);
    const real = cm * km;
    if (type === 'kaart') return {
      key: `r3k:${km}:${cm}`,
      text: `Op de kaart is 1 cm in het echt ${km} km. Op de kaart is het ${cm} cm. Hoeveel km is het echt?`,
      tokens: [blank, txt('km')],
      prompt: `Op de kaart is 1 cm in het echt ${km} km. Twee dorpen liggen op de kaart ${cm} cm uit elkaar. Hoeveel km is dat in het echt?`,
      answer: real,
      model: { type: 'table', head: ['kaart (cm)', 'echt (km)'], rows: [['1', String(cm)], [String(km), String(real)]] },
      tags: ['vorm:kaart-echt'],
      hint: `Elke cm op de kaart is ${km} km. Dus ${cm} keer zo veel.`,
      steps: [`1 cm → ${km} km`, `${cm} cm → ${cm} × ${km} = ${real} km`],
      distractors: [cm + km, real * 10, real / 10].filter((x) => Number.isInteger(x)),
    };
    return {
      key: `r3t:${km}:${cm}`,
      text: `1 cm op de kaart is ${km} km. Hoeveel cm op de kaart is ${real} km?`,
      tokens: [blank, txt('cm')],
      prompt: `Op de kaart is 1 cm in het echt ${km} km. Een fietstocht is ${real} km. Hoeveel cm is dat op de kaart?`,
      answer: cm,
      model: { type: 'table', head: ['kaart (cm)', 'echt (km)'], rows: [['1', String(cm)], [String(km), String(real)]] },
      tags: ['vorm:echt-kaart'],
      hint: `Hoeveel keer past ${km} km in ${real} km?`,
      steps: [`${real} : ${km} = ${cm}`, `${cm} cm`],
      distractors: [real, real * km, cm + 1],
    };
  }
  if (type === 'schaal100') {
    const cm = rng.int(2, 9) + (rng.next() < 0.4 ? 0.5 : 0);
    const m = cm; // 1:100 → 1 cm = 1 m
    return {
      key: `r3s:${cm}`,
      text: `Schaal 1 : 100. Op de tekening ${dec(cm)} cm. Hoeveel meter echt?`,
      tokens: [blank, txt('m')],
      prompt: `Een plattegrond heeft schaal 1 : 100. De kamer is op de tekening ${dec(cm)} cm lang. Hoeveel meter is de kamer echt?`,
      kind: Number.isInteger(m) ? 'int' : 'dec',
      answer: Number.isInteger(m) ? m : dec(m),
      tags: ['vorm:schaal1:100'],
      hint: '1 : 100 betekent: alles is echt 100 keer zo groot. 100 cm = 1 m.',
      steps: [`${dec(cm)} cm × 100 = ${fmt(cm * 100)} cm`, `${fmt(cm * 100)} cm = ${dec(m)} m`],
      distractors: [dec(cm * 100), dec(cm * 10), dec(cm / 10)],
    };
  }
  const s = rng.pick([10_000, 25_000, 50_000, 100_000]);
  const cm = rng.int(2, 8);
  const realKm = (cm * s) / 100_000;
  return {
    key: `r3g:${s}:${cm}`,
    text: `Schaal 1 : ${fmt(s)}. ${cm} cm op de kaart = ? km`,
    tokens: [blank, txt('km')],
    prompt: `Een wandelkaart heeft schaal 1 : ${fmt(s)}. Een pad is op de kaart ${cm} cm. Hoeveel km is dat echt?`,
    kind: Number.isInteger(realKm) ? 'int' : 'dec',
    answer: Number.isInteger(realKm) ? realKm : dec(realKm),
    tags: ['vorm:schaal-groot'],
    hint: `1 cm op de kaart is ${fmt(s)} cm echt. 100.000 cm = 1 km.`,
    steps: [`1 cm = ${fmt(s)} cm = ${dec(s / 100_000)} km`, `${cm} × ${dec(s / 100_000)} = ${dec(realKm)} km`],
    distractors: [dec(realKm * 10), dec(realKm / 10), dec(cm * s / 1000)],
  };
});

// ── VS1 Meerstappige verhaalsommen ───────────────────────────

type Story = (rng: Rng, level: number) => Spec;

const STORIES: Story[] = [
  (rng) => {
    const k = rng.int(4, 9), r = rng.int(6, 12), kg = rng.int(2, 4);
    const ans = k * r * kg;
    return { key: `vs:imker:${k}:${r}:${kg}`, text: `Een imker heeft ${k} bijenkasten met elk ${r} ramen. Uit elk raam haalt hij ${kg} kg honing. Hoeveel kg honing is dat?`, answer: ans, unit: 'kg', hint: 'Eerst: hoeveel ramen zijn er samen? Daarna: hoeveel kg is dat?', steps: [`ramen: ${k} × ${r} = ${k * r}`, `honing: ${k * r} × ${kg} = ${ans} kg`], distractors: [k * r, k * r + kg, k + r + kg] };
  },
  (rng) => {
    const n = rng.int(2, 5), p = rng.pick([125, 150, 175, 225, 250, 275]), pay = Math.ceil((n * p + 1) / 500) * 500;
    const back = pay - n * p;
    return { key: `vs:stickers:${n}:${p}`, text: `${rng.pick(NAMES)} koopt ${n} pakjes stickers van ${euro(p)}. Ze betaalt met ${euro(pay)}. Hoeveel krijgt ze terug?`, answer: dec(back / 100), kind: 'dec', unit: '€', hint: 'Wat kosten de pakjes samen? Hoeveel blijft er dan over van wat ze betaalt?', steps: [`samen: ${n} × ${euro(p)} = ${euro(n * p)}`, `terug: ${euro(pay)} − ${euro(n * p)} = ${euro(back)}`], distractors: [dec((n * p) / 100), dec((back + 100) / 100), dec((pay - p) / 100)] };
  },
  (rng) => {
    const d = rng.pick([4, 5, 6]), total = d * rng.int(5, 8), n = rng.int(1, d - 1), each = rng.int(2, 3);
    const ans = (total / d) * n * each;
    return { key: `vs:klas:${total}:${n}/${d}:${each}`, text: `In groep 7 zitten ${total} kinderen. ${n}/${d} deel gaat mee naar de bakkerij. Elk kind krijgt ${each} donuts. Hoeveel donuts zijn er nodig?`, answer: ans, unit: 'donuts', hint: `Hoeveel kinderen gaan er mee? (${n}/${d} van ${total}.) Daarna: hoeveel donuts?`, steps: [`1/${d} van ${total} = ${total / d}`, `${n}/${d} = ${n} × ${total / d} = ${(total / d) * n} kinderen`, `${(total / d) * n} × ${each} = ${ans} donuts`], distractors: [(total / d) * n, total * each, ans + each] };
  },
  (rng) => {
    const total = rng.pick([240, 320, 360, 480]), d = rng.pick([4, 8]), n = rng.int(1, d - 1);
    const done = (total / d) * n;
    return { key: `vs:bus:${total}:${n}/${d}`, text: `Een bus moet ${total} km rijden. Na ${n}/${d} deel van de rit stopt hij voor een pauze. Hoeveel km moet hij daarna nog?`, answer: total - done, unit: 'km', hint: `Reken eerst uit hoeveel km ${n}/${d} van ${total} is. Hoeveel blijft er over?`, steps: [`1/${d} van ${total} = ${total / d}`, `${n}/${d} = ${done} km gereden`, `${total} − ${done} = ${total - done} km`], distractors: [done, total / d, total - total / d] };
  },
  (rng) => {
    const p = rng.pick([20, 25, 50]), price = rng.pick([40, 60, 80, 120]), n = rng.int(2, 3), name = rng.pick(NAMES);
    const unit = price - (price * p) / 100;
    return { key: `vs:korting:${p}:${price}:${n}`, text: `Een spel kost € ${price}. In de uitverkoop is er ${p}% korting. ${name} koopt er ${n}. Hoeveel betaalt ${name} samen?`, answer: unit * n, unit: '€', hint: 'Wat kost één spel na de korting? En dan keer het aantal.', steps: [`korting: ${p}% van ${price} = ${(price * p) / 100}`, `één spel: ${price} − ${(price * p) / 100} = ${unit}`, `${n} × ${unit} = € ${unit * n}`], distractors: [price * n, (price * p * n) / 100, unit] };
  },
  (rng) => {
    const h = rng.int(8, 10), m = rng.pick([15, 30, 45]), lessons = rng.int(3, 5), len = rng.pick([45, 50]), pause = rng.pick([15, 20]);
    const end = h * 60 + m + lessons * len + pause;
    return { key: `vs:rooster:${h}:${m}:${lessons}:${len}:${pause}`, text: `School begint om ${h}:${String(m).padStart(2, '0')}. Er zijn ${lessons} lessen van ${len} minuten en één pauze van ${pause} minuten. Hoe laat is de laatste les afgelopen?`, kind: 'time', answer: `${Math.floor(end / 60)}:${String(end % 60).padStart(2, '0')}`, hint: 'Hoeveel minuten duurt alles samen? Tel dat op bij de begintijd.', steps: [`lessen: ${lessons} × ${len} = ${lessons * len} min`, `plus pauze: ${lessons * len + pause} min`, `${h}:${String(m).padStart(2, '0')} + ${lessons * len + pause} min = ${Math.floor(end / 60)}:${String(end % 60).padStart(2, '0')}`], distractors: [`${Math.floor((end - pause) / 60)}:${String((end - pause) % 60).padStart(2, '0')}`, `${Math.floor(end / 60) + 1}:${String(end % 60).padStart(2, '0')}`] };
  },
  (rng) => {
    const l = rng.int(6, 12), w = rng.int(4, 8), tile = rng.pick([4, 9]);
    const area = l * w;
    return { key: `vs:tuin:${l}:${w}:${tile}`, text: `Een moestuin is ${l} m lang en ${w} m breed. Per m² zaai je ${tile} plantjes. Hoeveel plantjes heb je nodig?`, answer: area * tile, unit: 'plantjes', hint: 'Bereken eerst de oppervlakte (lengte × breedte). Daarna keer het aantal plantjes per m².', steps: [`oppervlakte: ${l} × ${w} = ${area} m²`, `${area} × ${tile} = ${area * tile} plantjes`], distractors: [area, 2 * (l + w) * tile, (l + w) * tile] };
  },
  (rng) => {
    const liters = rng.pick([1.5, 2, 2.5]), glass = rng.pick([150, 200, 250]), kids = rng.int(14, 28);
    const per = (liters * 1000) / glass;
    const bottles = Math.ceil(kids / per);
    return { key: `vs:limonade:${liters}:${glass}:${kids}`, text: `In een fles gaat ${dec(liters)} liter limonade. In een glas gaat ${glass} ml. Voor ${kids} kinderen wil je ieder één glas. Hoeveel flessen heb je minstens nodig?`, answer: bottles, unit: 'flessen', hint: 'Hoeveel glazen haal je uit één fles? (1 liter = 1000 ml.) Hoeveel flessen zijn er dan nodig?', steps: [`${dec(liters)} l = ${liters * 1000} ml`, `${liters * 1000} : ${glass} = ${fmt(per)} glazen per fles`, `${kids} glazen nodig → ${bottles} flessen (naar boven afronden)`], distractors: [bottles - 1, kids, Math.round(kids / 10)] };
  },
];

export const verhaalsommen: Generator = makeGen('VS1', (level, rng) => {
  const s = STORIES[rng.int(0, level <= 2 ? 4 : STORIES.length - 1)](rng, level);
  return {
    ...s,
    prompt: s.text,
    tokens: s.unit === '€' ? [txt('€'), blank] : [blank, ...(s.unit ? [txt(s.unit)] : [])],
    unit: undefined,
    tags: ['vorm:meerstaps'],
    hint: `Wat weet je? Wat wordt er gevraagd? ${s.hint}`,
  };
});
