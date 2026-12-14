import type { ComponentType } from 'react';

/** Wat elk beloningsspelletje van de host krijgt. */
export interface GameProps {
  /** Willekeur per potje (voorspelbaar, handig voor testen). */
  seed: number;
  reduced: boolean;
  /** Pauzeknop of iPad op slot: het spel bevriest. */
  paused: boolean;
  /** Tussenstand doorgeven (voor de host en de eindkaart). */
  onScore(score: number): void;
  /** Het potje is afgelopen. `text` is een korte zin voor de eindkaart. */
  onOver(result: { score: number; text: string }): void;
  onActivity(): void;
}

export interface GameDef {
  id: string;
  name: string;
  /** Eén zin: wat is het? */
  tagline: string;
  /** Eén zin: hoe speel je het? */
  howTo: string;
  kind: 'actie' | 'puzzel' | 'denken';
  /** Woord achter de score, bijv. "punten" of "zetten". */
  unit: string;
  /** Bij puzzels met zetten is minder beter. */
  lowerIsBetter?: boolean;
  /** Twee kleuren voor het icoon. */
  colors: [string, string];
  Component: ComponentType<GameProps>;
}
