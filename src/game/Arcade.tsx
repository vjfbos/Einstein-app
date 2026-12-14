import { useMemo, useRef, useState } from 'react';
import type { Problem } from '../curriculum/types';
import type { Director } from '../engine/director';
import type { Progress } from '../engine/progress';
import { BeeFlight, type FlightMode } from './BeeFlight';
import type { ProblemResult } from '../components/ItemPlayer';
import { Honeypot } from '../components/art/Misc';

interface Props {
  director: Director;
  progress: Progress;
  blockIds: string[];
  /** Is de speeltijd op? Dan wordt de lopende ronde nog afgemaakt. */
  timeUp: boolean;
  onRound(results: ProblemResult[], mode: FlightMode, queen: boolean): void;
  onFinish(score: number): void;
  onActivity(): void;
}

/** Beloningsspel: Bijenvlucht Arcade. Steeds grotere zwermen en een koninginnenronde. */
export function Arcade({ director, progress, blockIds, timeUp, onRound, onFinish, onActivity }: Props) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const comboRef = useRef(0);

  const spec = useMemo(() => {
    const queen = round > 0 && round % 4 === 3;
    const blockId = blockIds[round % blockIds.length];
    const lvl = progress.blocks[blockId]?.level ?? 2;
    // De koningin brengt een lastige som uit de stof van vandaag: de grootste van een paar kandidaten
    const cands = queen ? director.makeSet(blockIds[0], 5, 4, 'product') : [];
    if (cands.length > 0) {
      const p = cands.reduce((best, c) => (c.answer > best.answer ? c : best), cands[0]);
      const prob: Problem = { ...p, tags: [...p.tags, 'koningin'] };
      return { problems: [prob], mode: 'bijen' as FlightMode, queen: true, extra: p.distractors.slice(0, 3) };
    }
    const n = Math.min(6, 3 + Math.floor(round / 2));
    const mode: FlightMode = lvl >= 3 && round % 3 === 2 ? 'erbij' : 'bijen';
    const problems = director.makeSet(blockId, lvl, n, mode === 'erbij' ? 'missing' : 'product');
    return { problems, mode, queen: false, extra: [] as number[] };
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps

  const onCorrect = (firstTry: boolean) => {
    comboRef.current = firstTry ? comboRef.current + 1 : 0;
    setCombo(comboRef.current);
    setScore((s) => s + (firstTry ? 3 : 1) + (comboRef.current >= 3 ? 1 : 0));
  };

  return (
    <div className="arcade">
      <div className="arcade-hud">
        <div className="hud-score">
          <Honeypot level={Math.min(1, score / 120)} size={44} />
          <span>
            <strong>{score}</strong> honingdruppels
          </span>
        </div>
        <div className="hud-round">Ronde {round + 1}{spec.queen ? ' · koninginnenronde' : ''}</div>
        {combo >= 3 && <div className="hud-combo">Zwerm-combo ×{combo}!</div>}
      </div>
      {spec.problems.length > 0 ? (
        <BeeFlight
          key={round}
          seed={round + 3}
          problems={spec.problems}
          mode={spec.mode}
          queen={spec.queen}
          extraFlowers={spec.extra}
          onActivity={onActivity}
          onCorrect={onCorrect}
          onDone={(results) => {
            onRound(results, spec.mode, spec.queen);
            if (timeUp) onFinish(score);
            else setRound((r) => r + 1);
          }}
        />
      ) : (
        <div className="lesson-panel">
          <button type="button" className="btn btn-primary" onClick={() => onFinish(score)}>Klaar</button>
        </div>
      )}
    </div>
  );
}
