import type { GenerateOptions, Generator, Problem } from '../types';

/** Het canonieke tafelfeit: 8 × 7 en 7 × 8 zijn hetzelfde feit ("7x8"). */
export function factKey(a: number, b: number): string {
  return a <= b ? `${a}x${b}` : `${b}x${a}`;
}

export function problemKey(form: 'product' | 'missing', a: number, b: number): string {
  return form === 'product' ? `p:${a}x${b}` : `m:${a}x${b}`;
}

/** Strategietekst voor "a × b" (a groepjes van b). */
export function strategyHint(a: number, b: number): { hint: string; steps: string[]; split?: number } {
  const p = a * b;
  if (a === 1) return { hint: `Eén groepje van ${b}: dat is gewoon ${b}.`, steps: [`1 × ${b} = ${b}`] };
  if (a === 10)
    return { hint: `10 keer ${b}: zet een 0 achter de ${b}.`, steps: [`10 × ${b} = ${p}`] };
  if (b === 10)
    return { hint: `${a} keer 10: zet een 0 achter de ${a}.`, steps: [`${a} × 10 = ${p}`] };
  if (a === 2) return { hint: `2 keer is het dubbele van ${b}.`, steps: [`${b} + ${b} = ${p}`] };
  if (a === 4)
    return {
      hint: `4 keer is het dubbele van het dubbele. Wat is 2 × ${b}?`,
      steps: [`2 × ${b} = ${2 * b}`, `het dubbele van ${2 * b} = ${p}`],
    };
  if (a === 5)
    return {
      hint: `5 keer is de helft van 10 keer. Wat is 10 × ${b}?`,
      steps: [`10 × ${b} = ${10 * b}`, `de helft van ${10 * b} = ${p}`],
    };
  if (a === 9)
    return {
      hint: `9 keer is 10 keer, en dan één ${b} eraf.`,
      steps: [`10 × ${b} = ${10 * b}`, `${10 * b} − ${b} = ${p}`],
    };
  if (a >= 6 && a <= 8) {
    const rest = a - 5;
    return {
      hint: `Begin met 5 × ${b} = ${5 * b}. Hoeveel groepjes van ${b} moeten er nog bij?`,
      steps: [`5 × ${b} = ${5 * b}`, `${rest} × ${b} = ${rest * b}`, `${5 * b} + ${rest * b} = ${p}`],
      split: 5,
    };
  }
  // a === 3
  return {
    hint: `3 keer is 2 keer en nog één ${b} erbij.`,
    steps: [`2 × ${b} = ${2 * b}`, `${2 * b} + ${b} = ${p}`],
    split: 2,
  };
}

function reverseDigits(n: number): number {
  return Number(String(n).split('').reverse().join(''));
}

/** Aannemelijke foute antwoorden (buurfeiten, + i.p.v. ×, omgedraaide cijfers). */
export function productDistractors(a: number, b: number): number[] {
  const p = a * b;
  const cands = [(a - 1) * b, (a + 1) * b, a * (b - 1), a * (b + 1), a + b, reverseDigits(p), p + 10, p - 10, p + 1, p + 2, p - 2, p + 3];
  return unique(cands.filter((n) => n > 0 && n !== p));
}

function missingDistractors(b: number): number[] {
  return unique([b - 1, b + 1, b + 2, b - 2, b + 3].filter((n) => n > 0 && n <= 12 && n !== b));
}

function unique(ns: number[]): number[] {
  return [...new Set(ns)];
}

export interface TableConfig {
  blockId: string;
  tables: number[]; // de tafels die geoefend worden (groepsgrootte)
}

/**
 * Niveaus:
 * 1: 1 t/m 5 keer, alleen "a × b = ?"
 * 2: 1 t/m 10 keer
 * 3: ook omgedraaid (tafel vooraan) en soms een ontbrekende factor
 * 4: vaak een ontbrekende factor
 * 5: zonder ×1 en ×10, nadruk op lastige feiten
 */
export function tableGenerator(cfg: TableConfig): Generator {
  return (opts: GenerateOptions) => makeTableProblem(cfg, opts);
}

export function makeTableProblem(cfg: TableConfig, opts: GenerateOptions): Problem {
  const { rng, seen } = opts;
  const level = Math.min(5, Math.max(1, Math.round(opts.level)));
  const maxMult = level === 1 ? 5 : 10;
  const minMult = level === 5 ? 2 : 1;

  type Form = 'product' | 'missing';
  type Cand = { a: number; b: number; form: Form };
  const cands: Cand[] = [];
  for (const t of cfg.tables) {
    for (let x = minMult; x <= maxMult; x++) {
      if (level === 5 && x === 10) continue;
      const orders: [number, number][] = level >= 3 ? [[x, t], [t, x]] : [[x, t]];
      for (const [a, b] of orders) {
        const forms: Form[] = opts.form ? [opts.form] : level >= 3 ? ['product', 'missing'] : ['product'];
        for (const form of forms) {
          if (form === 'missing' && (a === 1 || b === 1)) continue; // 1 × ? = 7 is geen nette som
          cands.push({ a, b, form });
        }
      }
    }
  }
  const missingShare = opts.form ? 1 : level === 3 ? 0.25 : level >= 4 ? 0.5 : 0;
  const nMissing = cands.filter((c) => c.form === 'missing').length || 1;
  const nProduct = cands.filter((c) => c.form === 'product').length || 1;

  const weight = (c: Cand) => {
    const fact = factKey(c.a, c.b);
    let w = opts.factWeight ? opts.factWeight(fact) : 1;
    if (!opts.form) w *= c.form === 'missing' ? missingShare / nMissing : (1 - missingShare) / nProduct;
    if (Math.min(c.a, c.b) === 1) w *= 0.4; // ×1 is weinig leerzaam
    return w;
  };

  const fresh = cands.filter((c) => !seen?.has(problemKey(c.form, c.a, c.b)));
  const pool = fresh.length > 0 ? fresh : cands;
  const { a, b, form } = rng.weighted(pool, weight);
  return buildProblem(cfg.blockId, level, a, b, form);
}

export function buildProblem(blockId: string, level: number, a: number, b: number, form: 'product' | 'missing'): Problem {
  const p = a * b;
  const s = strategyHint(a, b);
  const fact = factKey(a, b);
  const tags = [`feit:${fact}`, `tafel:${a}`, `tafel:${b}`, `vorm:${form}`];
  if (form === 'product') {
    return {
      key: problemKey(form, a, b),
      blockId,
      level,
      tokens: [{ t: 'num', v: a }, { t: 'op', v: '×' }, { t: 'num', v: b }, { t: 'op', v: '=' }, { t: 'blank' }],
      text: `${a} × ${b} = ?`,
      answer: String(p),
      kind: 'int',
      label: `${a} × ${b}`,
      tags: [...new Set(tags)],
      model: { type: 'array', rows: a, cols: b, split: s.split },
      hint: s.hint,
      steps: s.steps,
      distractors: productDistractors(a, b).map(String),
      a,
      b,
      form,
    };
  }
  return {
    key: problemKey(form, a, b),
    blockId,
    level,
    tokens: [{ t: 'num', v: a }, { t: 'op', v: '×' }, { t: 'blank' }, { t: 'op', v: '=' }, { t: 'num', v: p }],
    text: `${a} × ? = ${p}`,
    answer: String(b),
    kind: 'int',
    label: `${a} × … = ${p}`,
    tags: [...new Set(tags)],
    model: { type: 'array', rows: a, cols: b, split: s.split },
    hint: `Hoeveel groepjes van ${a} passen er in ${p}? Tel in sprongen van ${a}: ${a}, ${2 * a}, ${3 * a}…`,
    steps: [`${a} × ${b} = ${p}`, `dus het ontbrekende getal is ${b}`],
    distractors: missingDistractors(b).map(String),
    a,
    b,
    form,
  };
}
