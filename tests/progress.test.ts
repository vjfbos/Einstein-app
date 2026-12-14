import { describe, expect, it } from 'vitest';
import type { AppEvent, AttemptEvent } from '../src/engine/events';
import { DAY, dayKey } from '../src/engine/events';
import { computeProgress, computeStreak, currentBlock } from '../src/engine/progress';
import { detectPatterns } from '../src/engine/patterns';
import { planSession } from '../src/engine/director';

const T0 = new Date('2026-12-01T16:00:00').getTime();
let n = 0;
function attempt(blockId: string, correct: boolean, ts: number, extra: Partial<AttemptEvent> = {}): AttemptEvent {
  return {
    type: 'attempt', id: `a${n++}`, ts, sessionId: extra.sessionId ?? dayKey(ts), blockId, key: 'p:7x8', text: '7 × 8 = ?',
    answer: 56, given: correct ? 56 : 48, correct, tries: 1, hintUsed: false, ms: 3000, level: 2,
    tags: ['feit:7x8', 'tafel:7', 'tafel:8'], stage: 'zelfstandig', mode: 'toetsen', ...extra,
  };
}

describe('beheersing', () => {
  it('T1 staat open, T2 op slot', () => {
    const p = computeProgress([]);
    expect(p.blocks.T1.phase).toBe('begrijpen');
    expect(p.blocks.T2.phase).toBe('locked');
  });

  it('uitleg → begeleid → zelfstandig → beheerst (85% over 2 dagen)', () => {
    const ev: AppEvent[] = [{ type: 'lesson', id: 'l', ts: T0, blockId: 'T1' }];
    for (let i = 0; i < 10; i++) ev.push(attempt('T1', true, T0 + i * 1000));
    let p = computeProgress(ev);
    expect(p.blocks.T1.phase).toBe('zelfstandig');
    // 20 opgaven op één dag: nog niet beheerst
    for (let i = 0; i < 20; i++) ev.push(attempt('T1', i % 10 !== 0, T0 + 60_000 + i * 1000));
    p = computeProgress(ev);
    expect(p.blocks.T1.phase).toBe('zelfstandig');
    // Volgende dag nog wat goed: wel beheerst
    for (let i = 0; i < 5; i++) ev.push(attempt('T1', true, T0 + DAY + i * 1000));
    p = computeProgress(ev);
    expect(p.blocks.T1.phase).toBe('beheerst');
    expect(p.blocks.T2.phase).toBe('begrijpen');
  });

  it('onder 85% blijft zelfstandig', () => {
    const ev: AppEvent[] = [{ type: 'lesson', id: 'l', ts: T0, blockId: 'T1' }];
    for (let i = 0; i < 10; i++) ev.push(attempt('T1', true, T0 + i));
    for (let d = 0; d < 3; d++) for (let i = 0; i < 10; i++) ev.push(attempt('T1', i % 4 !== 0, T0 + d * DAY + 1000 + i));
    expect(computeProgress(ev).blocks.T1.phase).toBe('zelfstandig');
  });

  it('te traag bij een tafel = nog niet geautomatiseerd', () => {
    const ev: AppEvent[] = [{ type: 'lesson', id: 'l', ts: T0, blockId: 'T1' }];
    for (let i = 0; i < 10; i++) ev.push(attempt('T1', true, T0 + i));
    for (let d = 0; d < 2; d++) for (let i = 0; i < 12; i++) ev.push(attempt('T1', true, T0 + d * DAY + 1000 + i, { ms: 9000 }));
    expect(computeProgress(ev).blocks.T1.phase).toBe('zelfstandig');
  });

  it('herhaling na beheersing: slecht → terug naar oefenen', () => {
    const ev: AppEvent[] = [{ type: 'placement', id: 'pl', ts: T0, blockId: 'T1', passed: true }];
    expect(computeProgress(ev).blocks.T1.phase).toBe('beheerst');
    for (let i = 0; i < 5; i++) ev.push(attempt('T1', i === 0, T0 + 2 * DAY + i, { stage: 'warmup' }));
    const p = computeProgress(ev);
    expect(p.blocks.T1.phase).toBe('zelfstandig');
    expect(p.blocks.T1.everMastered).toBe(true);
  });

  it('herhaling goed → volgende herhaling verder weg', () => {
    const ev: AppEvent[] = [{ type: 'placement', id: 'pl', ts: T0, blockId: 'T1', passed: true }];
    for (let i = 0; i < 5; i++) ev.push(attempt('T1', true, T0 + 2 * DAY + i, { stage: 'warmup' }));
    const b = computeProgress(ev).blocks.T1;
    expect(b.srStage).toBe(1);
    expect(b.nextDue).toBe(T0 + 2 * DAY + 4 + 3 * DAY);
  });

  it('adaptief niveau gaat omhoog en omlaag', () => {
    const ev: AppEvent[] = [];
    for (let i = 0; i < 6; i++) ev.push(attempt('T3', true, T0 + i));
    expect(computeProgress(ev).blocks.T3.level).toBe(3);
    ev.push(attempt('T3', false, T0 + 10), attempt('T3', false, T0 + 11));
    expect(computeProgress(ev).blocks.T3.level).toBe(2);
  });

  it('focus kiest een bouwsteen uit het gekozen domein', () => {
    const p = computeProgress([]);
    expect(currentBlock(p)).toBe('T1');
    expect(currentBlock(p, ['T'])).toBe('T1');
  });
});

describe('streak', () => {
  it('één gemiste dag mag', () => {
    const s = computeStreak(['2026-12-10', '2026-12-11', '2026-12-13'], '2026-12-14');
    expect(s.current).toBe(3);
    expect(s.practicedToday).toBe(false);
  });
  it('twee gemiste dagen breken de reeks, het record blijft', () => {
    const s = computeStreak(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-13'], '2026-12-13');
    expect(s.current).toBe(1);
    expect(s.longest).toBe(3);
  });
  it('rustdag wordt gemeld', () => {
    const s = computeStreak(['2026-12-12'], '2026-12-14');
    expect(s.current).toBe(1);
    expect(s.usingRestDay).toBe(true);
    expect(computeStreak(['2026-12-11'], '2026-12-14').current).toBe(0);
  });
});

describe('foutpatronen in de tijd', () => {
  it('meldt moeite met ×7 en een buurfeit-patroon', () => {
    const ev: AttemptEvent[] = [];
    for (let i = 0; i < 12; i++)
      ev.push(attempt('T3', i % 2 === 0, T0 + i * 1000, { sessionId: i < 6 ? 's1' : 's2', misconception: i % 2 === 0 ? null : 'buurfeit' }));
    const pats = detectPatterns(ev, T0 + DAY);
    expect(pats.map((p) => p.text)).toEqual(expect.arrayContaining([expect.stringContaining('×7'), expect.stringContaining('buurfeit')]));
  });
});

describe('sessieplan', () => {
  it('30 minuten = 25 les + 5 spel', () => {
    const { segments, rewardMs } = planSession({ minutes: 30, newLesson: true });
    const total = segments.reduce((s, x) => s + x.budgetMs, 0);
    expect(total).toBe(25 * 60_000);
    expect(rewardMs).toBe(5 * 60_000);
  });
});
