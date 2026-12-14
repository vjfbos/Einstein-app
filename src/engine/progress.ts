import { BLOCKS, BLOCK_BY_ID, LEARNING_ORDER } from '../curriculum/blocks';
import type { AppEvent, AttemptEvent } from './events';
import { DAY, dayKey, daysBetween } from './events';

export type Phase = 'locked' | 'begrijpen' | 'begeleid' | 'zelfstandig' | 'beheerst';

export const MASTERY_WINDOW = 20;
export const MASTERY_RATE = 0.85;
export const GUIDED_WINDOW = 10;
export const GUIDED_NEEDED = 8;
export const FAST_MS = 5000;
export const FAST_SHARE = 0.6;
export const REVIEW_SIZE = 5;
export const REVIEW_PASS = 0.7;
/** Spaced repetition: dagen tot de volgende herhaling per stap. */
export const SR_INTERVALS = [1, 3, 7, 14, 30];

export interface BlockProgress {
  id: string;
  phase: Phase;
  level: number;
  attempts: number;
  correct: number;
  /** Laatste opgaven in de zelfstandige fase. */
  recent: { ok: boolean; day: string; fast: boolean | null }[];
  guided: boolean[];
  everMastered: boolean;
  masteredAt?: number;
  srStage: number;
  nextDue?: number;
  review: boolean[];
  lastSeen?: number;
  /** Voortgang naar beheersing, 0..1 (voor de voortgangsbalk). */
  readiness: number;
}

export interface FactStat {
  attempts: number;
  correct: number;
  totalMs: number;
  last: boolean[]; // laatste 6
}

export interface Progress {
  blocks: Record<string, BlockProgress>;
  facts: Record<string, FactStat>;
  attempts: AttemptEvent[];
}

function emptyBlock(id: string): BlockProgress {
  return {
    id, phase: 'begrijpen', level: 1, attempts: 0, correct: 0, recent: [], guided: [],
    everMastered: false, srStage: 0, review: [], readiness: 0,
  };
}

/** Adaptief niveau: 3 goed op rij = omhoog, 2 fout in de laatste 5 = omlaag. */
interface LevelState { streak: number; window: boolean[] }

export function computeProgress(events: AppEvent[], levelOffset = 0): Progress {
  const sorted = [...events].sort((a, b) => a.ts - b.ts);
  const blocks: Record<string, BlockProgress> = {};
  const levels: Record<string, LevelState> = {};
  const facts: Record<string, FactStat> = {};
  const attempts: AttemptEvent[] = [];
  const get = (id: string) => (blocks[id] ??= emptyBlock(id));

  for (const ev of sorted) {
    if (ev.type === 'placement') {
      const b = get(ev.blockId);
      if (ev.passed && !b.everMastered) {
        markMastered(b, ev.ts);
        b.level = Math.max(b.level, 4);
      }
      continue;
    }
    if (ev.type === 'lesson') {
      const b = get(ev.blockId);
      if (b.phase === 'begrijpen') b.phase = 'begeleid';
      continue;
    }
    if (ev.type !== 'attempt') continue;
    attempts.push(ev);
    const b = get(ev.blockId);
    b.attempts++;
    if (ev.correct) b.correct++;
    b.lastSeen = ev.ts;

    // Feitstatistiek (tafelfeiten)
    for (const tag of ev.tags) {
      if (!tag.startsWith('feit:')) continue;
      const f = (facts[tag.slice(5)] ??= { attempts: 0, correct: 0, totalMs: 0, last: [] });
      f.attempts++;
      if (ev.correct) f.correct++;
      f.totalMs += ev.ms;
      f.last = [...f.last, ev.correct].slice(-6);
    }

    if (ev.stage === 'instap') continue;

    // Adaptief niveau
    const ls = (levels[ev.blockId] ??= { streak: 0, window: [] });
    ls.window = [...ls.window, ev.correct].slice(-5);
    ls.streak = ev.correct ? ls.streak + 1 : 0;
    if (ls.streak >= 3 && b.level < 5) {
      b.level++;
      ls.streak = 0;
      ls.window = [];
    } else if (ls.window.filter((x) => !x).length >= 2 && b.level > 1) {
      b.level--;
      ls.streak = 0;
      ls.window = [];
    }

    // Fasen
    if (b.phase === 'begrijpen' || b.phase === 'begeleid') {
      // Zonder uitleg (bijv. via warming-up) telt het als begeleid oefenen.
      b.phase = 'begeleid';
      b.guided = [...b.guided, ev.correct].slice(-GUIDED_WINDOW);
      if (b.guided.length >= GUIDED_WINDOW && b.guided.filter(Boolean).length >= GUIDED_NEEDED) {
        b.phase = 'zelfstandig';
      }
    } else if (b.phase === 'zelfstandig') {
      const fast = ev.mode === 'toetsen' || ev.mode === 'kiezen' ? ev.ms <= FAST_MS : null;
      b.recent = [...b.recent, { ok: ev.correct, day: dayKey(ev.ts), fast }].slice(-MASTERY_WINDOW);
      if (isMastered(b)) markMastered(b, ev.ts);
    } else if (b.phase === 'beheerst') {
      if (b.nextDue !== undefined && ev.ts >= b.nextDue) {
        b.review.push(ev.correct);
        if (b.review.length >= REVIEW_SIZE) {
          const rate = b.review.filter(Boolean).length / b.review.length;
          b.review = [];
          if (rate >= REVIEW_PASS) {
            b.srStage = Math.min(SR_INTERVALS.length - 1, b.srStage + 1);
            b.nextDue = ev.ts + SR_INTERVALS[b.srStage] * DAY;
          } else {
            b.phase = 'zelfstandig';
            b.recent = [];
          }
        }
      }
    }
  }

  // Bouwstenen zonder gebeurtenissen: open of op slot
  for (const block of BLOCKS) {
    const b = get(block.id);
    if (b.attempts === 0 && !b.everMastered && b.phase === 'begrijpen') {
      const open = block.prereqs.every((p) => blocks[p]?.everMastered);
      if (!open) b.phase = 'locked';
    }
    b.level = clampLevel(b.level + levelOffset);
    b.readiness = readiness(b);
  }

  return { blocks, facts, attempts };
}

function clampLevel(l: number) {
  return Math.min(5, Math.max(1, l));
}

function isMastered(b: BlockProgress): boolean {
  if (b.recent.length < MASTERY_WINDOW) return false;
  const ok = b.recent.filter((r) => r.ok).length;
  if (ok / b.recent.length < MASTERY_RATE) return false;
  const days = new Set(b.recent.map((r) => r.day));
  if (days.size < 2) return false;
  if (BLOCK_BY_ID[b.id]?.fluency) {
    const timed = b.recent.filter((r) => r.ok && r.fast !== null);
    if (timed.length >= 5) {
      const fastShare = timed.filter((r) => r.fast).length / timed.length;
      if (fastShare < FAST_SHARE) return false;
    }
  }
  return true;
}

function markMastered(b: BlockProgress, ts: number) {
  b.phase = 'beheerst';
  b.everMastered = true;
  b.masteredAt ??= ts;
  b.srStage = 0;
  b.nextDue = ts + SR_INTERVALS[0] * DAY;
  b.review = [];
}

function readiness(b: BlockProgress): number {
  switch (b.phase) {
    case 'locked': return 0;
    case 'begrijpen': return 0.05;
    case 'begeleid': return 0.1 + 0.25 * (b.guided.filter(Boolean).length / GUIDED_NEEDED);
    case 'zelfstandig': {
      const ok = b.recent.filter((r) => r.ok).length;
      return Math.min(0.97, 0.35 + 0.6 * (ok / (MASTERY_WINDOW * MASTERY_RATE)));
    }
    case 'beheerst': return 1;
  }
}

/** Bouwstenen die klaar zijn voor herhaling (spaced repetition). */
export function dueBlocks(p: Progress, now: number): string[] {
  return Object.values(p.blocks)
    .filter((b) => b.phase === 'beheerst' && b.nextDue !== undefined && b.nextDue <= now && BLOCK_BY_ID[b.id]?.generator)
    .sort((a, b) => (a.nextDue ?? 0) - (b.nextDue ?? 0))
    .map((b) => b.id);
}

/**
 * De bouwsteen van vandaag: eerst een lopende, anders een nieuwe die open is.
 * Met focusdomeinen komen nieuwe bouwstenen bij voorkeur uit die domeinen.
 */
export function currentBlock(p: Progress, focus: string[] = []): string | null {
  const rank = (id: string) => { const i = LEARNING_ORDER.indexOf(id); return i < 0 ? 999 : i; };
  const built = BLOCKS.filter((b) => b.generator).sort((a, b) => rank(a.id) - rank(b.id));
  const inFocus = (id: string) => focus.length === 0 || focus.includes(BLOCK_BY_ID[id].domain);
  const running = built.filter((b) => ['begeleid', 'zelfstandig'].includes(p.blocks[b.id]?.phase));
  const runFocus = running.find((b) => inFocus(b.id));
  if (runFocus) return runFocus.id;
  const open = built.filter((b) => p.blocks[b.id]?.phase === 'begrijpen');
  const openFocus = open.find((b) => inFocus(b.id));
  return openFocus?.id ?? running[0]?.id ?? open[0]?.id ?? null;
}

/** Gewicht per tafelfeit: zwakke en nieuwe feiten komen vaker. */
export function factWeight(p: Progress): (fact: string) => number {
  return (fact) => {
    const f = p.facts[fact];
    if (!f) return 1.3;
    const recentWrong = f.last.filter((x) => !x).length;
    const slow = f.attempts > 0 && f.totalMs / f.attempts > FAST_MS ? 0.5 : 0;
    return 1 + recentWrong * 1.2 + slow;
  };
}

// ── Streak en tijd ──────────────────────────────────────────────

export interface Streak {
  current: number;
  longest: number;
  practicedToday: boolean;
  /** Er is gisteren niet geoefend, maar de reeks loopt nog (rustdag). */
  usingRestDay: boolean;
}

/** Een dag telt mee bij een afgeronde sessie of minstens 10 minuten oefenen. */
export function practiceDays(events: AppEvent[]): string[] {
  const perDay = new Map<string, { ms: number; done: boolean }>();
  for (const e of events) {
    if (e.type !== 'session') continue;
    const k = dayKey(e.ts);
    const d = perDay.get(k) ?? { ms: 0, done: false };
    d.ms += e.activeMs;
    d.done ||= e.completed;
    perDay.set(k, d);
  }
  return [...perDay.entries()].filter(([, d]) => d.done || d.ms >= 10 * 60 * 1000).map(([k]) => k).sort();
}

/** Vriendelijke streak: één gemiste dag tussen twee oefendagen mag. */
export function computeStreak(days: string[], today: string): Streak {
  if (days.length === 0) return { current: 0, longest: 0, practicedToday: false, usingRestDay: false };
  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const gap = daysBetween(days[i - 1], days[i]);
    run = gap <= 2 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  const last = days[days.length - 1];
  const sinceLast = daysBetween(last, today);
  const alive = sinceLast <= 2;
  return {
    current: alive ? run : 0,
    longest,
    practicedToday: sinceLast === 0,
    usingRestDay: alive && sinceLast === 2,
  };
}

/** Actieve oefentijd per dag (ms). */
export function timePerDay(events: AppEvent[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of events) if (e.type === 'session') m.set(dayKey(e.ts), (m.get(dayKey(e.ts)) ?? 0) + e.activeMs);
  return m;
}

export function totalDonuts(events: AppEvent[]): number {
  return events.reduce((s, e) => s + (e.type === 'session' ? e.donuts : 0), 0);
}

/**
 * Oefenlijstje voor Jolie: tafelfeiten die nu extra vaak langskomen, en feiten die eerst lastig
 * waren maar nu goed gaan ("van de lijst af"). Bewust per som, nooit "je bent slecht in…".
 */
export function practiceList(p: Progress, limit = 6): { needs: string[]; solid: string[] } {
  const needs: { fact: string; w: number }[] = [];
  const solid: string[] = [];
  for (const [fact, f] of Object.entries(p.facts)) {
    const recentWrong = f.last.slice(-4).filter((x) => !x).length;
    const everWrong = f.attempts - f.correct;
    if (recentWrong >= 2) needs.push({ fact, w: recentWrong / f.last.length });
    else if (everWrong >= 2 && f.last.length >= 4 && f.last.slice(-4).every(Boolean)) solid.push(fact);
  }
  needs.sort((a, b) => b.w - a.w);
  return { needs: needs.slice(0, limit).map((n) => n.fact), solid: solid.slice(0, 4) };
}

/** "7x8" → "7 × 8" */
export function factLabel(fact: string): string {
  return fact.replace('x', ' × ');
}
