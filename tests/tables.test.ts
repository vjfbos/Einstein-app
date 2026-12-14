import { describe, expect, it } from 'vitest';
import { BLOCKS, BLOCK_BY_ID } from '../src/curriculum/blocks';
import { buildProblem, factKey, makeTableProblem, productDistractors } from '../src/curriculum/generators/tables';
import { classifyError } from '../src/curriculum/misconceptions';
import { createRng } from '../src/lib/rng';
import { Director } from '../src/engine/director';
import { computeProgress } from '../src/engine/progress';

const TABLE_BLOCKS = ['T1', 'T2', 'T3', 'T4'];
const TABLES: Record<string, number[]> = { T1: [1, 2, 5, 10], T2: [3, 4], T3: [6, 7, 8, 9], T4: [2, 3, 4, 5, 6, 7, 8, 9, 10] };

describe('tafelgenerators', () => {
  for (const id of TABLE_BLOCKS) {
    for (let level = 1; level <= 5; level++) {
      it(`${id} niveau ${level}: 1000 opgaven kloppen`, () => {
        const gen = BLOCK_BY_ID[id].generator!;
        const rng = createRng(1234 + level);
        for (let i = 0; i < 1000; i++) {
          const p = gen({ level, rng });
          const a = p.a!;
          const b = p.b!;
          // Antwoord onafhankelijk nagerekend
          if (p.form === 'product') {
            expect(Number(p.answer)).toBe(a * b);
            expect(p.text).toBe(`${a} × ${b} = ?`);
          } else {
            expect(a * Number(p.answer)).toBe(Number(p.text.split('= ')[1]));
            expect(a).toBeGreaterThan(1);
            expect(Number(p.answer)).toBeGreaterThan(1);
          }
          // De geoefende tafel zit erin, en de andere factor is 1..10
          expect(TABLES[id].includes(a) || TABLES[id].includes(b)).toBe(true);
          for (const f of [a, b]) {
            expect(Number.isInteger(f)).toBe(true);
            expect(f).toBeGreaterThanOrEqual(1);
            expect(f).toBeLessThanOrEqual(10);
          }
          if (level === 1) {
            expect(p.form).toBe('product');
            expect(a).toBeLessThanOrEqual(5);
          }
          if (level <= 2) expect(p.form).toBe('product');
          // Afleiders: positief, uniek en nooit het antwoord
          expect(p.distractors.length).toBeGreaterThanOrEqual(3);
          expect(p.distractors).not.toContain(p.answer);
          expect(new Set(p.distractors).size).toBe(p.distractors.length);
          for (const d of p.distractors) expect(Number(d)).toBeGreaterThan(0);
          expect(p.key).toBe(`${p.form === 'product' ? 'p' : 'm'}:${a}x${b}`);
          expect(p.tags).toContain(`feit:${factKey(a, b)}`);
          expect(p.hint.length).toBeGreaterThan(10);
        }
      });
    }
  }

  it('niveau 3+ maakt ook ontbrekende-factor-sommen', () => {
    const rng = createRng(7);
    const forms = new Set(Array.from({ length: 300 }, () => makeTableProblem({ blockId: 'T3', tables: [6, 7, 8, 9] }, { level: 4, rng }).form));
    expect(forms.has('missing')).toBe(true);
    expect(forms.has('product')).toBe(true);
  });

  it('is reproduceerbaar met dezelfde seed', () => {
    const a = Array.from({ length: 20 }, ((r) => () => BLOCK_BY_ID.T3.generator!({ level: 3, rng: r }).key)(createRng(99)));
    const b = Array.from({ length: 20 }, ((r) => () => BLOCK_BY_ID.T3.generator!({ level: 3, rng: r }).key)(createRng(99)));
    expect(a).toEqual(b);
  });

  it('zwakke feiten komen vaker', () => {
    const rng = createRng(3);
    let hits = 0;
    for (let i = 0; i < 2000; i++) {
      const p = BLOCK_BY_ID.T3.generator!({ level: 2, rng, factWeight: (f) => (f === '7x8' ? 10 : 1) });
      if (factKey(p.a!, p.b!) === '7x8') hits++;
    }
    // Zonder gewicht ±1/40 van de opgaven, met gewicht duidelijk meer
    expect(hits / 2000).toBeGreaterThan(0.1);
  });

  it('alle bouwstenen hebben bestaande voorkennis en geen kringen', () => {
    const ids = new Set(BLOCKS.map((b) => b.id));
    for (const b of BLOCKS) for (const p of b.prereqs) expect(ids.has(p)).toBe(true);
    const visiting = new Set<string>();
    const done = new Set<string>();
    const visit = (id: string) => {
      if (done.has(id)) return;
      expect(visiting.has(id)).toBe(false);
      visiting.add(id);
      BLOCK_BY_ID[id].prereqs.forEach(visit);
      visiting.delete(id);
      done.add(id);
    };
    BLOCKS.forEach((b) => visit(b.id));
  });
});

describe('geen dubbele opgaven binnen een sessie', () => {
  for (const id of TABLE_BLOCKS) {
    it(`${id}: 60 opgaven in een sessie zijn allemaal verschillend`, () => {
      const progress = computeProgress([]);
      progress.blocks[id].level = 4;
      const d = new Director(progress, id, createRng(42));
      const keys: string[] = [];
      while (keys.length < 60) {
        const item = d.next(keys.length < 10 ? 'warmup' : keys.length < 45 ? 'oefenen' : 'mix');
        for (const p of item.problems) keys.push(p.key);
        if (keys.length % 7 === 0) d.reportWrong(item.problems[0]);
      }
      expect(new Set(keys).size).toBe(keys.length);
    });
  }

  it('een bijenronde heeft verschillende uitkomsten', () => {
    const progress = computeProgress([]);
    const d = new Director(progress, 'T3', createRng(5));
    for (let i = 0; i < 20; i++) {
      const set = d.makeSet('T3', 3, 5, 'product');
      expect(new Set(set.map((p) => p.answer)).size).toBe(set.length);
    }
  });

  it('een herkansing is een variant van hetzelfde feit', () => {
    const d = new Director(computeProgress([]), 'T3', createRng(1));
    const p = buildProblem('T3', 2, 7, 8, 'product');
    d.seen.add(p.key);
    const v = d.variantOf(p)!;
    expect(v.key).not.toBe(p.key);
    expect(factKey(v.a!, v.b!)).toBe('7x8');
  });
});

describe('foutpatronen', () => {
  const p = buildProblem('T3', 3, 7, 8, 'product');
  it('herkent veelvoorkomende fouten', () => {
    expect(classifyError(p, 56)).toBeNull();
    expect(classifyError(p, 15)).toBe('plus-ipv-keer');
    expect(classifyError(p, 48)).toBe('buurfeit');
    expect(classifyError(p, 63)).toBe('buurfeit');
    expect(classifyError(p, 65)).toBe('cijfers-omgedraaid');
    expect(classifyError(p, 55)).toBe('tellen-mis');
    expect(classifyError(p, 42)).toBe('ander-tafelfeit');
  });
  it('afleiders bevatten buurfeiten', () => {
    expect(productDistractors(7, 8)).toEqual(expect.arrayContaining([48, 64, 49, 63, 15]));
  });
});
