import type { Rng } from '../lib/rng';

export type DomainId = 'O' | 'T' | 'V' | 'D' | 'G' | 'B' | 'K' | 'P' | 'R' | 'M' | 'TG' | 'VS';

export interface Domain {
  id: DomainId;
  name: string;
  emoji: string; // alleen voor het ouderportaal
}

/** Een stukje van een som zoals het op het scherm staat. */
export type Token =
  | { t: 'num'; v: number }
  | { t: 'op'; v: '×' | ':' | '+' | '−' | '=' }
  | { t: 'blank' };

/** Het visuele model waarmee de denkstap wordt uitgelegd. */
export type Model =
  | { type: 'array'; rows: number; cols: number; split?: number }
  | { type: 'groups'; groups: number; size: number };

export interface Problem {
  /** Canoniek kenmerk: twee opgaven met dezelfde key zijn dezelfde som. */
  key: string;
  blockId: string;
  level: number;
  tokens: Token[];
  /** Tekst voor voorlezen en het ouderportaal, bijv. "7 × 8 = ?" */
  text: string;
  answer: number;
  /** Labels voor foutanalyse, bijv. feit:7x8, tafel:7, tafel:8, vorm:product */
  tags: string[];
  model: Model;
  hint: string;
  /** Stap-voor-stap uitleg (regels) bij de visuele uitleg. */
  steps: string[];
  /** Foute maar aannemelijke antwoorden, voor kiesvormen. */
  distractors: number[];
  /** De factoren, voor het bijenspel en foutpatronen. */
  a: number;
  b: number;
  form: 'product' | 'missing';
}

export interface GenerateOptions {
  level: number; // 1..5
  rng: Rng;
  /** Keys die deze sessie al gebruikt zijn. */
  seen?: Set<string>;
  /** Extra gewicht per tafelfeit ("7x8"), zodat zwakke feiten vaker komen. */
  factWeight?: (fact: string) => number;
  /** Forceer een vorm (bijv. bij het bijenspel). */
  form?: Problem['form'];
}

export type Generator = (opts: GenerateOptions) => Problem;

export interface LessonSpec {
  /** Welke tafels/onderdelen de uitleg gebruikt. */
  focus: number[];
  strategy: 'groepjes' | 'verdubbelen' | 'splitsen' | 'omdraaien';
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
  lesson?: LessonSpec;
  sticker: { emoji: string; color: string };
}
