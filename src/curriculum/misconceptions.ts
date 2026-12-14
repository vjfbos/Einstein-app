import type { Problem } from './types';

export type MisconceptionId =
  | 'plus-ipv-keer'
  | 'buurfeit'
  | 'cijfers-omgedraaid'
  | 'ander-tafelfeit'
  | 'tellen-mis';

export const MISCONCEPTION_TEXT: Record<MisconceptionId, string> = {
  'plus-ipv-keer': 'telt soms op in plaats van te vermenigvuldigen',
  buurfeit: 'pakt vaak een buurfeit (één groepje te veel of te weinig)',
  'cijfers-omgedraaid': 'draait soms de cijfers om (56 → 65)',
  'ander-tafelfeit': 'haalt tafelfeiten door elkaar',
  'tellen-mis': 'zit er net naast (een telfout)',
};

/** Herken een bekende misvatting achter een fout antwoord. */
export function classifyError(p: Problem, given: number): MisconceptionId | null {
  if (given === p.answer) return null;
  const { a, b } = p;
  if (p.form === 'product') {
    if (given === a + b) return 'plus-ipv-keer';
    if (given === (a - 1) * b || given === (a + 1) * b || given === a * (b - 1) || given === a * (b + 1))
      return 'buurfeit';
    const rev = Number(String(p.answer).split('').reverse().join(''));
    if (p.answer >= 10 && given === rev) return 'cijfers-omgedraaid';
    if (Math.abs(given - p.answer) <= 2) return 'tellen-mis';
    if ((given % a === 0 && given / a <= 10) || (given % b === 0 && given / b <= 10)) return 'ander-tafelfeit';
    return null;
  }
  // a × ? = p
  if (Math.abs(given - p.answer) === 1) return 'buurfeit';
  if (given === a * b - a) return 'plus-ipv-keer'; // p − a
  return null;
}
