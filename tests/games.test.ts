import { describe, expect, it } from 'vitest';
import { CHOOSE_AFTER, GAMES, gameOfTheDay, gamesPlayed, bestScores } from '../src/games';
import type { AppEvent, GameEvent } from '../src/engine/events';
import { DAY } from '../src/engine/events';
import { computeProgress, practiceList } from '../src/engine/progress';

const T0 = new Date('2026-12-14T15:00:00').getTime();

function played(gameId: string, ts: number, best: number | null = 5): GameEvent {
  return { type: 'game', id: `s${ts}:${gameId}`, ts, sessionId: `s${ts}`, gameId, plays: 1, best };
}

describe('beloningsspelletjes', () => {
  it('heeft minstens 14 verschillende spelletjes (meer dan er in de doos passen)', () => {
    expect(GAMES.length).toBeGreaterThanOrEqual(14);
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    expect(CHOOSE_AFTER).toBe(10);
  });

  it('geeft elke dag een ander spel, en eerst alles wat nog nieuw is', () => {
    const events: AppEvent[] = [];
    const seen: string[] = [];
    for (let d = 0; d < GAMES.length; d++) {
      const now = T0 + d * DAY;
      const g = gameOfTheDay(events, now);
      expect(seen).not.toContain(g.id);
      seen.push(g.id);
      events.push(played(g.id, now));
    }
    expect(new Set(seen).size).toBe(GAMES.length);
    // Daarna: nooit hetzelfde als gisteren, en het langst-niet-gespeelde eerst
    let prev = seen[seen.length - 1];
    for (let d = GAMES.length; d < GAMES.length * 3; d++) {
      const now = T0 + d * DAY;
      const g = gameOfTheDay(events, now);
      expect(g.id).not.toBe(prev);
      events.push(played(g.id, now));
      prev = g.id;
    }
  });

  it('blijft de hele dag hetzelfde spel, ook na het spelen', () => {
    const events: AppEvent[] = [played('fladderbij', T0 - DAY)];
    const a = gameOfTheDay(events, T0);
    events.push(played(a.id, T0));
    const b = gameOfTheDay(events, T0 + 60_000);
    expect(b.id).toBe(a.id);
  });

  it('telt gespeelde spelletjes en beste scores (ook "minder is beter")', () => {
    const events: AppEvent[] = [played('geheugenraat', T0, 14), played('geheugenraat', T0 + DAY, 11), played('fladderbij', T0, 3), played('fladderbij', T0 + DAY, 9)];
    expect(gamesPlayed(events)).toBe(4);
    const best = bestScores(events);
    expect(best.geheugenraat).toBe(11);
    expect(best.fladderbij).toBe(9);
  });
});

describe('oefenlijstje', () => {
  it('toont lastige feiten en feiten die "van de lijst af" zijn', () => {
    const ev = (fact: string, correct: boolean, i: number): AppEvent => ({
      type: 'attempt', id: `${fact}-${i}`, ts: T0 + i * 1000, sessionId: 's', blockId: 'T3', key: `p:${fact}`, text: '', answer: 1,
      given: correct ? 1 : 2, correct, tries: correct ? 1 : 2, hintUsed: !correct, ms: 3000, level: 2, tags: [`feit:${fact}`], stage: 'zelfstandig', mode: 'toetsen',
    });
    const events: AppEvent[] = [];
    let i = 0;
    [false, true, false, false].forEach((c) => events.push(ev('7x8', c, i++)));
    [false, false, true, true, true, true].forEach((c) => events.push(ev('6x7', c, i++)));
    [true, true, true].forEach((c) => events.push(ev('2x5', c, i++)));
    const list = practiceList(computeProgress(events));
    expect(list.needs).toEqual(['7x8']);
    expect(list.solid).toEqual(['6x7']);
  });
});

import { Director } from '../src/engine/director';
import { createRng } from '../src/lib/rng';

describe('afwisseling bijen en smileys', () => {
  it('wisselt in het oefenen af tussen bijen- en smiley-rondes, met unieke uitkomsten', () => {
    const d = new Director(computeProgress([]), 'T1', createRng(3));
    const modes = new Set<string>();
    for (let i = 0; i < 18; i++) {
      const item = d.next('oefenen');
      modes.add(item.mode);
      if (item.mode === 'smileys') {
        expect(item.problems.length).toBeGreaterThanOrEqual(3);
        expect(new Set(item.problems.map((p) => p.answer)).size).toBe(item.problems.length);
      }
    }
    expect(modes.has('bijen')).toBe(true);
    expect(modes.has('smileys')).toBe(true);
  });
});
