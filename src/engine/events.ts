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
  answer: number;
  /** Eerste gegeven antwoord. */
  given: number;
  /** Goed bij de eerste poging. */
  correct: boolean;
  tries: number;
  hintUsed: boolean;
  ms: number;
  level: number;
  tags: string[];
  /** Fase waarin de opgave werd gemaakt. */
  stage: 'warmup' | 'begeleid' | 'zelfstandig' | 'mix' | 'spel' | 'instap';
  mode: 'toetsen' | 'kiezen' | 'bijen' | 'erbij';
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

export type AppEvent = AttemptEvent | LessonEvent | PlacementEvent | SessionEvent;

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
