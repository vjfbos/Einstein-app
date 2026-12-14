import { useMemo, useRef, useState } from 'react';
import { BLOCK_BY_ID } from '../curriculum/blocks';
import { classifyError } from '../curriculum/misconceptions';
import type { Problem } from '../curriculum/types';
import type { AppEvent, AttemptEvent } from '../engine/events';
import { createRng, uid } from '../lib/rng';
import { useApp } from '../store/app';
import { Keypad } from '../components/Keypad';
import { ProblemView } from '../components/ProblemView';
import { ZoemSays } from '../components/ZoemSays';
import { sfx } from '../audio/sound';

const ORDER = ['T1', 'T2', 'T3', 'T4'];
const PER_BLOCK: Record<string, number> = { T1: 4, T2: 4, T3: 5, T4: 5 };
const MAX_AVG_MS = 7000;

/** Korte instaptoets: wat kent Jolie al? Bouwstenen die ze beheerst slaan we over. */
export function Placement({ onDone }: { onDone(): void }) {
  const addEvents = useApp((s) => s.addEvents);
  const setPlacementDone = useApp((s) => s.setPlacementDone);
  const sessionId = useRef(uid()).current;
  const rng = useMemo(() => createRng(Date.now()), []);
  const [started, setStarted] = useState(false);
  const [blockIdx, setBlockIdx] = useState(0);
  const [n, setN] = useState(0);
  const [input, setInput] = useState('');
  const [result, setResult] = useState<{ start: string | null } | null>(null);
  const seen = useRef(new Set<string>());
  const blockResults = useRef<AttemptEvent[]>([]);
  const all = useRef<AppEvent[]>([]);
  const t0 = useRef(performance.now());

  const makeProblem = (bi: number): Problem => {
    const id = ORDER[bi];
    const p = BLOCK_BY_ID[id].generator!({ level: id === 'T1' ? 2 : 3, rng, seen: seen.current, form: 'product' });
    seen.current.add(p.key);
    return p;
  };
  const [problem, setProblem] = useState<Problem>(() => makeProblem(0));

  const finish = (startBlock: string | null) => {
    addEvents(all.current);
    setResult({ start: startBlock });
  };

  const submit = () => {
    const given = Number(input);
    const ms = Math.round(performance.now() - t0.current);
    const correct = given === problem.answer;
    sfx.tap();
    const ev: AttemptEvent = {
      type: 'attempt', id: uid(), ts: Date.now(), sessionId, blockId: problem.blockId, key: problem.key, text: problem.text,
      answer: problem.answer, given, correct, tries: 1, hintUsed: false, ms, level: problem.level, tags: problem.tags,
      stage: 'instap', mode: 'toetsen', misconception: correct ? null : classifyError(problem, given),
    };
    blockResults.current.push(ev);
    all.current.push(ev);
    setInput('');
    t0.current = performance.now();
    const id = ORDER[blockIdx];
    const need = PER_BLOCK[id];
    const wrong = blockResults.current.filter((r) => !r.correct).length;
    if (wrong > 0) {
      // Hier beginnen we
      all.current.push({ type: 'placement', id: uid(), ts: Date.now(), blockId: id, passed: false });
      finish(id);
      return;
    }
    if (n + 1 < need) {
      setN(n + 1);
      setProblem(makeProblem(blockIdx));
      return;
    }
    const avg = blockResults.current.reduce((s, r) => s + r.ms, 0) / blockResults.current.length;
    const passed = avg <= MAX_AVG_MS;
    all.current.push({ type: 'placement', id: uid(), ts: Date.now(), blockId: id, passed });
    blockResults.current = [];
    if (!passed) return finish(id);
    if (blockIdx + 1 >= ORDER.length) return finish(null);
    setBlockIdx(blockIdx + 1);
    setN(0);
    setProblem(makeProblem(blockIdx + 1));
  };

  if (!started) {
    return (
      <div className="screen-pad center">
        <div className="lesson-panel center">
          <ZoemSays mood="nieuwsgierig" size={120}>
            Hoi! Ik ben Zoem. Voordat we beginnen wil ik weten welke tafels je al kent. Het is geen toets met cijfers:
            reken gewoon rustig wat je weet. Weet je het niet? Geen probleem, dan oefenen we dat samen.
          </ZoemSays>
          <div className="lesson-actions">
            <button type="button" className="btn btn-primary btn-big" onClick={() => { setStarted(true); t0.current = performance.now(); }}>
              Ik doe mee!
            </button>
            <button type="button" className="btn" onClick={() => { setPlacementDone(); onDone(); }}>
              Overslaan, begin bij het begin
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (result) {
    const startName = result.start ? BLOCK_BY_ID[result.start].name.toLowerCase() : null;
    return (
      <div className="screen-pad center">
        <div className="lesson-panel center">
          <ZoemSays mood="trots" size={120}>
            {startName
              ? `Dank je wel! Nu weet ik waar we beginnen: bij de ${startName}. Alles wat je al kende, komt af en toe terug in de warming-up.`
              : 'Wauw, je kent alle tafels al! Die blijven we af en toe herhalen, zodat je ze niet vergeet.'}
          </ZoemSays>
          <button type="button" className="btn btn-primary btn-big" onClick={() => { setPlacementDone(); onDone(); }}>Naar huis</button>
        </div>
      </div>
    );
  }

  const total = ORDER.reduce((s, id) => s + PER_BLOCK[id], 0);
  const done = ORDER.slice(0, blockIdx).reduce((s, id) => s + PER_BLOCK[id], 0) + n;
  return (
    <div className="screen-pad">
      <div className="placement-bar"><span style={{ width: `${(done / total) * 100}%` }} /></div>
      <div className="item">
        <div className="item-top">
          <ProblemView tokens={problem.tokens} input={input} />
        </div>
        <div className="item-help">
          <ZoemSays mood="blij" size={70}>Reken rustig. Weet je het niet? Typ dan wat je denkt.</ZoemSays>
        </div>
        <div className="item-input">
          <Keypad value={input} onChange={setInput} onSubmit={submit} />
        </div>
      </div>
    </div>
  );
}
