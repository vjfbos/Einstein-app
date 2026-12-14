import type { AnswerKind, Problem } from './types';

/**
 * Antwoorden worden als tekst bewaard, canoniek genoteerd:
 * int "1250" · dec "3,5" · frac "3/4" · rest "7r2" · time "9:45" · choice de knoptekst.
 */

/** Getal in Nederlandse notatie: 12.500 en 3,25. */
export function fmt(n: number, maxDecimals = 3): string {
  const neg = n < 0;
  const r = Math.round(Math.abs(n) * 10 ** maxDecimals) / 10 ** maxDecimals;
  const [int, dec] = String(r).split('.');
  const grouped = int.length > 4 ? int.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : int;
  return `${neg ? '−' : ''}${grouped}${dec ? `,${dec}` : ''}`;
}

/** Bedrag in euro's: "€ 3,40" (hele euro's als "€ 3"). */
export function euro(cents: number): string {
  const e = Math.floor(cents / 100);
  const c = cents % 100;
  return c === 0 ? `€ ${fmt(e)}` : `€ ${fmt(e)},${String(c).padStart(2, '0')}`;
}

/** Kommagetal als canonieke tekst ("3,5"; "3" als het heel is). */
export function decStr(n: number): string {
  const r = Math.round(n * 1e6) / 1e6;
  return String(r).replace('.', ',');
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function parseFrac(s: string): { n: number; d: number } | null {
  const m = /^(\d+)\/(\d+)$/.exec(s.trim());
  if (!m) return null;
  const d = Number(m[2]);
  if (d === 0) return null;
  return { n: Number(m[1]), d };
}

/** Breng een ingetypt antwoord naar de canonieke vorm (of null als het geen geldig antwoord is). */
export function normalize(kind: AnswerKind, raw: string): string | null {
  const s = raw.trim();
  if (s === '') return null;
  switch (kind) {
    case 'int': {
      const t = s.replace(/\./g, '');
      if (!/^\d+$/.test(t)) return null;
      return String(Number(t));
    }
    case 'dec': {
      let t = s.replace('.', ',');
      if (t.startsWith(',')) t = `0${t}`;
      if (t.endsWith(',')) t = t.slice(0, -1);
      if (!/^\d+(,\d+)?$/.test(t)) return null;
      const n = Number(t.replace(',', '.'));
      return decStr(n);
    }
    case 'frac': {
      if (/^\d+$/.test(s)) return String(Number(s)); // een heel getal mag ook (4/4 = 1)
      const f = parseFrac(s);
      return f ? `${f.n}/${f.d}` : null;
    }
    case 'rest': {
      const m = /^(\d+)r(\d*)$/.exec(s);
      if (/^\d+$/.test(s)) return `${Number(s)}r0`;
      if (!m) return null;
      return `${Number(m[1])}r${Number(m[2] || '0')}`;
    }
    case 'time': {
      const m = /^(\d{1,2}):(\d{1,2})$/.exec(s) ?? /^(\d{1,2})(\d{2})$/.exec(s);
      if (!m) return null;
      const h = Number(m[1]);
      const min = Number(m[2]);
      if (h > 24 || min > 59) return null;
      return `${h}:${String(min).padStart(2, '0')}`;
    }
    case 'choice':
      return s;
  }
}

function fracValue(s: string): number | null {
  if (/^\d+$/.test(s)) return Number(s);
  const f = parseFrac(s);
  return f ? f.n / f.d : null;
}

/** Is dit (canonieke) antwoord goed? */
export function isCorrect(p: Pick<Problem, 'answer' | 'kind' | 'equivalent'>, given: string): boolean {
  const g = normalize(p.kind, given);
  if (g === null) return false;
  const a = normalize(p.kind, p.answer) ?? p.answer;
  if (g === a) return true;
  if (p.kind === 'frac' && p.equivalent) {
    const x = fracValue(g);
    const y = fracValue(a);
    return x !== null && y !== null && Math.abs(x - y) < 1e-9;
  }
  return false;
}

/** Hoe een (deel van een) antwoord in het antwoordvak staat. */
export function display(kind: AnswerKind, s: string): string {
  if (s === '') return '';
  switch (kind) {
    case 'int':
      return /^\d+$/.test(s) ? fmt(Number(s)) : s;
    case 'rest': {
      const [q, r] = s.split('r');
      return r === undefined ? q : `${q} rest ${r}`;
    }
    default:
      return s;
  }
}

/** Welke extra toets het toetsenbord nodig heeft. */
export function extraKey(kind: AnswerKind): ',' | '/' | 'r' | ':' | null {
  return kind === 'dec' ? ',' : kind === 'frac' ? '/' : kind === 'rest' ? 'r' : kind === 'time' ? ':' : null;
}

/** Maximaal aantal tekens in het antwoordvak. */
export function maxLen(p: Pick<Problem, 'answer' | 'kind'>): number {
  return Math.max(4, p.answer.length + 2);
}
