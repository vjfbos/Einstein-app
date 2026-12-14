import type { Problem } from './types';
import { normalize, parseFrac } from './answers';

export type MisconceptionId =
  | 'plus-ipv-keer'
  | 'buurfeit'
  | 'cijfers-omgedraaid'
  | 'ander-tafelfeit'
  | 'tellen-mis'
  | 'tiental-vergeten'
  | 'nullen-mis'
  | 'komma-verschoven'
  | 'noemers-opgeteld'
  | 'teller-noemer-omgedraaid'
  | 'rest-verkeerd'
  | 'tijd-als-honderd'
  | 'eenheid-mis';

export const MISCONCEPTION_TEXT: Record<MisconceptionId, string> = {
  'plus-ipv-keer': 'telt soms op in plaats van te vermenigvuldigen',
  buurfeit: 'pakt vaak een buurfeit (één groepje te veel of te weinig)',
  'cijfers-omgedraaid': 'draait soms de cijfers om (56 → 65)',
  'ander-tafelfeit': 'haalt tafelfeiten door elkaar',
  'tellen-mis': 'zit er net naast (een telfout)',
  'tiental-vergeten': 'vergeet soms een tiental (onthouden of lenen)',
  'nullen-mis': 'zet te veel of te weinig nullen',
  'komma-verschoven': 'zet de komma op de verkeerde plek (factor 10 ernaast)',
  'noemers-opgeteld': 'telt bij breuken ook de noemers op',
  'teller-noemer-omgedraaid': 'draait teller en noemer om',
  'rest-verkeerd': 'gaat nog niet goed om met de rest',
  'tijd-als-honderd': 'rekent met tijd alsof een uur 100 minuten heeft',
  'eenheid-mis': 'rekent bij omrekenen een stap te veel of te weinig',
};

const asNum = (s: string) => Number(s.replace(',', '.'));

/** Herken een bekende misvatting achter een fout antwoord. */
export function classifyError(p: Problem, givenRaw: string | number): MisconceptionId | null {
  const given = normalize(p.kind, String(givenRaw)) ?? String(givenRaw);
  if (given === (normalize(p.kind, p.answer) ?? p.answer)) return null;

  // Tafels (en deeltafels)
  if (p.form && p.a !== undefined && p.b !== undefined) {
    const { a, b } = p;
    const g = Number(given);
    const ans = Number(p.answer);
    if (p.form === 'product') {
      if (g === a + b) return 'plus-ipv-keer';
      if (g === (a - 1) * b || g === (a + 1) * b || g === a * (b - 1) || g === a * (b + 1)) return 'buurfeit';
      const rev = Number(String(ans).split('').reverse().join(''));
      if (ans >= 10 && g === rev) return 'cijfers-omgedraaid';
      if (Math.abs(g - ans) <= 2) return 'tellen-mis';
      if ((g % a === 0 && g / a <= 10) || (g % b === 0 && g / b <= 10)) return 'ander-tafelfeit';
      return null;
    }
    if (Math.abs(g - ans) === 1) return 'buurfeit';
    if (g === a * b - a) return 'plus-ipv-keer';
    return null;
  }

  if (p.kind === 'frac') {
    const g = parseFrac(given);
    const a = parseFrac(p.answer);
    if (g && a && g.n === a.d && g.d === a.n) return 'teller-noemer-omgedraaid';
    // 2/7 + 3/7 = 5/14
    const fr = p.tokens.filter((t): t is { t: 'frac'; n: number | string; d: number | string } => t.t === 'frac');
    if (g && fr.length === 2 && g.d === Number(fr[0].d) + Number(fr[1].d)) return 'noemers-opgeteld';
    return null;
  }
  if (p.kind === 'rest') {
    const [gq] = given.split('r');
    const [aq] = p.answer.split('r');
    return gq === aq || Math.abs(Number(gq) - Number(aq)) === 1 ? 'rest-verkeerd' : null;
  }
  if (p.kind === 'time') {
    return 'tijd-als-honderd';
  }
  const g = asNum(given);
  const ans = asNum(p.answer);
  if (!Number.isFinite(g) || !Number.isFinite(ans) || ans === 0) return null;
  const ratio = g / ans;
  const isPow10 = [10, 100, 1000, 0.1, 0.01, 0.001].some((x) => Math.abs(ratio - x) < 1e-9);
  if (isPow10) {
    if (p.tags.some((t) => t.startsWith('eenheid:'))) return 'eenheid-mis';
    if (p.kind === 'dec' || p.answer.includes(',')) return 'komma-verschoven';
    return 'nullen-mis';
  }
  if (p.tags.includes('blok:TG2') && Math.abs(g - ans) % 40 === 0 && g !== ans) return 'tijd-als-honderd';
  const diff = Math.abs(g - ans);
  if (Number.isInteger(g) && Number.isInteger(ans) && [10, 100, 1000].includes(diff)) return 'tiental-vergeten';
  if (Number.isInteger(g) && ans >= 10 && String(g) === String(ans).split('').reverse().join('')) return 'cijfers-omgedraaid';
  if (diff <= 2 && Number.isInteger(diff)) return 'tellen-mis';
  return null;
}
