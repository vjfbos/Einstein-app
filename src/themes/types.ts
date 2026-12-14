export interface Tokens {
  honing: string;
  inkt: string;
  room: string;
  glazuur: string;
  munt: string;
  abrikoos: string;
  lucht: string;
  kaart: string;
  accent2: string;
}

export type HatKind = 'muts' | 'bloemenkrans' | 'zonnehoed' | 'oorwarmers' | 'none';
export type PropKind = 'none' | 'gieter' | 'lampion' | 'zwembandje' | 'blad';

export interface Theme {
  id: string;
  name: string;
  months: number[]; // 1..12
  colors: Partial<Tokens>;
  /** Achtergrondverloop van boven naar beneden. */
  sky: [string, string];
  /** Kleur van de heuvels (voor en achter). */
  hills: [string, string];
  ground: 'heuvels' | 'sneeuw';
  particles?: { kind: 'sneeuw' | 'bloesem' | 'blad' | 'lichtje'; amount: number; colors: string[] };
  /** Lichtjesslinger langs de bovenrand. */
  lights?: string[];
  beeOutfit: { hat: HatKind; hatColor?: string; scarf?: [string, string]; glasses?: boolean; prop?: PropKind };
  flower: { kind: 'bloem' | 'kerstbal' | 'tulp'; petals: string[]; center: string };
  donutGlaze: string[];
  greeting: string[];
  /** Tekstkleur op de achtergrond (bij donkere luchten licht). */
  onSky: string;
}
