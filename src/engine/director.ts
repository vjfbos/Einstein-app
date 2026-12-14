import { BLOCK_BY_ID } from '../curriculum/blocks';
import { buildProblem } from '../curriculum/generators/tables';
import type { Problem } from '../curriculum/types';
import type { Rng } from '../lib/rng';
import type { AttemptEvent } from './events';
import { dueBlocks, factWeight, type Progress } from './progress';

export type SegmentKind = 'warmup' | 'uitleg' | 'oefenen' | 'mix';

export interface Segment {
  kind: SegmentKind;
  title: string;
  budgetMs: number;
}

export type ItemMode = AttemptEvent['mode'];

export interface Item {
  mode: ItemMode;
  stage: AttemptEvent['stage'];
  /** Eén som, of meerdere bij het bijenspel. */
  problems: Problem[];
  /** Model en hintknop direct zichtbaar (begeleid oefenen). */
  guided: boolean;
  /** Een herkansing van een eerder foute som. */
  retry?: boolean;
}

export interface PlanOptions {
  minutes: number;
  newLesson: boolean;
}

/** Tijdsverdeling van de les. Het beloningsspel komt daar nog bij. */
export function planSession({ minutes, newLesson }: PlanOptions): { segments: Segment[]; rewardMs: number } {
  const rewardMin = minutes >= 20 ? 5 : 3;
  const lesMs = (minutes - rewardMin) * 60_000;
  const warm = Math.round(lesMs * 0.15);
  const mix = Math.round(lesMs * 0.22);
  const uitleg = newLesson ? Math.round(lesMs * 0.2) : 30_000;
  const segments: Segment[] = [
    { kind: 'warmup', title: 'Warming-up', budgetMs: warm },
    { kind: 'uitleg', title: newLesson ? 'Nieuwe uitleg' : 'Weet je nog?', budgetMs: uitleg },
    { kind: 'oefenen', title: 'Oefenen', budgetMs: lesMs - warm - mix - uitleg },
    { kind: 'mix', title: 'Mix', budgetMs: mix },
  ];
  return { segments, rewardMs: rewardMin * 60_000 };
}

/**
 * Bepaalt per opgave welke som en welke spelvorm er komt.
 * Houdt bij wat er al geweest is (geen dubbele sommen in een sessie)
 * en zet foute sommen later terug als variant ("nog even").
 */
export class Director {
  readonly seen = new Set<string>();
  private retryQueue: { due: number; problem: Problem }[] = [];
  private count = 0;
  private modeTurn = 0;

  constructor(
    private progress: Progress,
    readonly blockId: string,
    private rng: Rng,
    private now: number = Date.now(),
  ) {}

  setProgress(p: Progress) {
    this.progress = p;
  }

  get itemsServed() {
    return this.count;
  }

  /** Volgende opgave voor een onderdeel. */
  next(kind: Exclude<SegmentKind, 'uitleg'>): Item {
    this.count++;
    // Eerst een herkansing als die aan de beurt is
    const ready = this.retryQueue.findIndex((r) => r.due <= this.count);
    if (ready >= 0 && kind !== 'warmup') {
      const [r] = this.retryQueue.splice(ready, 1);
      return { mode: r.problem.kind === 'choice' ? 'kiezen' : 'toetsen', stage: this.stageFor(r.problem.blockId, kind), problems: [r.problem], guided: false, retry: true };
    }

    if (kind === 'warmup') {
      const blockId = this.warmupBlock();
      const lvl = Math.max(1, this.level(blockId) - 1);
      const p = this.make(blockId, lvl);
      const mode: ItemMode = p.kind === 'choice' || (this.count % 2 === 0 && p.distractors.length >= 2) ? 'kiezen' : 'toetsen';
      return { mode, stage: 'warmup', problems: [p], guided: false };
    }

    const blockId = kind === 'mix' ? this.mixBlock() : this.blockId;
    const phase = this.progress.blocks[blockId]?.phase;
    const guided = kind === 'oefenen' && (phase === 'begeleid' || phase === 'begrijpen');
    const stage = this.stageFor(blockId, kind);
    const lvl = this.level(blockId);
    let mode = this.pickMode(guided, lvl);
    const block = BLOCK_BY_ID[blockId];
    const isTable = Boolean(block?.lesson);
    if (mode === 'erbij' && !isTable) mode = 'kiezen';
    if ((mode === 'bijen' || mode === 'smileys') && !block?.sets) mode = mode === 'bijen' ? 'kiezen' : 'toetsen';

    if (mode === 'bijen' || mode === 'erbij' || mode === 'smileys') {
      const n = mode === 'smileys' ? (lvl <= 2 ? 3 : 4) : lvl <= 2 ? 3 : lvl <= 4 ? 4 : 5;
      const set = this.makeSet(blockId, lvl, n, isTable ? (mode === 'erbij' ? 'missing' : mode === 'smileys' ? undefined : 'product') : undefined);
      if (set.length >= 2) return { mode, stage, problems: set, guided: false };
      set.forEach((p) => this.seen.delete(p.key));
      mode = 'toetsen';
    }
    const p = this.make(blockId, lvl);
    // Keuzevragen (< = >) altijd met knoppen
    if (p.kind === 'choice') mode = 'kiezen';
    if (mode === 'kiezen' && p.distractors.length < 2) mode = 'toetsen';
    return { mode, stage, problems: [p], guided };
  }

  /** Een set sommen met verschillende uitkomsten, voor het bijenspel. */
  makeSet(blockId: string, level: number, n: number, form?: Problem['form']): Problem[] {
    const out: Problem[] = [];
    const answers = new Set<string>();
    for (let tries = 0; out.length < n && tries < 80; tries++) {
      const p = this.generate(blockId, level, form);
      // Alleen korte sommen met een label passen op een bijtje of naast een smiley
      if (!p.label || p.kind === 'choice' || p.figure) continue;
      if (answers.has(p.answer) || out.some((o) => o.key === p.key)) continue;
      out.push(p);
      answers.add(p.answer);
    }
    out.forEach((p) => this.seen.add(p.key));
    return out;
  }

  /** Meld een fout: de som komt over 3 opgaven terug als variant. */
  reportWrong(p: Problem) {
    const variant = this.variantOf(p);
    if (variant) {
      this.seen.add(variant.key);
      this.retryQueue.push({ due: this.count + 3, problem: variant });
    }
  }

  /** Hetzelfde tafelfeit omgedraaid of in een andere vorm; bij andere bouwstenen een vergelijkbare som. */
  variantOf(p: Problem): Problem | null {
    if (p.a === undefined || p.b === undefined || !p.form) {
      if (!BLOCK_BY_ID[p.blockId]?.generator) return null;
      for (let i = 0; i < 6; i++) {
        const v = this.generate(p.blockId, p.level);
        if (!this.seen.has(v.key)) return v;
      }
      return null;
    }
    const options: [number, number, Problem['form']][] = [
      [p.b, p.a, 'product'],
      [p.a, p.b, 'product'],
      [p.a, p.b, 'missing'],
      [p.b, p.a, 'missing'],
    ];
    for (const [a, b, form] of options) {
      if (form === 'missing' && (a === 1 || b === 1)) continue;
      if (!form) continue;
      const v = buildProblem(p.blockId, p.level, a, b, form);
      if (!this.seen.has(v.key)) return v;
    }
    return null;
  }

  private make(blockId: string, level: number): Problem {
    const p = this.generate(blockId, level);
    this.seen.add(p.key);
    return p;
  }

  private generate(blockId: string, level: number, form?: Problem['form']): Problem {
    const gen = BLOCK_BY_ID[blockId]?.generator ?? BLOCK_BY_ID[this.blockId].generator!;
    return gen({ level, rng: this.rng, seen: this.seen, factWeight: factWeight(this.progress), form });
  }

  private level(blockId: string) {
    return this.progress.blocks[blockId]?.level ?? 1;
  }

  private stageFor(blockId: string, kind: SegmentKind): AttemptEvent['stage'] {
    if (kind === 'mix') return 'mix';
    if (kind === 'warmup') return 'warmup';
    const phase = this.progress.blocks[blockId]?.phase;
    return phase === 'begeleid' || phase === 'begrijpen' ? 'begeleid' : 'zelfstandig';
  }

  private pickMode(guided: boolean, level: number): ItemMode {
    this.modeTurn++;
    const cycle: ItemMode[] = guided
      ? ['toetsen', 'kiezen', 'toetsen', 'bijen', 'toetsen', 'smileys']
      : level >= 3
        ? ['toetsen', 'bijen', 'kiezen', 'toetsen', 'smileys', 'toetsen', 'erbij', 'kiezen', 'smileys']
        : ['toetsen', 'bijen', 'kiezen', 'toetsen', 'smileys', 'kiezen'];
    return cycle[(this.modeTurn - 1) % cycle.length];
  }

  /** Warming-up: bouwstenen die aan herhaling toe zijn, anders de bouwsteen van vandaag. */
  private warmupBlock(): string {
    const due = dueBlocks(this.progress, this.now);
    if (due.length > 0) return due[(this.count - 1) % due.length];
    const mastered = this.masteredBuilt();
    if (mastered.length > 0 && this.count % 2 === 0) return this.rng.pick(mastered);
    return this.blockId;
  }

  /** Mix: beheerste stof door elkaar met de bouwsteen van vandaag. */
  private mixBlock(): string {
    const mastered = this.masteredBuilt();
    if (mastered.length === 0) return this.blockId;
    const due = new Set(dueBlocks(this.progress, this.now));
    return this.rng.weighted([...mastered, this.blockId], (id) => (id === this.blockId ? 1.5 : due.has(id) ? 2 : 1));
  }

  private masteredBuilt(): string[] {
    return Object.values(this.progress.blocks)
      .filter((b) => b.everMastered && b.id !== this.blockId && BLOCK_BY_ID[b.id]?.generator)
      .map((b) => b.id);
  }
}
