/**
 * Alle voortgang is een logboek van gebeurtenissen dat alleen wordt aangevuld.
 * Beheersing, niveaus, foutpatronen en statistieken worden daaruit berekend.
 * Daardoor kan synchroniseren later zonder conflicten (vereniging op id).
 */
export interface AttemptEvent {
  type: 'attempt';
  id: string;
  ts: number;
  sessionId: string;
  blockId: string;
  key: string;
  text: string;
  /** Oude gebeurtenissen hebben getallen, nieuwe tekst (zie curriculum/answers.ts). */
  answer: number | string;
  /** Eerste gegeven antwoord. */
  given: number | string;
  /** Goed bij de eerste poging. */
  correct: boolean;
  tries: number;
  hintUsed: boolean;
  ms: number;
  level: number;
  tags: string[];
  /** Fase waarin de opgave werd gemaakt. */
  stage: 'warmup' | 'begeleid' | 'zelfstandig' | 'mix' | 'spel' | 'instap';
  mode: 'toetsen' | 'kiezen' | 'bijen' | 'erbij' | 'smileys';
  misconception?: string | null;
}

export interface LessonEvent {
  type: 'lesson';
  id: string;
  ts: number;
  blockId: string;
}

export interface PlacementEvent {
  type: 'placement';
  id: string;
  ts: number;
  blockId: string;
  passed: boolean;
}

export interface SessionEvent {
  type: 'session';
  id: string; // = sessionId
  ts: number; // start
  end: number;
  activeMs: number;
  items: number;
  correct: number;
  completed: boolean;
  donuts: number;
  blockId: string;
}

/** Een beloningsspelletje gespeeld (één per sessie per spel; bijgewerkt na elk potje). */
export interface GameEvent {
  type: 'game';
  id: string; // = `${sessionId}:${gameId}`
  ts: number;
  sessionId: string;
  gameId: string;
  plays: number;
  /** Beste score in deze sessie (null als er nog geen potje af is). */
  best: number | null;
}

export type AppEvent = AttemptEvent | LessonEvent | PlacementEvent | SessionEvent | GameEvent;

export const DAY = 24 * 60 * 60 * 1000;

/** Lokale datum als "2026-12-14". */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Aantal kalenderdagen tussen twee dagkeys. */
export function daysBetween(a: string, b: string): number {
  const pa = new Date(`${a}T12:00:00`).getTime();
  const pb = new Date(`${b}T12:00:00`).getTime();
  return Math.round((pb - pa) / DAY);
}
