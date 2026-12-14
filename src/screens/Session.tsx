import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BLOCK_BY_ID } from '../curriculum/blocks';
import { classifyError } from '../curriculum/misconceptions';
import { Director, planSession, type Item, type Segment } from '../engine/director';
import type { AttemptEvent, SessionEvent } from '../engine/events';
import { currentBlock } from '../engine/progress';
import { detectPatterns } from '../engine/patterns';
import { earnedBees, rewardStats } from '../engine/rewards';
import { createRng, uid } from '../lib/rng';
import { useApp } from '../store/app';
import { useProgress, useTheme } from '../hooks';
import { ExplainModel, ItemPlayer, type ProblemResult } from '../components/ItemPlayer';
import { display } from '../curriculum/answers';
import { BeeFlight } from '../game/BeeFlight';
import { RewardGames } from '../games/RewardGames';
import { SmileyRound } from '../game/SmileyRound';
import { Lesson, exampleProblems } from './Lesson';
import { ZoemSays } from '../components/ZoemSays';
import { ArrayModel } from '../components/ArrayModel';
import { Bee } from '../components/art/Bee';
import { Donut } from '../components/art/Donut';
import { HexSticker, Honeypot } from '../components/art/Misc';
import { sfx } from '../audio/sound';
import { buildProblem, strategyHint } from '../curriculum/generators/tables';

type Stage = 'intro' | 'les' | 'tip' | 'einde' | 'beloning' | 'klaar';

const IDLE_MS = 120_000;

export function Session({ onExit }: { onExit(): void }) {
  const progress = useProgress();
  const theme = useTheme();
  const settings = useApp((s) => s.settings);
  const events = useApp((s) => s.events);
  const addEvents = useApp((s) => s.addEvents);
  const upsertEvent = useApp((s) => s.upsertEvent);

  // Vast voor de hele sessie
  const init = useRef<{
    sessionId: string;
    start: number;
    blockId: string;
    newLesson: boolean;
    segments: Segment[];
    rewardMs: number;
    director: Director;
    beesBefore: Set<string>;
    stickersBefore: Set<string>;
  } | null>(null);
  if (!init.current) {
    const blockId = currentBlock(progress, settings.focus) ?? 'T4';
    const newLesson = progress.blocks[blockId]?.phase === 'begrijpen';
    const { segments, rewardMs } = planSession({ minutes: settings.sessionMinutes, newLesson });
    const stats = rewardStats(events, progress);
    // Nog niets om op te warmen (allereerste bouwsteen)? Dan meteen naar de uitleg.
    const hasMastered = Object.values(progress.blocks).some((b) => b.everMastered && BLOCK_BY_ID[b.id]?.generator);
    if (newLesson && !hasMastered) segments[0] = { ...segments[0], budgetMs: 0 };
    init.current = {
      sessionId: uid(),
      start: Date.now(),
      blockId,
      newLesson,
      segments,
      rewardMs,
      director: new Director(progress, blockId, createRng(Date.now())),
      beesBefore: new Set(earnedBees(stats).map((b) => b.id)),
      stickersBefore: new Set(stats.mastered),
    };
  }
  const S = init.current;
  const block = BLOCK_BY_ID[S.blockId];

  useEffect(() => {
    S.director.setProgress(progress);
  }, [progress, S.director]);

  // ── Geslaagd: een onderdeel is net beheerst → meteen vieren ──
  const celebrated = useRef(new Set(S.stickersBefore));
  const [celebrate, setCelebrate] = useState<string[]>([]);
  const celebrating = useRef(false);
  celebrating.current = celebrate.length > 0;
  useEffect(() => {
    const fresh = Object.values(progress.blocks)
      .filter((b) => b.everMastered && !celebrated.current.has(b.id))
      .map((b) => b.id);
    if (fresh.length === 0) return;
    fresh.forEach((id) => celebrated.current.add(id));
    setCelebrate((c) => [...c, ...fresh]);
    sfx.fanfare();
  }, [progress]);

  const [stage, setStage] = useState<Stage>('intro');
  const [segIdx, setSegIdx] = useState(0);
  const [item, setItem] = useState<Item | null>(null);
  const [paused, setPaused] = useState<false | 'knop' | 'stil'>(false);
  const [activeMs, setActiveMs] = useState(0);
  const [rewardStartMs, setRewardStartMs] = useState<number | null>(null);
  const [results, setResults] = useState<ProblemResult[]>([]);
  const resultsRef = useRef<ProblemResult[]>([]);
  const [donuts, setDonuts] = useState(0);
  const segStart = useRef(0);
  const segBudget = useRef(S.segments[0].budgetMs);
  const lastActivity = useRef(Date.now());
  const active = useRef(0);
  const tipShown = useRef(false);

  const activity = useCallback(() => {
    lastActivity.current = Date.now();
  }, []);

  // ── Timer: telt alleen actieve tijd (niet bij pauze of als de iPad dicht is) ──
  useEffect(() => {
    let last = Date.now();
    const iv = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(now - last, 2000);
      last = now;
      if (paused || celebrating.current || document.hidden || stage === 'klaar' || stage === 'einde') return;
      if (now - lastActivity.current > IDLE_MS && stage !== 'intro') {
        setPaused('stil');
        return;
      }
      active.current += dt;
      setActiveMs(active.current);
    }, 500);
    const onVis = () => {
      if (document.hidden && stage !== 'klaar') setPaused((p) => p || 'knop');
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [paused, stage]);

  // Sessie tussendoor opslaan (zodat er niets verloren gaat als de app sluit)
  const saveSession = useCallback(
    (completed: boolean, donutCount = donuts) => {
      const rs = resultsRef.current;
      const correct = rs.filter((r) => r.correct).length;
      const ev: SessionEvent = {
        type: 'session', id: S.sessionId, ts: S.start, end: Date.now(), activeMs: active.current,
        items: rs.length, correct, completed, donuts: donutCount, blockId: S.blockId,
      };
      upsertEvent(ev);
    },
    [donuts, S, upsertEvent],
  );
  useEffect(() => {
    const iv = setInterval(() => saveSession(stage === 'beloning' || stage === 'klaar'), 20_000);
    return () => clearInterval(iv);
  }, [saveSession, stage]);

  const lesMs = S.segments.reduce((s, x) => s + x.budgetMs, 0);
  const seg = S.segments[segIdx];

  const logResults = (rs: ProblemResult[], mode: AttemptEvent['mode'], stageName: AttemptEvent['stage']) => {
    const evs: AttemptEvent[] = rs.map((r) => ({
      type: 'attempt', id: uid(), ts: Date.now(), sessionId: S.sessionId, blockId: r.problem.blockId, key: r.problem.key,
      text: r.problem.text, answer: r.problem.answer, given: r.given, correct: r.correct, tries: r.tries, hintUsed: r.hintUsed,
      ms: r.ms, level: r.problem.level, tags: r.problem.tags, stage: stageName, mode,
      misconception: r.correct ? null : classifyError(r.problem, r.given),
    }));
    addEvents(evs);
    resultsRef.current = [...resultsRef.current, ...rs];
    setResults(resultsRef.current);
    for (const r of rs) if (!r.correct) S.director.reportWrong(r.problem);
  };

  const startSegment = (idx: number) => {
    const s = S.segments[idx];
    if (s.budgetMs === 0) {
      startSegment(idx + 1);
      return;
    }
    segStart.current = active.current;
    if (s.kind === 'oefenen') {
      // Als de uitleg langer duurde, wordt oefenen korter (maar minstens 4 minuten)
      const mix = S.segments.find((x) => x.kind === 'mix')!.budgetMs;
      segBudget.current = Math.max(4 * 60_000, lesMs - active.current - mix);
    } else segBudget.current = s.budgetMs;
    setSegIdx(idx);
    if (s.kind === 'uitleg') {
      setItem(null);
      return;
    }
    if (s.kind === 'oefenen' && !tipShown.current && tipForBlock()) {
      tipShown.current = true;
      setStage('tip');
      return;
    }
    setItem(nextItem(s.kind));
  };

  const nextItem = (kind: Segment['kind']): Item => {
    const it = S.director.next(kind as Exclude<Segment['kind'], 'uitleg'>);
    if ((it.mode === 'bijen' || it.mode === 'erbij') && it.problems.length < 2) return { ...it, mode: 'toetsen', problems: it.problems.slice(0, 1) };
    return it;
  };

  /** Mini-les bij een foutpatroon (bijv. moeite met ×7) in de tafels van vandaag. */
  const tipForBlock = (): number | null => {
    const pats = detectPatterns(progress.attempts, Date.now());
    const tables = block.lesson?.focus ?? [];
    for (const p of pats) if (p.focus.kind === 'tafel') {
      const t = p.focus.tables.find((x) => tables.includes(x) || S.blockId === 'T4');
      if (t) return t;
    }
    return null;
  };

  const afterItem = () => {
    activity();
    const elapsed = active.current - segStart.current;
    if (elapsed >= segBudget.current) {
      if (segIdx + 1 < S.segments.length) startSegment(segIdx + 1);
      else finishLesson();
    } else setItem(nextItem(seg.kind));
  };

  const finishLesson = () => {
    const persisted = resultsRef.current.filter((r) => !r.correct && r.tries > 1).length;
    const d = 1 + (persisted >= 3 ? 1 : 0);
    setDonuts(d);
    saveSession(true, d);
    sfx.fanfare();
    setItem(null);
    setStage('einde');
  };

  const startReward = () => {
    activity();
    setRewardStartMs(active.current);
    setStage('beloning');
  };

  const stopEarly = () => {
    saveSession(stage === 'beloning' || stage === 'klaar');
    onExit();
  };

  // ── Weergave ────────────────────────────────────────────────
  const inReward = stage === 'beloning' && rewardStartMs !== null;
  const potLevel = inReward ? (activeMs - rewardStartMs!) / S.rewardMs : activeMs / lesMs;
  const rewardTimeUp = inReward && activeMs - rewardStartMs! >= S.rewardMs;

  return (
    <div className="session">
      <header className="session-bar">
        <button type="button" className="btn btn-quiet" onClick={() => setPaused('knop')} aria-label="Pauze">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
            <rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
            <rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor" />
          </svg>
          Pauze
        </button>
        <div className="path" aria-label="Het pad van vandaag">
          {S.segments.map((s, i) => (
            <span key={s.kind} className={`path-cell ${stage === 'les' && i === segIdx ? 'is-now' : ''} ${(stage !== 'intro' && stage !== 'les' && stage !== 'tip') || (stage === 'les' && i < segIdx) || (stage === 'tip' && i < segIdx) ? 'is-done' : ''}`}>
              {s.title}
            </span>
          ))}
          <span className={`path-cell path-reward ${stage === 'beloning' ? 'is-now' : ''} ${stage === 'klaar' ? 'is-done' : ''}`}>Spel</span>
        </div>
        <div className="timer" title="De honingpot loopt vol tijdens je sessie">
          <Honeypot level={potLevel} size={52} />
        </div>
      </header>

      <main className="session-main">
        {stage === 'intro' && (
          <div className="lesson-panel center">
            <ZoemSays mood="blij" size={110}>
              Vandaag: <strong>{block.name.toLowerCase()}</strong>. Eerst een warming-up, dan {S.newLesson ? 'een korte uitleg' : 'oefenen'} en een mix. Daarna mag je een spelletje spelen.
            </ZoemSays>
            <button type="button" className="btn btn-primary btn-big" onClick={() => { activity(); setStage('les'); startSegment(0); }}>
              Beginnen
            </button>
          </div>
        )}

        {stage === 'tip' && <MiniTip table={tipForBlock() ?? 7} onDone={() => { activity(); setStage('les'); setItem(nextItem('oefenen')); }} />}

        {stage === 'les' && seg.kind === 'uitleg' && (
          S.newLesson ? (
            <Lesson
              block={block}
              onActivity={activity}
              onDone={(rs) => {
                addEvents([{ type: 'lesson', id: uid(), ts: Date.now(), blockId: S.blockId }]);
                logResults(rs, 'toetsen', 'begeleid');
                startSegment(segIdx + 1);
              }}
            />
          ) : (
            <Recap blockId={S.blockId} onDone={() => startSegment(segIdx + 1)} />
          )
        )}

        {stage === 'les' && seg.kind !== 'uitleg' && item && (
          <>
            {item.mode === 'smileys' ? (
              <SmileyRound
                key={item.problems.map((p) => p.key).join('|')}
                seed={S.director.itemsServed}
                problems={item.problems}
                onActivity={activity}
                onDone={(rs) => {
                  logResults(rs, item.mode, item.stage);
                  afterItem();
                }}
              />
            ) : item.mode === 'bijen' || item.mode === 'erbij' ? (
              <BeeFlight
                key={item.problems.map((p) => p.key).join('|')}
                seed={S.director.itemsServed}
                problems={item.problems}
                mode={item.mode}
                onActivity={activity}
                onDone={(rs) => {
                  logResults(rs, item.mode, item.stage);
                  afterItem();
                }}
              />
            ) : (
              <ItemPlayer
                key={item.problems[0].key}
                problem={item.problems[0]}
                mode={item.mode as 'toetsen' | 'kiezen'}
                guided={item.guided}
                retry={item.retry}
                onActivity={activity}
                onDone={(r) => {
                  logResults([r], item.mode, item.stage);
                  afterItem();
                }}
              />
            )}
          </>
        )}

        {stage === 'einde' && (
          <SessionSummary
            results={results}
            donuts={donuts}
            blockName={block.name}
            onPlay={startReward}
            beesBefore={S.beesBefore}
            stickersBefore={S.stickersBefore}
          />
        )}

        {stage === 'beloning' && (
          <RewardGames
            sessionId={S.sessionId}
            paused={!!paused}
            timeUp={rewardTimeUp}
            onActivity={activity}
            onFinish={() => {
              saveSession(true);
              setStage('klaar');
            }}
          />
        )}

        {stage === 'klaar' && (
          <div className="lesson-panel center">
            <ZoemSays mood="trots" size={120}>
              <span className="panel-title">Sessie klaar</span>
              Goed gedaan vandaag. Tot morgen!
            </ZoemSays>
            <button type="button" className="btn btn-primary btn-big" onClick={onExit}>Naar huis</button>
          </div>
        )}
      </main>

      {celebrate.length > 0 && !paused && (
        <div className="overlay celebrate" role="dialog" aria-modal="true" aria-label="Geslaagd">
          <div className="overlay-card celebrate-card">
            <div className="celebrate-badge">
              {Array.from({ length: 10 }, (_, i) => <span key={i} className="confetti-hex" style={{ ['--i' as string]: i }} />)}
              <HexSticker size={170} color={BLOCK_BY_ID[celebrate[0]].sticker.color} label={BLOCK_BY_ID[celebrate[0]].name} code={celebrate[0]} earned />
            </div>
            <span className="celebrate-kicker">Geslaagd!</span>
            <h2>{BLOCK_BY_ID[celebrate[0]].name}</h2>
            <p>Je beheerst dit onderdeel nu. Je badge staat bij Badges. Af en toe komt het nog even terug in de warming-up, zodat je het niet vergeet.</p>
            <button type="button" className="btn btn-primary btn-big" onClick={() => { activity(); setCelebrate((c) => c.slice(1)); }}>
              Verder
            </button>
          </div>
        </div>
      )}

      {paused && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Pauze">
          <div className="overlay-card">
            <Bee size={150} mood="slapend" outfit={theme.beeOutfit} flap={false} />
            <h2>{paused === 'stil' ? 'Even stil' : 'Pauze'}</h2>
            <p>{paused === 'stil' ? 'Je deed twee minuten niets, dus de tijd is gestopt.' : 'De tijd staat stil zolang je pauze hebt.'}</p>
            <div className="overlay-actions">
              <button type="button" className="btn btn-primary btn-big" onClick={() => { activity(); setPaused(false); }}>
                Verder
              </button>
              <button type="button" className="btn" onClick={stopEarly}>
                Stoppen voor vandaag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** "Weet je nog?": korte herhaling van de strategie bij een lopende bouwsteen. */
function Recap({ blockId, onDone }: { blockId: string; onDone(): void }) {
  const block = BLOCK_BY_ID[blockId];
  if (!block.lesson) return <ConceptRecap blockId={blockId} onDone={onDone} />;
  const t = block.lesson?.focus ?? [7];
  const a = block.lesson?.strategy === 'splitsen' ? 7 : 4;
  const b = t[t.length - 1];
  const s = strategyHint(a, b);
  return (
    <div className="lesson-panel">
      <ZoemSays mood="denkend">
        Weet je nog? {s.hint} {s.steps.join(' → ')}.
      </ZoemSays>
      <div className="model-stage">
        <ArrayModel rows={a} cols={b} split={s.split} cell={24} />
      </div>
      <div className="lesson-actions">
        <button type="button" className="btn btn-primary btn-big" onClick={onDone}>Verder</button>
      </div>
    </div>
  );
}

function ConceptRecap({ blockId, onDone }: { blockId: string; onDone(): void }) {
  const block = BLOCK_BY_ID[blockId];
  const ex = useMemo(() => exampleProblems(block, 3).find((p) => p.model) ?? exampleProblems(block, 1)[0], [block]);
  return (
    <div className="lesson-panel">
      <ZoemSays mood="denkend">
        Weet je nog? {block.teach?.tip} Bijvoorbeeld: {ex.text.replace(/\?/, display(ex.kind, ex.answer))}{ex.steps.length ? ` (${ex.steps.join(' → ')})` : ''}.
      </ZoemSays>
      {ex.model && (
        <div className="model-stage">
          <ExplainModel problem={ex} />
        </div>
      )}
      <div className="lesson-actions">
        <button type="button" className="btn btn-primary btn-big" onClick={onDone}>Verder</button>
      </div>
    </div>
  );
}

/** Mini-les van een minuut bij een foutpatroon: één tafel met de splits-strategie. */
function MiniTip({ table, onDone }: { table: number; onDone(): void }) {
  const [a, setA] = useState(6);
  const p = buildProblem('tip', 3, a, table, 'product');
  const s = strategyHint(a, table);
  return (
    <div className="lesson-panel">
      <ZoemSays mood="nieuwsgierig">
        Tip: de tafel van {table} gaat nog niet vanzelf. Dat is normaal; met deze strategie wordt hij makkelijker. {s.hint}
      </ZoemSays>
      <div className="model-stage">
        <ArrayModel key={a} rows={a} cols={table} split={s.split} cell={22} />
      </div>
      <p className="tip-steps">{p.text.replace('?', String(p.answer))} · {s.steps.join(' → ')}</p>
      <div className="lesson-actions">
        {[6, 7, 8, 9].map((x) => (
          <button key={x} type="button" className={`btn btn-round ${x === a ? 'btn-primary' : ''}`} onClick={() => setA(x)}>
            {x}×
          </button>
        ))}
        <button type="button" className="btn btn-primary" onClick={onDone}>Duidelijk</button>
      </div>
    </div>
  );
}

function SessionSummary({
  results, donuts, blockName, onPlay, beesBefore, stickersBefore,
}: {
  results: ProblemResult[]; donuts: number; blockName: string; onPlay(): void; beesBefore: Set<string>; stickersBefore: Set<string>;
}) {
  const events = useApp((s) => s.events);
  const progress = useProgress();
  const stats = rewardStats(events, progress);
  const newBees = earnedBees(stats).filter((b) => !beesBefore.has(b.id));
  const newStickers = [...stats.mastered].filter((m) => !stickersBefore.has(m));
  const good = results.filter((r) => r.correct).length;
  const persisted = results.filter((r) => !r.correct && r.tries > 1).length;
  return (
    <div className="lesson-panel center summary">
      <ZoemSays mood="trots" size={100}>
        <span className="panel-title">Les klaar</span>
        Je maakte <strong>{results.length} sommen</strong> met de {blockName.toLowerCase()}.
        {persisted > 0 ? ` ${persisted} keer zette je door na een tip: daar leer je het meest van.` : ' Goed gewerkt.'}
      </ZoemSays>
      <div className="summary-row">
        <div className="summary-tile">
          <div className="donut-row">
            {Array.from({ length: donuts }, (_, i) => (
              <Donut key={i} size={84} plain={false} glaze="#E86A8E" toppings={['spikkels']} seed={i + 4} />
            ))}
          </div>
          <p>{donuts === 1 ? 'Je verdiende een donut.' : `Je verdiende ${donuts} donuts (één extra voor doorzetten).`}</p>
        </div>
        <div className="summary-tile">
          <p className="big-num">{good}</p>
          <p>sommen in één keer goed</p>
        </div>
        {newBees.length > 0 && (
          <div className="summary-tile">
            <div className="donut-row">
              {newBees.slice(0, 3).map((b) => (
                <Bee key={b.id} size={70} look={b.look} flap={false} />
              ))}
            </div>
            <p>Nieuw in je verzameling: {newBees.map((b) => b.name).join(', ')}</p>
          </div>
        )}
        {newStickers.length > 0 && (
          <div className="summary-tile">
            <p className="big-num">★</p>
            <p>Nieuwe badge: {newStickers.map((id) => BLOCK_BY_ID[id].short).join(', ')}</p>
          </div>
        )}
      </div>
      <button type="button" className="btn btn-primary btn-big" onClick={onPlay}>
        Door naar je spelletje
      </button>
    </div>
  );
}
