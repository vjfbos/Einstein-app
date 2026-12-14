import { useEffect, useMemo, useRef, useState } from 'react';
import type { Problem } from '../curriculum/types';
import { display, extraKey, isCorrect, maxLen } from '../curriculum/answers';
import { sfx } from '../audio/sound';
import { Keypad } from './Keypad';
import { ProblemView } from './ProblemView';
import { ArrayModel } from './ArrayModel';
import { ModelView } from './ModelView';
import { ZoemSays } from './ZoemSays';
import { Smiley } from './art/Misc';
import { EXPLAIN_INTRO, PRAISE, PRAISE_AFTER_EFFORT, RETRY_INTRO, TRY_AGAIN, pick } from './texts';

export interface ProblemResult {
  problem: Problem;
  given: string;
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

/** Hoe groot de som kan: kort = heel groot, met plaatje of lange tekst kleiner. */
/** Alleen voor de rooktest: met localStorage 'rekenbij-test' staat het antwoord in de DOM. */
const TEST_HOOK = typeof localStorage !== 'undefined' && localStorage.getItem('rekenbij-test') === '1';

export function problemSize(p: Problem): 'xl' | 'l' | 'm' {
  const len = p.tokens.reduce((s, t) => s + (t.t === 'num' || t.t === 'op' || t.t === 'text' ? String(t.v).length + 1 : t.t === 'frac' ? 3 : 4), 0);
  if (p.figure || len > 22) return 'm';
  if (p.prompt || len > 13) return 'l';
  return 'xl';
}

/** Model bij de uitleg: het tafelmodel met splitsing, of een ander model. */
export function ExplainModel({ problem, labels = true, small = false }: { problem: Problem; labels?: boolean; small?: boolean }) {
  const m = problem.model;
  if (!m) return null;
  if (m.type === 'array') return <ArrayModel rows={m.rows} cols={m.cols} split={m.split} labels={labels} cell={small ? 14 : m.rows * m.cols > 60 ? 24 : 30} />;
  return <ModelView model={m} />;
}

/** De keuzes bij kiezen: vaste knoppen, of het antwoord met drie afleiders in een vaste maar wisselende volgorde. */
export function choicesFor(problem: Problem): string[] {
  if (problem.kind === 'choice') return problem.choices ?? [problem.answer];
  const all = [problem.answer, ...problem.distractors.slice(0, 3)];
  const h = (s: string) => [...s].reduce((x, c) => (x * 31 + c.charCodeAt(0)) % 9973, problem.key.length);
  return all.map((v, i) => ({ v, k: (h(v) * 7919 + i * 31) % 97 })).sort((a, b) => a.k - b.k).map((x) => x.v);
}

/**
 * Eén som. Fout = eerst een hint, daarna een visuele uitleg van de denkstap.
 * Nooit een rood kruis: het vak kleurt zacht abrikoos en Zoem helpt.
 */
export function ItemPlayer({ problem, mode, guided, retry, onDone, onActivity }: Props) {
  const [input, setInput] = useState('');
  const [phase, setPhase] = useState<Phase>('answer');
  const [hintUsed, setHintUsed] = useState(false);
  const [message, setMessage] = useState<string | null>(retry ? RETRY_INTRO : null);
  const [faded, setFaded] = useState<string[]>([]);
  const [picked, setPicked] = useState<string>('');
  const first = useRef<{ given: string; ms: number } | null>(null);
  const tries = useRef(0);
  const start = useRef(performance.now());
  const choosing = mode === 'kiezen' || problem.kind === 'choice';

  const choices = useMemo(() => choicesFor(problem), [problem]);

  useEffect(() => {
    if (phase !== 'good') return;
    const t = setTimeout(() => {
      const f = first.current!;
      onDone({ problem, given: f.given, correct: tries.current === 1, tries: tries.current, hintUsed, ms: f.ms });
    }, 1100);
    return () => clearTimeout(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (value: string) => {
    onActivity?.();
    tries.current++;
    if (!first.current) first.current = { given: value, ms: Math.round(performance.now() - start.current) };
    if (isCorrect(problem, value)) {
      sfx.good();
      setPicked(value);
      setMessage(tries.current === 1 && !hintUsed ? pick(PRAISE) : pick(PRAISE_AFTER_EFFORT));
      setPhase('good');
      return;
    }
    sfx.tryAgain();
    setInput('');
    if (choosing) setFaded((f) => [...f, value]);
    if (phase === 'answer') {
      setHintUsed(true);
      setMessage(`${pick(TRY_AGAIN)} ${problem.hint}`);
      setPhase('hint');
    } else {
      setMessage(`${pick(EXPLAIN_INTRO)} ${problem.steps.join(' → ')}. ${choosing ? 'Kies nu zelf.' : 'Vul nu zelf het antwoord in.'}`);
      setPhase('explain');
    }
  };

  const askHint = () => {
    onActivity?.();
    setHintUsed(true);
    setMessage(problem.hint);
  };

  const boxState = phase === 'good' ? 'good' : phase === 'answer' ? 'idle' : phase === 'explain' ? 'explain' : 'retry';
  const showModel = (phase === 'explain' || (guided && phase !== 'good')) && !!problem.model;
  const shown = choosing ? (phase === 'good' ? picked || problem.answer : '') : phase === 'good' && !input ? problem.answer : input;
  const size = problemSize(problem);
  const longChoices = choices.some((c) => c.length > 5);

  return (
    <div className={`item item-${phase} ${problem.figure ? 'item-has-figure' : ''}`} data-test-answer={TEST_HOOK ? problem.answer : undefined}>
      <div className="item-top">
        {problem.prompt && <p className="item-prompt">{problem.prompt}</p>}
        {problem.figure && (
          <div className="item-figure">
            <ModelView model={problem.figure} size="vraag" />
          </div>
        )}
        <ProblemView tokens={problem.tokens} input={shown} kind={problem.kind} unit={problem.unit} state={boxState} size={size} />
        {phase === 'good' && (
          <div className="good-burst" aria-hidden>
            <Smiley size={52} />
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
        {showModel && (
          <div className="model-card">
            {problem.model?.type === 'array' ? (
              <ArrayModel rows={problem.model.rows} cols={problem.model.cols} split={phase === 'explain' || guided ? problem.model.split : undefined} labels={phase === 'explain'} cell={problem.model.rows * problem.model.cols > 60 ? 24 : 30} />
            ) : (
              <ExplainModel problem={problem} />
            )}
          </div>
        )}
      </div>

      <div className="item-input">
        {!choosing ? (
          <Keypad
            value={input}
            onChange={(v) => { onActivity?.(); setInput(v); }}
            onSubmit={() => submit(input)}
            disabled={phase === 'good'}
            maxLength={maxLen(problem)}
            extra={extraKey(problem.kind)}
          />
        ) : problem.kind === 'choice' && choices.every((c) => c.length <= 2) ? (
          <div className="sign-choices" role="group" aria-label="Kies het goede teken">
            {choices.map((c) => (
              <button
                key={c}
                type="button"
                data-value={c}
                className={`sign-btn ${faded.includes(c) ? 'hex-faded' : ''} ${phase === 'explain' && c === problem.answer ? 'hex-reveal' : ''} ${phase === 'good' && c === problem.answer ? 'hex-good' : ''}`}
                disabled={faded.includes(c) || phase === 'good'}
                onClick={() => submit(c)}
              >
                {c}
              </button>
            ))}
          </div>
        ) : (
          <div className={`honeycomb ${longChoices ? 'honeycomb-long' : ''}`} role="group" aria-label="Kies het goede antwoord">
            {choices.map((c) => {
              const isFaded = faded.includes(c);
              const reveal = phase === 'explain' && isCorrect(problem, c);
              return (
                <button
                  key={c}
                  type="button"
                  data-value={c}
                  className={`hex-btn ${isFaded ? 'hex-faded' : ''} ${reveal ? 'hex-reveal' : ''} ${phase === 'good' && c === picked ? 'hex-good' : ''}`}
                  disabled={isFaded || phase === 'good'}
                  onClick={() => submit(c)}
                >
                  <span>{display(problem.kind, c)}</span>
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
