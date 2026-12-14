import { MISCONCEPTION_TEXT, type MisconceptionId } from '../curriculum/misconceptions';
import type { AttemptEvent } from './events';
import { DAY } from './events';

export interface ErrorPattern {
  id: string;
  /** Voor de ouder, in gewone taal. */
  text: string;
  /** Voor Jolie: welke mini-les erbij hoort. */
  focus: { kind: 'tafel'; tables: number[] } | { kind: 'misvatting'; id: MisconceptionId };
  evidence: string;
}

/** Tafels waar het percentage fout duidelijk hoger ligt. */
export function weakTables(attempts: AttemptEvent[], minAttempts = 8, threshold = 0.25): { table: number; rate: number; n: number }[] {
  const out: { table: number; rate: number; n: number }[] = [];
  for (let t = 2; t <= 10; t++) {
    const tagged = attempts.filter((a) => a.tags.includes(`tafel:${t}`)).slice(-30);
    if (tagged.length < minAttempts) continue;
    const wrong = tagged.filter((a) => !a.correct).length;
    const rate = wrong / tagged.length;
    if (rate >= threshold) out.push({ table: t, rate, n: tagged.length });
  }
  return out.sort((a, b) => b.rate - a.rate);
}

/** Lastigste losse tafelfeiten (voor het ouderportaal). */
export function hardestFacts(attempts: AttemptEvent[], limit = 5): { fact: string; wrong: number; n: number }[] {
  const m = new Map<string, { wrong: number; n: number }>();
  for (const a of attempts.slice(-400)) {
    const tag = a.tags.find((t) => t.startsWith('feit:'));
    if (!tag) continue;
    const f = m.get(tag.slice(5)) ?? { wrong: 0, n: 0 };
    f.n++;
    if (!a.correct) f.wrong++;
    m.set(tag.slice(5), f);
  }
  return [...m.entries()]
    .filter(([, f]) => f.wrong >= 2)
    .map(([fact, f]) => ({ fact, ...f }))
    .sort((a, b) => b.wrong / b.n - a.wrong / a.n || b.wrong - a.wrong)
    .slice(0, limit);
}

/**
 * Foutpatronen: een patroon telt als het minstens 3 keer voorkomt,
 * verspreid over minstens 2 sessies, in de laatste 14 dagen.
 */
export function detectPatterns(attempts: AttemptEvent[], now: number): ErrorPattern[] {
  const recent = attempts.filter((a) => a.ts >= now - 14 * DAY);
  const patterns: ErrorPattern[] = [];

  const weak = weakTables(recent);
  if (weak.length > 0) {
    const tables = weak.slice(0, 3).map((w) => w.table);
    const list = tables.map((t) => `×${t}`);
    const text = `Moeite met ${list.length > 1 ? `${list.slice(0, -1).join(', ')} en ${list[list.length - 1]}` : list[0]}`;
    patterns.push({
      id: `tafel:${tables.join(',')}`,
      text,
      focus: { kind: 'tafel', tables },
      evidence: weak.slice(0, 3).map((w) => `×${w.table}: ${Math.round(w.rate * 100)}% fout (${w.n} sommen)`).join(' · '),
    });
  }

  const byMis = new Map<string, AttemptEvent[]>();
  for (const a of recent) {
    if (!a.misconception) continue;
    byMis.set(a.misconception, [...(byMis.get(a.misconception) ?? []), a]);
  }
  for (const [id, list] of byMis) {
    const sessions = new Set(list.map((a) => a.sessionId));
    if (list.length >= 3 && sessions.size >= 2) {
      const mid = id as MisconceptionId;
      patterns.push({
        id: `mis:${id}`,
        text: capitalize(MISCONCEPTION_TEXT[mid] ?? id),
        focus: { kind: 'misvatting', id: mid },
        evidence: `${list.length}× in ${sessions.size} sessies, bijv. ${list.slice(-2).map((a) => `${a.text.replace(' = ?', '').replace('?', '…')}: ${a.given} i.p.v. ${a.answer}`).join(', ')}`,
      });
    }
  }
  return patterns;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
