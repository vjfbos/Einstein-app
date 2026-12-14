import { useMemo, useRef, useState } from 'react';
import type { Problem } from '../curriculum/types';
import type { ProblemResult } from '../components/ItemPlayer';
import { Smiley, type SmileyMood } from '../components/art/Misc';
import { ExplainModel } from '../components/ItemPlayer';
import { display } from '../curriculum/answers';
import { ZoemSays } from '../components/ZoemSays';
import { PRAISE, pick } from '../components/texts';
import { sfx } from '../audio/sound';
import { createRng } from '../lib/rng';

interface Props {
  problems: Problem[];
  seed?: number;
  onDone(results: ProblemResult[]): void;
  onActivity?(): void;
}

const COLORS = ['#F2B233', '#2FA37A', '#6FA8DC', '#E86A8E', '#B9A6F0', '#E9894A'];

/**
 * Smileys: de smileys houden elk een uitkomst omhoog. Bovenaan staat steeds één som;
 * tik de smiley met het goede antwoord. Die gaat stralen en zweeft weg.
 * Een smiley die niet past kijkt even vragend: dan komt er een tip, daarna een uitleg.
 */
export function SmileyRound({ problems, seed = 1, onDone, onActivity }: Props) {
  // De smileys: alle uitkomsten plus (als er ruimte is) één afleider.
  const faces = useMemo(() => {
    const rng = createRng(seed * 13 + 5);
    const answers = problems.map((p) => p.answer);
    const extra = problems.flatMap((p) => p.distractors).find((d) => !answers.includes(d) && d !== '');
    const values = extra !== undefined && answers.length < 5 ? [...answers, extra] : answers;
    return rng.shuffle(values).map((v, i) => ({ v, color: COLORS[(i + seed) % COLORS.length], delay: (i * 0.37) % 1.6 }));
  }, [problems, seed]);
  const order = useMemo(() => createRng(seed).shuffle(problems.map((_, i) => i)), [problems, seed]);

  const [step, setStep] = useState(0);
  const [gone, setGone] = useState<number[]>([]);
  const [mood, setMood] = useState<Record<number, SmileyMood>>({});
  const [wrongs, setWrongs] = useState(0);
  const [message, setMessage] = useState<{ text: string; mood: 'blij' | 'nieuwsgierig' | 'denkend' | 'trots' } | null>(null);
  const [explain, setExplain] = useState(false);
  const results = useRef<{ given?: string; tries: number; ms?: number }[]>(problems.map(() => ({ tries: 0 })));
  const t0 = useRef(performance.now());
  const busy = useRef(false);

  const kind = problems[0]?.kind ?? 'int';
  const pi = order[step];
  const prob = problems[pi];

  const tap = (fi: number) => {
    onActivity?.();
    if (busy.current || gone.includes(fi) || !prob) return;
    const f = faces[fi];
    const r = results.current[pi];
    r.tries++;
    if (r.given === undefined) {
      r.given = f.v;
      r.ms = Math.round(performance.now() - t0.current);
    }
    if (f.v === prob.answer) {
      busy.current = true;
      sfx.good();
      setMood((m) => ({ ...m, [fi]: 'lach' }));
      setExplain(false);
      setMessage({ text: pick(['Klopt.', 'Goed.', 'Precies.', 'Netjes.']), mood: 'blij' });
      setTimeout(() => {
        setGone((g) => [...g, fi]);
        setMood({});
        setWrongs(0);
        busy.current = false;
        if (step + 1 >= problems.length) {
          setMessage({ text: pick(PRAISE), mood: 'trots' });
          setTimeout(() => {
            onDone(
              problems.map((problem, i) => {
                const x = results.current[i];
                return { problem, given: x.given ?? problem.answer, correct: x.tries === 1, tries: x.tries, hintUsed: x.tries > 1, ms: x.ms ?? 0 };
              }),
            );
          }, 900);
        } else {
          setStep(step + 1);
          t0.current = performance.now();
        }
      }, 750);
      return;
    }
    sfx.tryAgain();
    setMood((m) => ({ ...m, [fi]: 'hmm' }));
    setTimeout(() => setMood((m) => (m[fi] === 'hmm' ? { ...m, [fi]: 'wacht' } : m)), 1200);
    const w = wrongs + 1;
    setWrongs(w);
    if (w >= 2) {
      setExplain(true);
      setMessage({ text: `Zo reken je het uit: ${prob.steps.join(' → ')}`, mood: 'denkend' });
    } else setMessage({ text: `Deze smiley past niet bij ${prob.text.replace(' = ?', '')}. ${prob.hint}`, mood: 'nieuwsgierig' });
  };

  const glow = explain ? faces.findIndex((f, i) => f.v === prob?.answer && !gone.includes(i)) : -1;

  return (
    <div className="smileys">
      <div className="smileys-top">
        <div className="smileys-sum" aria-live="polite">
          {prob && <span key={prob.key} className="smileys-sum-text">{prob.text.replace('?', '…')}</span>}
          <span className="smileys-count">{Math.min(step + 1, problems.length)} / {problems.length}</span>
        </div>
        <div className="smileys-msg">
          {message ? <ZoemSays mood={message.mood} size={64}>{message.text}</ZoemSays> : <ZoemSays mood="blij" size={64}>Tik de smiley met het goede antwoord.</ZoemSays>}
          {explain && prob && prob.model && (
            <div className="flight-explain">
              <ExplainModel problem={prob} small />
            </div>
          )}
        </div>
      </div>
      <div className="smileys-field">
        {faces.map((f, i) => (
          <button
            key={i}
            type="button"
            className={`smiley-btn ${gone.includes(i) ? 'is-gone' : ''} ${mood[i] === 'lach' ? 'is-happy' : ''} ${mood[i] === 'hmm' ? 'is-hmm' : ''} ${glow === i ? 'is-glow' : ''}`}
            style={{ ['--d' as string]: `${f.delay}s` }}
            onClick={() => tap(i)}
            disabled={gone.includes(i)}
            aria-label={`smiley ${display(kind, f.v)}`}
          >
            <Smiley size={124} color={f.color} mood={mood[i] ?? 'wacht'} />
            <span className={`smiley-val ${display(kind, f.v).length > 4 ? 'smiley-val-long' : ''}`}>{display(kind, f.v)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
