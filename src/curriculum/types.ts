import type { Rng } from '../lib/rng';

export type DomainId = 'O' | 'T' | 'V' | 'D' | 'G' | 'B' | 'K' | 'P' | 'R' | 'M' | 'TG' | 'VS';

export interface Domain {
  id: DomainId;
  name: string;
  emoji: string; // alleen voor het ouderportaal
}

/**
 * Soort antwoord. Bepaalt het toetsenbord en hoe het antwoord wordt nagekeken.
 * int: heel getal · dec: kommagetal · frac: breuk "3/4" · rest: "7r2" · time: "9:45" · choice: één van de knoppen
 */
export type AnswerKind = 'int' | 'dec' | 'frac' | 'rest' | 'time' | 'choice';

/** Een stukje van een som zoals het op het scherm staat. */
export type Token =
  | { t: 'num'; v: number | string }
  | { t: 'op'; v: string }
  | { t: 'frac'; n: number | string; d: number | string }
  | { t: 'text'; v: string }
  | { t: 'blank' };

/** Een visueel model: als plaatje bij de vraag, of bij de uitleg van de denkstap. */
export type Model =
  | { type: 'array'; rows: number; cols: number; split?: number }
  | { type: 'groups'; groups: number; size: number }
  /** Een donut of strook in gelijke stukken, `filled` stukken gekleurd. */
  | { type: 'fraction'; parts: number; filled: number; shape?: 'donut' | 'bar'; wholes?: number }
  /** Meerdere stroken onder elkaar om breuken te vergelijken. */
  | { type: 'bars'; items: { n: number; d: number }[] }
  | { type: 'numberline'; min: number; max: number; step: number; labelEvery?: number; marks: { v: number; label?: string; arrow?: boolean }[]; decimals?: number; fracDen?: number }
  | { type: 'hundred'; filled: number }
  | { type: 'clock'; h: number; m: number; digital?: boolean }
  /** Verhoudingstabel of rekentabel: rijen met cellen, `null` = leeg vakje (vraagteken). */
  | { type: 'table'; head?: string[]; rows: (string | null)[][]; arrows?: string[] }
  /** Kolomsgewijs rekenen: getallen rechts uitgelijnd. */
  | { type: 'column'; op: '+' | '−' | '×'; lines: string[]; result: string; carry?: string }
  /** Rechthoekmodel voor grotere vermenigvuldigingen: rijen × kolommen in delen. */
  | { type: 'area'; a: number[]; b: number[] }
  | { type: 'place'; value: string; cols: string[] }
  /** Het metriek trapje. */
  | { type: 'stairs'; units: string[]; from: string; to: string }
  | { type: 'rect'; w: number; h: number; unit: string; grid?: boolean }
  /** Staartdeling: stappen van "happen". */
  | { type: 'division'; dividend: number; divisor: number; steps: { take: number; times: number; rest: number }[] }
  | { type: 'coins'; cents: number[] };

export interface Problem {
  /** Canoniek kenmerk: twee opgaven met dezelfde key zijn dezelfde som. */
  key: string;
  blockId: string;
  level: number;
  tokens: Token[];
  /** Tekst voor voorlezen, het ouderportaal en foutanalyse, bijv. "7 × 8 = ?" */
  text: string;
  /** Het goede antwoord, canoniek genoteerd (zie answers.ts). */
  answer: string;
  kind: AnswerKind;
  /** Breuken: elk gelijkwaardig antwoord telt als goed (2/4 = 1/2). */
  equivalent?: boolean;
  /** Vraagzin boven de som, bijv. bij verhaalsommen of "Welk getal hoort bij de pijl?" */
  prompt?: string;
  /** Plaatje dat bij de vraag hoort (klok, getallenlijn, honderdveld…). */
  figure?: Model;
  /** Vaste knoppen bij kind 'choice', in deze volgorde. */
  choices?: string[];
  /** Korte weergave voor het bijtje of de smiley, bijv. "48 × 7". Zonder label: niet voor sets. */
  label?: string;
  /** Eenheid achter het antwoordvak, bijv. "cm". */
  unit?: string;
  /** Labels voor foutanalyse, bijv. feit:7x8, tafel:7, vorm:product */
  tags: string[];
  /** Model bij de uitleg van de denkstap. */
  model?: Model;
  hint: string;
  /** Stap-voor-stap uitleg. */
  steps: string[];
  /** Foute maar aannemelijke antwoorden, voor kiesvormen. */
  distractors: string[];
  /** Alleen bij tafels: de factoren en de vorm. */
  a?: number;
  b?: number;
  form?: 'product' | 'missing';
}

export interface GenerateOptions {
  level: number; // 1..5
  rng: Rng;
  /** Keys die deze sessie al gebruikt zijn. */
  seen?: Set<string>;
  /** Extra gewicht per tafelfeit ("7x8"), zodat zwakke feiten vaker komen. */
  factWeight?: (fact: string) => number;
  /** Forceer een vorm (alleen tafels). */
  form?: 'product' | 'missing';
}

export type Generator = (opts: GenerateOptions) => Problem;

export interface LessonSpec {
  /** Welke tafels/onderdelen de uitleg gebruikt. */
  focus: number[];
  strategy: 'groepjes' | 'verdubbelen' | 'splitsen' | 'omdraaien';
}

/** Uitleg voor de niet-tafel-bouwstenen: Zoem legt uit, daarna een voorbeeld stap voor stap. */
export interface TeachSpec {
  /** Wat is het en waarom? Twee of drie zinnen, concreet. */
  intro: string;
  /** De kern van de strategie in één zin (ook voor "Weet je nog?"). */
  tip: string;
}

export interface Block {
  id: string;
  domain: DomainId;
  name: string;
  short: string;
  prereqs: string[];
  /** Automatiseren: snelheid telt mee voor beheersing (niet voor beloning). */
  fluency?: boolean;
  generator?: Generator; // ontbreekt = nog niet gebouwd
  /** Tafeluitleg (bloemen en rechthoekmodel). */
  lesson?: LessonSpec;
  /** Algemene uitleg. */
  teach?: TeachSpec;
  /** Geschikt voor bijtjes en smileys (korte sommen met unieke uitkomsten). */
  sets?: boolean;
  sticker: { emoji: string; color: string };
}
