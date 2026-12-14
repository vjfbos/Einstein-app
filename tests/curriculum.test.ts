import { describe, expect, it } from 'vitest';
import { BLOCKS, BLOCK_BY_ID, LEARNING_ORDER } from '../src/curriculum/blocks';
import { isCorrect, normalize, parseFrac } from '../src/curriculum/answers';
import { classifyError } from '../src/curriculum/misconceptions';
import type { Problem } from '../src/curriculum/types';
import { createRng } from '../src/lib/rng';
import { Director } from '../src/engine/director';
import { computeProgress, currentBlock } from '../src/engine/progress';
import { numberWords } from '../src/curriculum/generators/numbers';
import { timeWords } from '../src/curriculum/generators/measure';

const N = 300;
const num = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));
const fracVal = (s: string) => { const f = parseFrac(s); return f ? f.n / f.d : Number(s); };
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const BAD = /\bundefined\b|NaN|Infinity|\bnull\b|\[object/;

/** Reken het antwoord onafhankelijk na als de som een herkenbare vorm heeft. Geeft true als er gecontroleerd is. */
function verify(p: Problem): boolean {
  const ans = p.answer;
  // a op b = ?
  let m = /^(€ )?([\d.,]+) ([×:+−]) (€ )?([\d.,]+) = \?$/.exec(p.text);
  if (m && p.kind !== 'frac') {
    const a = num(m[2]);
    const b = num(m[5]);
    const op = m[3];
    if (op === ':' && p.kind === 'rest') {
      const [q, r] = ans.split('r').map(Number);
      expect(q * b + r).toBe(a);
      expect(r).toBeLessThan(b);
      return true;
    }
    const v = op === '×' ? a * b : op === ':' ? a / b : op === '+' ? a + b : a - b;
    expect(close(num(ans), v), `${p.text} → ${ans}`).toBe(true);
    return true;
  }
  // a op ? = c
  m = /^([\d.,]+) ([×:+−]) \? = ([\d.,]+)$/.exec(p.text);
  if (m) {
    const a = num(m[1]);
    const c = num(m[3]);
    const x = num(ans);
    const v = m[2] === '×' ? a * x : m[2] === ':' ? a / x : m[2] === '+' ? a + x : a - x;
    expect(close(v, c), p.text).toBe(true);
    return true;
  }
  // breuken: a/b op c/d = ?
  m = /^(\d+\/\d+|1) ([+−]) (\d+\/\d+) = \?$/.exec(p.text);
  if (m) {
    const v = m[2] === '+' ? fracVal(m[1]) + fracVal(m[3]) : fracVal(m[1]) - fracVal(m[3]);
    expect(close(fracVal(ans), v), p.text).toBe(true);
    return true;
  }
  // n/d van T = ?
  m = /^(\d+)\/(\d+) van (\d+) = \?$/.exec(p.text);
  if (m) {
    expect(num(ans)).toBe((Number(m[3]) / Number(m[2])) * Number(m[1]));
    return true;
  }
  // p% van T = ?
  m = /^([\d,]+)% van (\d+) = \?$/.exec(p.text);
  if (m) {
    expect(close(num(ans), (num(m[1]) * Number(m[2])) / 100), p.text).toBe(true);
    return true;
  }
  // n/d = ?/D of n/d = N/?
  m = /^(\d+)\/(\d+) = (\?|\d+)\/(\?|\d+)$/.exec(p.text);
  if (m) {
    const top = m[3] === '?' ? num(ans) : Number(m[3]);
    const bot = m[4] === '?' ? num(ans) : Number(m[4]);
    expect(close(top / bot, Number(m[1]) / Number(m[2])), p.text).toBe(true);
    return true;
  }
  // vereenvoudigen
  if (p.blockId === 'B4') {
    const f = parseFrac(p.text.split(' ')[0])!;
    const g = parseFrac(ans)!;
    expect(close(f.n / f.d, g.n / g.d)).toBe(true);
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    expect(gcd(g.n, g.d)).toBe(1);
    return true;
  }
  // breuk ↔ komma, procent ↔ breuk/komma
  m = /^([\d,]+%|\d+\/\d+|[\d,]+) = \?(%?)$/.exec(p.text);
  if (m && (p.blockId === 'K6' || p.blockId === 'P2')) {
    const left = m[1].endsWith('%') ? num(m[1].replace('%', '')) / 100 : m[1].includes('/') ? fracVal(m[1]) : num(m[1]);
    const right = m[2] === '%' ? num(ans) / 100 : p.kind === 'frac' ? fracVal(ans) : num(ans);
    expect(close(left, right), p.text).toBe(true);
    return true;
  }
  // figuren
  const f = p.figure;
  if (f?.type === 'clock' && p.kind === 'time') {
    const [h, mm] = ans.split(':').map(Number);
    expect(h % 12).toBe(f.h % 12);
    expect(mm).toBe(f.m);
    return true;
  }
  if (f?.type === 'fraction' && p.kind === 'frac') {
    const v = fracVal(ans);
    const shown = f.filled / f.parts;
    expect(close(v, shown) || close(v, 1 - shown)).toBe(true);
    return true;
  }
  if (f?.type === 'hundred') {
    expect([f.filled, 100 - f.filled]).toContain(num(ans));
    return true;
  }
  if (f?.type === 'numberline' && f.marks.some((x) => x.arrow) && p.text.includes('pijl')) {
    const arrow = f.marks.find((x) => x.arrow)!.v;
    expect(close(p.kind === 'frac' ? fracVal(ans) : num(ans), arrow), `${p.blockId} pijl ${arrow} vs ${ans}`).toBe(true);
    return true;
  }
  if (f?.type === 'numberline' && p.blockId === 'G3') {
    const v = f.marks.find((x) => x.arrow)!.v;
    const to = Number(p.tags.find((t) => t.startsWith('afronden:'))!.split(':')[1]);
    expect(num(ans)).toBe(v % to >= to / 2 ? v - (v % to) + to : v - (v % to));
    return true;
  }
  if (f?.type === 'rect') {
    expect(num(ans)).toBe(p.text.startsWith('Omtrek') ? 2 * (f.w + f.h) : f.w * f.h);
    return true;
  }
  if (f?.type === 'coins') {
    expect(close(num(ans), f.cents.reduce((s, c) => s + c, 0) / 100)).toBe(true);
    return true;
  }
  if (f?.type === 'table' && f.rows.length === 2) {
    const i = f.rows[1].indexOf(null);
    const ratio = Number(f.rows[1][0]) / Number(f.rows[0][0]);
    expect(num(ans)).toBe(Number(f.rows[0][i]) * ratio);
    return true;
  }
  // omrekenen: "3 m = ? cm"
  m = /^([\d.,]+) (\S+) = \? (\S+)$/.exec(p.text);
  if (m) {
    const F: Record<string, number> = {
      km: 1000, hm: 100, dam: 10, m: 1, dm: 0.1, cm: 0.01, mm: 0.001,
      ton: 1e6, kg: 1000, hg: 100, dag: 10, g: 1, dg: 0.1, cg: 0.01, mg: 0.001,
      kl: 1000, hl: 100, dal: 10, l: 1, dl: 0.1, cl: 0.01, ml: 0.001, 'm³': 1000, 'dm³': 1, 'cm³': 0.001,
      eeuw: 100 * 12, jaar: 12, maanden: 1, weken: 7, dagen: 24 * 60, uur: 60, minuten: 1, seconden: 1 / 60,
    };
    // tijdseenheden: dagen in minuten, weken in dagen… alleen paren die logisch zijn
    if (p.blockId === 'TG3') {
      const T: Record<string, number> = { eeuw: 100 * 365 * 24 * 60, jaar: 365 * 24 * 60, maanden: (365 * 24 * 60) / 12, weken: 7 * 24 * 60, dagen: 24 * 60, uur: 60, minuten: 1, seconden: 1 / 60 };
      if (m[2] === 'jaar' && m[3] === 'maanden') expect(num(ans)).toBe(num(m[1]) * 12);
      else if (m[2] === 'eeuw') expect(num(ans)).toBe(num(m[1]) * 100);
      else if (m[3] === 'jaar' && m[2] === 'maanden') expect(num(ans)).toBe(num(m[1]) / 12);
      else if (T[m[2]] && T[m[3]]) expect(close(num(ans), (num(m[1]) * T[m[2]]) / T[m[3]]), p.text).toBe(true);
      return true;
    }
    if (F[m[2]] && F[m[3]]) {
      expect(close(num(ans), (num(m[1]) * F[m[2]]) / F[m[3]]), p.text).toBe(true);
      return true;
    }
  }
  return false;
}

describe('alle bouwstenen', () => {
  it('de leerlijn is compleet: elke bouwsteen heeft een generator, uitleg en een plek in de volgorde', () => {
    expect(BLOCKS.length).toBe(50);
    for (const b of BLOCKS) {
      expect(b.generator, b.id).toBeTruthy();
      expect(b.lesson || b.teach, b.id).toBeTruthy();
    }
    expect(new Set(LEARNING_ORDER).size).toBe(BLOCKS.length);
    // Elke bouwsteen staat na zijn voorkennis
    for (const id of LEARNING_ORDER) for (const pre of BLOCK_BY_ID[id].prereqs) expect(LEARNING_ORDER.indexOf(pre), `${pre} vóór ${id}`).toBeLessThan(LEARNING_ORDER.indexOf(id));
  });

  for (const block of BLOCKS) {
    it(`${block.id} ${block.name}: ${N * 5} sommen kloppen`, () => {
      const rng = createRng(block.id.length * 1000 + block.id.charCodeAt(0));
      let verified = 0;
      const keys = new Set<string>();
      for (let level = 1; level <= 5; level++) {
        for (let i = 0; i < N; i++) {
          const p = block.generator!({ level, rng });
          keys.add(p.key);
          const ctx = `${block.id} n${level}: ${p.text} → ${p.answer}`;
          expect(p.blockId, ctx).toBe(block.id);
          // Het antwoord is geldig en zichzelf goed
          expect(normalize(p.kind, p.answer), ctx).not.toBeNull();
          expect(isCorrect(p, p.answer), ctx).toBe(true);
          if (p.kind !== 'choice' && p.kind !== 'time' && p.kind !== 'frac' && p.kind !== 'rest') expect(num(p.answer), ctx).toBeGreaterThanOrEqual(0);
          // Er is een plek om te antwoorden
          const hasBlank = p.tokens.some((t) => t.t === 'blank' || (t.t === 'frac' && (t.n === '?' || t.d === '?')));
          expect(hasBlank, ctx).toBe(true);
          // Afleiders zijn nooit (gelijkwaardig aan) het antwoord
          for (const d of p.distractors) {
            expect(isCorrect(p, d), `${ctx} afleider ${d}`).toBe(false);
            expect(d, ctx).not.toMatch(BAD);
          }
          if (p.kind === 'choice') {
            expect(p.choices, ctx).toContain(p.answer);
            expect(new Set(p.choices).size).toBe(p.choices!.length);
          }
          // Teksten zijn netjes
          for (const t of [p.text, p.prompt ?? '', p.hint, ...p.steps, p.label ?? '']) expect(t, ctx).not.toMatch(BAD);
          expect(p.hint.length, ctx).toBeGreaterThan(10);
          expect(p.steps.length, ctx).toBeGreaterThan(0);
          for (const t of p.tokens) if (t.t === 'num' || t.t === 'text' || t.t === 'op') expect(String(t.v), ctx).not.toMatch(BAD);
          // Een foutje herkennen gaat nooit mis
          expect(() => classifyError(p, p.distractors[0] ?? '0')).not.toThrow();
          if (verify(p)) verified++;
        }
      }
      // Genoeg variatie
      expect(keys.size, block.id).toBeGreaterThan(block.id === 'B5' ? 12 : 20);
      return verified;
    });
  }

  it('narekenen dekt de meeste bouwstenen', () => {
    const covered = BLOCKS.filter((b) => {
      const rng = createRng(7);
      return Array.from({ length: 40 }, () => verify(b.generator!({ level: 3, rng }))).some(Boolean);
    }).map((b) => b.id);
    expect(covered.length).toBeGreaterThanOrEqual(38);
  });
});

describe('antwoorden nakijken', () => {
  it('kommagetallen, breuken, rest en tijd', () => {
    expect(isCorrect({ answer: '0,5', kind: 'dec' }, ',5')).toBe(true);
    expect(isCorrect({ answer: '0,5', kind: 'dec' }, '0,50')).toBe(true);
    expect(isCorrect({ answer: '3', kind: 'dec' }, '3,0')).toBe(true);
    expect(isCorrect({ answer: '0,45', kind: 'dec' }, '0,5')).toBe(false);
    expect(isCorrect({ answer: '1/2', kind: 'frac', equivalent: true }, '2/4')).toBe(true);
    expect(isCorrect({ answer: '1/2', kind: 'frac' }, '2/4')).toBe(false);
    expect(isCorrect({ answer: '1', kind: 'frac', equivalent: true }, '4/4')).toBe(true);
    expect(isCorrect({ answer: '7r2', kind: 'rest' }, '7r2')).toBe(true);
    expect(isCorrect({ answer: '7r0', kind: 'rest' }, '7')).toBe(true);
    expect(isCorrect({ answer: '9:05', kind: 'time' }, '9:5')).toBe(true);
    expect(isCorrect({ answer: '9:05', kind: 'time' }, '905')).toBe(true);
    expect(isCorrect({ answer: '12500', kind: 'int' }, '12500')).toBe(true);
  });

  it('getallen en tijd in woorden', () => {
    expect(numberWords(250400)).toBe('tweehonderdvijftigduizend vierhonderd');
    expect(numberWords(1023)).toBe('duizend drieëntwintig');
    expect(numberWords(47)).toBe('zevenenveertig');
    expect(numberWords(22)).toBe('tweeëntwintig');
    expect(numberWords(999999)).toBe('negenhonderdnegenennegentigduizend negenhonderdnegenennegentig');
    expect(timeWords(3, 30)).toBe('half vier');
    expect(timeWords(3, 20)).toBe('tien voor half vier');
    expect(timeWords(3, 40)).toBe('tien over half vier');
    expect(timeWords(8, 15)).toBe('kwart over acht');
    expect(timeWords(11, 45)).toBe('kwart voor twaalf');
    expect(timeWords(9, 55)).toBe('vijf voor tien');
  });

  it('herkent typische fouten buiten de tafels', () => {
    const b6 = BLOCK_BY_ID.B6.generator!({ level: 1, rng: createRng(1) });
    const [x, y] = b6.tokens.filter((t) => t.t === 'frac') as { n: number; d: number }[];
    const wrong = `${Number(x.n) + Number(y.n)}/${Number(x.d) + Number(y.d)}`;
    expect(classifyError(b6, wrong)).toBe('noemers-opgeteld');
    const k4 = BLOCK_BY_ID.K4.generator!({ level: 1, rng: createRng(2) });
    expect(classifyError(k4, String(num(k4.answer) * 10).replace('.', ','))).toBe('komma-verschoven');
  });
});

describe('sessies met de nieuwe bouwstenen', () => {
  for (const id of ['O1', 'B3', 'K3', 'M1', 'TG1', 'D1', 'R1', 'VS1', 'P3', 'G2']) {
    it(`${id}: een sessie levert bruikbare opgaven zonder dubbelingen`, () => {
      const progress = computeProgress([]);
      progress.blocks[id].level = 3;
      progress.blocks[id].phase = 'zelfstandig';
      const d = new Director(progress, id, createRng(11));
      const keys: string[] = [];
      for (let i = 0; i < 40; i++) {
        const item = d.next(i < 6 ? 'warmup' : 'oefenen');
        expect(item.problems.length).toBeGreaterThan(0);
        for (const p of item.problems) {
          keys.push(p.key);
          if (item.mode === 'bijen' || item.mode === 'smileys') expect(p.label).toBeTruthy();
          if (p.kind === 'choice') expect(item.mode).toBe('kiezen');
        }
        if (item.mode === 'bijen' || item.mode === 'smileys') expect(new Set(item.problems.map((p) => p.answer)).size).toBe(item.problems.length);
        expect(item.mode).not.toBe('erbij');
        if (i % 6 === 0) d.reportWrong(item.problems[0]);
      }
      // Bijna allemaal verschillend (sommige bouwstenen hebben weinig varianten op één niveau)
      expect(new Set(keys).size / keys.length).toBeGreaterThan(0.7);
    });
  }

  it('na de tafels komen de andere domeinen aan bod, in leerlijnvolgorde', () => {
    const now = Date.now();
    const evs = ['T1', 'T2', 'T3', 'T4'].map((b, i) => ({ type: 'placement' as const, id: `p${i}`, ts: now - 1000 + i, blockId: b, passed: true }));
    const p = computeProgress(evs);
    expect(currentBlock(p)).toBe('O1');
    expect(currentBlock(p, ['B'])).toBe('B1');
    expect(p.blocks.V1.phase).toBe('locked'); // G1 nog niet beheerst
    expect(p.blocks.B1.phase).toBe('begrijpen');
  });
});
