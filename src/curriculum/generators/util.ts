import type { Rng } from '../../lib/rng';
import type { AnswerKind, Generator, Model, Problem, Token } from '../types';
import { fmt, isCorrect, normalize } from '../answers';

/** Wat een maker teruggeeft; de rest vult toProblem aan. */
export interface Spec {
  key: string;
  text: string;
  tokens?: Token[];
  answer: string | number;
  kind?: AnswerKind;
  equivalent?: boolean;
  prompt?: string;
  figure?: Model;
  choices?: string[];
  label?: string;
  unit?: string;
  tags?: string[];
  model?: Model;
  hint: string;
  steps: string[];
  distractors?: (string | number)[];
}

export type Maker = (level: number, rng: Rng) => Spec;

export const clampLevel = (l: number) => Math.min(5, Math.max(1, Math.round(l)));

/** Generator die (zo mogelijk) geen som herhaalt die deze sessie al geweest is. */
export function makeGen(blockId: string, maker: Maker): Generator {
  return (opts) => {
    const level = clampLevel(opts.level);
    let spec = maker(level, opts.rng);
    for (let i = 0; i < 30 && opts.seen?.has(spec.key); i++) spec = maker(level, opts.rng);
    return toProblem(blockId, level, spec);
  };
}

/** "48 × 7 = ?" → tokens. Getallen in NL-notatie blijven tekst; "?" wordt het antwoordvak. */
export function textTokens(text: string): Token[] {
  return text.split(' ').filter(Boolean).map((w): Token => {
    if (w === '?') return { t: 'blank' };
    if (/^[×:+−=<>≈%]$/.test(w)) return { t: 'op', v: w };
    if (/^\d+\/\d+$/.test(w)) {
      const [n, d] = w.split('/');
      return { t: 'frac', n, d };
    }
    if (/^[€\d][\d.,]*$/.test(w) || /^\d/.test(w)) return { t: 'num', v: w };
    return { t: 'text', v: w };
  });
}

export function toProblem(blockId: string, level: number, s: Spec): Problem {
  const kind = s.kind ?? 'int';
  const answer = String(s.answer);
  const raw = kind === 'choice' ? (s.choices ?? []).filter((c) => c !== answer) : (s.distractors ?? []).map(String);
  const valid = (d: string) => kind === 'choice' || normalize(kind, d) !== null;
  const distractors = [...new Set(raw)].filter((d) => d !== '' && valid(d) && (kind === 'choice' || !isCorrect({ answer, kind, equivalent: s.equivalent }, d)) && !d.startsWith('-'));
  return {
    key: s.key,
    blockId,
    level,
    tokens: s.tokens ?? textTokens(s.text),
    text: s.text,
    answer,
    kind,
    equivalent: s.equivalent,
    prompt: s.prompt,
    figure: s.figure,
    choices: s.choices,
    label: s.label,
    unit: s.unit,
    tags: [...new Set([`blok:${blockId}`, ...(s.tags ?? [])])],
    model: s.model,
    hint: s.hint,
    steps: s.steps,
    distractors,
  };
}

/** Aannemelijke foute getallen rond een antwoord. */
export function nearInts(n: number, extra: number[] = []): number[] {
  const mag = n >= 10000 ? 1000 : n >= 1000 ? 100 : n >= 100 ? 10 : 1;
  const cands = [...extra, n + mag, n - mag, n + 10 * mag, n - 10 * mag, n + 1, n - 1, n + 2, n * 10, Math.round(n / 10)];
  return [...new Set(cands)].filter((x) => Number.isInteger(x) && x >= 0 && x !== n);
}

export const pickW = <T,>(rng: Rng, items: [T, number][]): T => rng.weighted(items, (x) => x[1])[0];

/** Splits 347 in [300, 40, 7] (zonder nullen). */
export function splitPlaces(n: number): number[] {
  const out: number[] = [];
  const s = String(n);
  for (let i = 0; i < s.length; i++) {
    const v = Number(s[i]) * 10 ** (s.length - 1 - i);
    if (v) out.push(v);
  }
  return out.length ? out : [0];
}

export { fmt };

/** Namen voor verhaalsommen. */
export const NAMES = ['Noor', 'Sam', 'Daan', 'Lotte', 'Mila', 'Finn', 'Yara', 'Ravi', 'Zoë', 'Bram', 'Eva', 'Jesse'];
