import { useEffect, useMemo, useRef, useState } from 'react';
import type { Problem } from '../curriculum/types';
import { sfx } from '../audio/sound';
import { Keypad } from './Keypad';
import { ProblemView } from './ProblemView';
import { ArrayModel } from './ArrayModel';
import { ZoemSays } from './ZoemSays';
import { Smiley } from './art/Misc';
import { EXPLAIN_INTRO, PRAISE, PRAISE_AFTER_EFFORT, RETRY_INTRO, TRY_AGAIN, pick } from './texts';

export interface ProblemResult {
  problem: Problem;
  given: number;
  correct: boolean;
  tries: number;
  hintUsed: boolean;
  ms: number;
}

interface Props {
  problem: Problem;
  mode: 'toetsen' | 'kiezen';
  guided?: boolean;
  retry?: boolean;
  onDone(r: ProblemResult): void;
  onActivity?(): void;
}

type Phase = 'answer' | 'hint' | 'explain' | 'good';

/**
 * Eén som. Fout = eerst een hint, daarna een visuele uitleg van de denkstap.
 * Nooit een rood kruis: het vak kleurt zacht abrikoos en Zoem helpt.
 */
export function ItemPlayer({ problem, mode, guided, retry, onDone, onActivity }: Props) {
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('answer');
  const [hintUsed, setHintUsed] = useState(false);
  const [message, setMessage] = useState<string | null>(retry ? RETRY_INTRO : null);
  const [faded, setFaded] = useState<number[]>([]);
  const first = useRef<{ given: number; ms: number } | null>(null);
  const tries = useRef(0);
  const start = useRef(performance.now());

  const choices = useMemo(() => {
    const ds = problem.distractors.slice(0, 3);
    const all = [problem.answer, ...ds];
    // vaste maar wisselende volgorde
    return all.map((v, i) => ({ v, k: (v * 7919 + i * 31 + problem.key.length) % 97 })).sort((a, b) => a.k - b.k).map((x) => x.v);
  }, [problem]);

  useEffect(() => {
    if (phase !== 'good') return;
    const t = setTimeout(() => {
      const f = first.current!;
      onDone({ problem, given: f.given, correct: tries.current === 1, tries: tries.current, hintUsed, ms: f.ms });
    }, 1100);
    return () => clearTimeout(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (value: number) => {
    onActivity?.();
    tries.current++;
    if (!first.current) first.current = { given: value, ms: Math.round(performance.now() - start.current) };
    if (value === problem.answer) {
      sfx.good();
      setMessage(tries.current === 1 && !hintUsed ? pick(PRAISE) : pick(PRAISE_AFTER_EFFORT));
      setPhase('good');
      return;
    }
    sfx.tryAgain();
    setInput('');
    if (mode === 'kiezen') setFaded((f) => [...f, value]);
    if (phase === 'answer') {
      setHintUsed(true);
      setMessage(`${pick(TRY_AGAIN)} ${problem.hint}`);
      setPhase('hint');
    } else {
      setMessage(`${pick(EXPLAIN_INTRO)} ${problem.steps.join(' → ')}. Vul het antwoord nu zelf in.`);
      setPhase('explain');
    }
  };

  const askHint = () => {
    onActivity?.();
    setHintUsed(true);
    setMessage(problem.hint);
  };

  const boxState = phase === 'good' ? 'good' : phase === 'answer' ? 'idle' : phase === 'explain' ? 'explain' : 'retry';
  const showModel = phase === 'explain' || (guided && phase !== 'good');
  const model = problem.model.type === 'array' ? problem.model : null;

  return (
    <div className={`item item-${phase}`}>
      <div className="item-top">
        <ProblemView tokens={problem.tokens} input={mode === 'toetsen' ? input : phase === 'good' ? String(problem.answer) : ''} state={boxState} />
        {phase === 'good' && (
          <div className="good-burst" aria-hidden>
            <Smiley size={64} mood="wow" color="var(--munt)" />
          </div>
        )}
      </div>

      <div className="item-help">
        {message ? (
          <ZoemSays mood={phase === 'good' ? 'trots' : phase === 'answer' ? 'blij' : phase === 'explain' ? 'denkend' : 'nieuwsgierig'} size={76}>
            {message}
          </ZoemSays>
        ) : (
          <div className="help-spacer" />
        )}
        {showModel && model && (
          <div className="model-card">
            <ArrayModel rows={model.rows} cols={model.cols} split={phase === 'explain' || guided ? model.split : undefined} labels={phase === 'explain'} cell={model.rows * model.cols > 60 ? 20 : 24} />
          </div>
        )}
      </div>

      <div className="item-input">
        {mode === 'toetsen' ? (
          <Keypad value={input} onChange={(v) => { onActivity?.(); setInput(v); }} onSubmit={() => submit(Number(input))} disabled={phase === 'good'} />
        ) : (
          <div className="honeycomb" role="group" aria-label="Kies het goede antwoord">
            {choices.map((c) => {
              const isFaded = faded.includes(c);
              const reveal = phase === 'explain' && c === problem.answer;
              return (
                <button
                  key={c}
                  type="button"
                  className={`hex-btn ${isFaded ? 'hex-faded' : ''} ${reveal ? 'hex-reveal' : ''} ${phase === 'good' && c === problem.answer ? 'hex-good' : ''}`}
                  disabled={isFaded || phase === 'good'}
                  onClick={() => submit(c)}
                >
                  <span>{c}</span>
                </button>
              );
            })}
          </div>
        )}
        {phase === 'answer' && !hintUsed && (
          <button type="button" className="btn-hint" onClick={askHint}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden>
              <path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" fill="var(--honing)" stroke="currentColor" strokeWidth="1.6" />
              <rect x="9" y="18.5" width="6" height="3" rx="1.2" fill="currentColor" />
            </svg>
            Tip
          </button>
        )}
      </div>
    </div>
  );
}
