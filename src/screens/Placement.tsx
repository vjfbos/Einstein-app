import { useMemo, useRef, useState } from 'react';
import { BLOCK_BY_ID, LEARNING_ORDER } from '../curriculum/blocks';
import { classifyError } from '../curriculum/misconceptions';
import { display, extraKey, isCorrect, maxLen } from '../curriculum/answers';
import type { Problem } from '../curriculum/types';
import type { AppEvent, AttemptEvent } from '../engine/events';
import { createRng, uid } from '../lib/rng';
import { useApp } from '../store/app';
import { useProgress } from '../hooks';
import { Keypad } from '../components/Keypad';
import { ProblemView } from '../components/ProblemView';
import { ModelView } from '../components/ModelView';
import { ZoemSays } from '../components/ZoemSays';
import { choicesFor, problemSize } from '../components/ItemPlayer';
import { sfx } from '../audio/sound';

const TABLES = ['T1', 'T2', 'T3', 'T4'];
/** Bouwstenen die de check test. Wat ervan afhangt, komt pas aan bod als de voorkennis er is. */
const PROBES = new Set([...TABLES, 'T5', 'O1', 'O2', 'G1', 'G2', 'G3', 'TG1', 'TG3', 'V1', 'V2', 'D1', 'D2', 'B1', 'B2', 'B8', 'K1', 'K2', 'K3', 'M1', 'TG2']);
const PER_BLOCK: Record<string, number> = { T1: 4, T2: 4, T3: 5, T4: 5, T5: 4 };
const DEFAULT_PER = 2;
const MAX_AVG_MS = 7000;

/**
 * Korte instaptoets: wat kent Jolie al? Bouwstenen die ze beheerst slaan we over.
 * part 'nieuw': alleen de domeinen naast de tafels (voor wie de tafelcheck al deed).
 */
export function Placement({ onDone, part = 'all' }: { onDone(): void; part?: 'all' | 'nieuw' }) {
  const addEvents = useApp((s) => s.addEvents);
  const setPlacementDone = useApp((s) => s.setPlacementDone);
  const setDomainsChecked = useApp((s) => s.setDomainsChecked);
  const progress = useProgress();
  const sessionId = useRef(uid()).current;
  const rng = useMemo(() => createRng(Date.now()), []);
  const order = useMemo(() => LEARNING_ORDER.filter((id) => PROBES.has(id) && !(part === 'nieuw' && TABLES.includes(id))), [part]);
  const mastered = useRef(new Set(Object.values(progress.blocks).filter((b) => b.everMastered).map((b) => b.id)));
  const failed = useRef(new Set<string>());

  const nextBlock = (from: number): number => {
    for (let i = from; i < order.length; i++) {
      const id = order[i];
      if (mastered.current.has(id) || failed.current.has(id)) continue;
      const pre = BLOCK_BY_ID[id].prereqs;
      if (pre.every((p) => mastered.current.has(p))) return i;
    }
    return -1;
  };

  const [started, setStarted] = useState(false);
  const [blockIdx, setBlockIdx] = useState(() => nextBlock(0));
  const [n, setN] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<{ passed: string[]; start: string | null } | null>(null);
  const seen = useRef(new Set<string>());
  const blockResults = useRef<AttemptEvent[]>([]);
  const all = useRef<AppEvent[]>([]);
  const passedIds = useRef<string[]>([]);
  const answered = useRef(0);
  const t0 = useRef(performance.now());

  const makeProblem = (bi: number): Problem | null => {
    if (bi < 0) return null;
    const id = order[bi];
    const p = BLOCK_BY_ID[id].generator!({ level: id === 'T1' ? 2 : 3, rng, seen: seen.current, form: TABLES.includes(id) ? 'product' : undefined });
    seen.current.add(p.key);
    return p;
  };
  const [problem, setProblem] = useState<Problem | null>(() => makeProblem(blockIdx));

  const finish = () => {
    addEvents(all.current);
    const first = failed.current.size ? [...failed.current].sort((a, b) => LEARNING_ORDER.indexOf(a) - LEARNING_ORDER.indexOf(b))[0] : null;
    setResult({ passed: passedIds.current, start: first });
  };

  const goNext = (from: number) => {
    const ni = nextBlock(from);
    blockResults.current = [];
    if (ni < 0) return finish();
    setBlockIdx(ni);
    setN(0);
    setProblem(makeProblem(ni));
  };

  const submit = (given: string) => {
    if (!problem) return;
    const ms = Math.round(performance.now() - t0.current);
    const correct = isCorrect(problem, given);
    sfx.tap();
    answered.current++;
    const ev: AttemptEvent = {
      type: 'attempt', id: uid(), ts: Date.now(), sessionId, blockId: problem.blockId, key: problem.key, text: problem.text,
      answer: problem.answer, given, correct, tries: 1, hintUsed: false, ms, level: problem.level, tags: problem.tags,
      stage: 'instap', mode: problem.kind === 'choice' ? 'kiezen' : 'toetsen', misconception: correct ? null : classifyError(problem, given),
    };
    blockResults.current.push(ev);
    all.current.push(ev);
    setInput('');
    t0.current = performance.now();
    const id = order[blockIdx];
    const need = PER_BLOCK[id] ?? DEFAULT_PER;
    if (!correct) {
      // Hier valt nog wat te leren: niet beheerst
      all.current.push({ type: 'placement', id: uid(), ts: Date.now(), blockId: id, passed: false });
      failed.current.add(id);
      return goNext(blockIdx + 1);
    }
    if (n + 1 < need) {
      setN(n + 1);
      setProblem(makeProblem(blockIdx));
      return;
    }
    const fluency = BLOCK_BY_ID[id].fluency;
    const avg = blockResults.current.reduce((s, r) => s + r.ms, 0) / blockResults.current.length;
    const passed = !fluency || avg <= MAX_AVG_MS;
    all.current.push({ type: 'placement', id: uid(), ts: Date.now(), blockId: id, passed });
    if (passed) {
      mastered.current.add(id);
      passedIds.current.push(id);
    } else failed.current.add(id);
    goNext(blockIdx + 1);
  };

  const close = () => {
    if (part === 'all') setPlacementDone();
    setDomainsChecked();
    onDone();
  };

  if (!started) {
    return (
      <div className="screen-pad center">
        <div className="lesson-panel center">
          <ZoemSays mood="nieuwsgierig" size={120}>
            {part === 'nieuw' ? (
              <>
                <span className="panel-title">Nieuw in Rekenbij</span>
                Naast de tafels kun je nu ook breuken, kommagetallen, procenten, meten, tijd, geld, delen en meer oefenen. Eerst een korte check: wat kun je al? Wat je al kent, sla je over. Je krijgt geen cijfer.
              </>
            ) : (
              'Eerst een korte check: wat kun je al? Je krijgt geen cijfer. Wat je al kent, sla je straks over; wat nog lastig is, gaan we oefenen.'
            )}
          </ZoemSays>
          <div className="lesson-actions">
            <button type="button" className="btn btn-primary btn-big" onClick={() => { setStarted(true); t0.current = performance.now(); if (blockIdx < 0) finish(); }}>
              Start de check
            </button>
            <button type="button" className="btn" onClick={close}>
              Overslaan, begin bij het begin
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (result || !problem) {
    const known = (result?.passed ?? []).map((id) => BLOCK_BY_ID[id].short);
    const startName = result?.start ? BLOCK_BY_ID[result.start].name.toLowerCase() : null;
    return (
      <div className="screen-pad center">
        <div className="lesson-panel center">
          <ZoemSays mood="trots" size={120}>
            <span className="panel-title">Check klaar</span>
            {known.length > 0 ? `Dit kun je al: ${known.join(', ')}. Dat komt af en toe terug in de warming-up. ` : ''}
            {startName ? `We gaan verder met onder andere ${startName}.` : 'Knap! We gaan verder met de volgende onderdelen.'}
          </ZoemSays>
          <button type="button" className="btn btn-primary btn-big" onClick={close}>Naar huis</button>
        </div>
      </div>
    );
  }

  const choosing = problem.kind === 'choice';
  const block = BLOCK_BY_ID[order[blockIdx]];
  const done = order.slice(0, blockIdx).filter((id) => !mastered.current.has(id) || passedIds.current.includes(id)).length;
  return (
    <div className="screen-pad">
      <div className="placement-bar"><span style={{ width: `${Math.min(100, (done / Math.max(1, order.length)) * 100)}%` }} /></div>
      <p className="placement-topic">{block.name}</p>
      <div className="item">
        <div className="item-top">
          {problem.prompt && <p className="item-prompt">{problem.prompt}</p>}
          {problem.figure && <div className="item-figure"><ModelView model={problem.figure} size="vraag" /></div>}
          <ProblemView tokens={problem.tokens} input={input} kind={problem.kind} unit={problem.unit} size={problemSize(problem)} />
        </div>
        <div className="item-help">
          <ZoemSays mood="blij" size={70}>Weet je het niet zeker? {choosing ? 'Kies' : 'Typ'} wat je denkt.</ZoemSays>
        </div>
        <div className="item-input">
          {choosing || problem.kind === 'choice' ? (
            <div className={choicesFor(problem).every((c) => c.length <= 2) ? 'sign-choices' : 'honeycomb honeycomb-long'}>
              {choicesFor(problem).map((c) => (
                <button key={c} type="button" className={choicesFor(problem).every((x) => x.length <= 2) ? 'sign-btn' : 'hex-btn'} onClick={() => submit(c)}>
                  <span>{display(problem.kind, c)}</span>
                </button>
              ))}
            </div>
          ) : (
            <Keypad value={input} onChange={setInput} onSubmit={() => submit(input)} maxLength={maxLen(problem)} extra={extraKey(problem.kind)} />
          )}
        </div>
      </div>
    </div>
  );
}
