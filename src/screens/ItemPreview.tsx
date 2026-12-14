import { useMemo, useState } from 'react';
import { BLOCK_BY_ID } from '../curriculum/blocks';
import { createRng } from '../lib/rng';
import { ItemPlayer } from '../components/ItemPlayer';
import { Lesson } from './Lesson';
import { BeeFlight } from '../game/BeeFlight';
import { SmileyRound } from '../game/SmileyRound';
import type { Problem } from '../curriculum/types';

/**
 * Controlehulp: /?som=B3&niveau=3&seed=4 toont één opgave van een bouwsteen,
 * /?uitleg=B3 de uitleg, /?bijen=B6 en /?smileys=B6 de spelvormen. Niet gelinkt vanuit de app.
 */
export function ItemPreview({ params }: { params: URLSearchParams }) {
  const id = params.get('som') ?? params.get('uitleg') ?? params.get('bijen') ?? params.get('smileys') ?? 'T1';
  const block = BLOCK_BY_ID[id] ?? BLOCK_BY_ID.T1;
  const level = Number(params.get('niveau') ?? 3);
  const seed = Number(params.get('seed') ?? 1);
  const mode = (params.get('vorm') as 'toetsen' | 'kiezen') ?? 'toetsen';
  const [n, setN] = useState(0);
  const problem = useMemo(() => block.generator!({ level, rng: createRng(seed * 7919 + n) }), [block, level, seed, n]);
  const set = useMemo(() => {
    const out: Problem[] = [];
    const rng = createRng(seed * 31 + 7);
    for (let t = 0; out.length < 4 && t < 80; t++) {
      const p = block.generator!({ level, rng });
      if (p.label && p.kind !== 'choice' && !p.figure && !out.some((o) => o.answer === p.answer)) out.push(p);
    }
    return out;
  }, [block, level, seed]);
  if (params.has('bijen') || params.has('smileys')) {
    return (
      <div className="session"><main className="session-main">
        {params.has('smileys') ? <SmileyRound problems={set} seed={seed} onDone={() => undefined} /> : <BeeFlight problems={set} mode="bijen" seed={seed} onDone={() => undefined} />}
      </main></div>
    );
  }
  if (params.has('uitleg')) {
    return (
      <div className="session"><main className="session-main"><Lesson block={block} onDone={() => undefined} onActivity={() => undefined} /></main></div>
    );
  }
  return (
    <div className="session">
      <main className="session-main" data-key={problem.key}>
        <ItemPlayer key={problem.key} problem={problem} mode={problem.kind === 'choice' ? 'kiezen' : mode} guided={params.has('begeleid')} onDone={() => setN(n + 1)} />
      </main>
    </div>
  );
}
