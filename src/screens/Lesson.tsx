import { useMemo, useState } from 'react';
import type { Block } from '../curriculum/types';
import { Bee } from '../components/art/Bee';
import { Flower } from '../components/art/Flower';
import { ArrayModel } from '../components/ArrayModel';
import { ZoemSays } from '../components/ZoemSays';
import { ExplainModel, ItemPlayer, problemSize, type ProblemResult } from '../components/ItemPlayer';
import { ModelView } from '../components/ModelView';
import { ProblemView } from '../components/ProblemView';
import type { Problem } from '../curriculum/types';
import { createRng } from '../lib/rng';
import { buildProblem } from '../curriculum/generators/tables';
import { useTheme } from '../hooks';
import { sfx } from '../audio/sound';

interface Props {
  block: Block;
  onDone(checkResults: ProblemResult[]): void;
  onActivity(): void;
}

type Step = 'concreet' | 'schematisch' | 'abstract';

/** Uitleg van een bouwsteen: concreet → schematisch → abstract. */
export function Lesson(props: Props) {
  return props.block.lesson ? <TableLesson {...props} /> : <ConceptLesson {...props} />;
}

function StepBar({ step, labels }: { step: Step; labels: [string, string, string] }) {
  return (
    <ol className="lesson-steps" aria-label="Stappen">
      {(['concreet', 'schematisch', 'abstract'] as Step[]).map((s, i) => (
        <li key={s} className={s === step ? 'is-active' : ''}>
          <span>{i + 1}</span> {labels[i]}
        </li>
      ))}
    </ol>
  );
}

/** Voorbeeldsommen voor de uitleg: makkelijk (niveau 1), met een model of plaatje. */
export function exampleProblems(block: Block, n: number, seed = Date.now()): Problem[] {
  const rng = createRng(seed);
  const seen = new Set<string>();
  const out: Problem[] = [];
  for (let i = 0; out.length < n && i < 40; i++) {
    const p = block.generator!({ level: i < 20 ? 1 : 2, rng, seen });
    if (seen.has(p.key)) continue;
    seen.add(p.key);
    out.push(p);
  }
  return out;
}

/** Algemene uitleg: Zoem vertelt het idee, dan een voorbeeld stap voor stap, dan drie controlevragen. */
function ConceptLesson({ block, onDone, onActivity }: Props) {
  const [step, setStep] = useState<Step>('concreet');
  const examples = useMemo(() => {
    const ex = exampleProblems(block, 6);
    // Bij voorkeur een voorbeeld met een model om te laten zien
    const withModel = ex.find((p) => p.model || p.figure) ?? ex[0];
    const rest = ex.filter((p) => p !== withModel);
    return { show: withModel, walk: rest.find((p) => p.steps.length >= 2) ?? rest[0], check: rest.filter((p) => p !== rest.find((q) => q.steps.length >= 2)).slice(0, 3) };
  }, [block]);
  const teach = block.teach ?? { intro: block.name, tip: '' };
  return (
    <div className="lesson">
      <StepBar step={step} labels={['Idee', 'Voorbeeld', 'Zelf doen']} />
      {step === 'concreet' && (
        <div className="lesson-panel">
          <ZoemSays mood="nieuwsgierig">{teach.intro}</ZoemSays>
          <div className="model-stage">
            <p className="model-caption">Bijvoorbeeld</p>
            {examples.show.prompt && <p className="item-prompt">{examples.show.prompt}</p>}
            {examples.show.figure && <ModelView model={examples.show.figure} size="vraag" />}
            <ProblemView tokens={examples.show.tokens} input={examples.show.answer} kind={examples.show.kind} unit={examples.show.unit} state="good" size="m" />
            {!examples.show.figure && examples.show.model && <ModelView model={examples.show.model} size="vraag" />}
          </div>
          <div className="lesson-actions">
            <button type="button" className="btn btn-primary" onClick={() => { onActivity(); setStep('schematisch'); }}>Laat een voorbeeld zien</button>
          </div>
        </div>
      )}
      {step === 'schematisch' && <WalkThrough problem={examples.walk} tip={teach.tip} onActivity={onActivity} onNext={() => { onActivity(); setStep('abstract'); }} />}
      {step === 'abstract' && <Checks problems={examples.check} onDone={onDone} onActivity={onActivity} />}
    </div>
  );
}

/** Een voorbeeld: tik steeds op "Volgende stap" tot het antwoord er staat. */
function WalkThrough({ problem, tip, onNext, onActivity }: { problem: Problem; tip: string; onNext(): void; onActivity(): void }) {
  const [shown, setShown] = useState(0);
  const done = shown >= problem.steps.length;
  return (
    <div className="lesson-panel">
      <ZoemSays mood="denkend">{shown === 0 ? `${tip} Kijk maar mee.` : done ? 'Zo doe je het. Nu jij.' : 'En dan…'}</ZoemSays>
      <div className="walk">
        <div className="walk-problem">
          {problem.prompt && <p className="item-prompt">{problem.prompt}</p>}
          {problem.figure && <ModelView model={problem.figure} size="vraag" />}
          <ProblemView tokens={problem.tokens} input={done ? problem.answer : ''} kind={problem.kind} unit={problem.unit} state={done ? 'good' : 'idle'} size={problemSize(problem) === 'xl' ? 'l' : problemSize(problem)} />
        </div>
        <div className="walk-side">
          <ol className="walk-steps">
            {problem.steps.slice(0, shown).map((s, i) => <li key={i}>{s}</li>)}
          </ol>
          {problem.model && shown > 0 && (
            <div className="model-card"><ExplainModel problem={problem} /></div>
          )}
        </div>
      </div>
      <div className="lesson-actions">
        {!done ? (
          <button type="button" className="btn btn-primary" onClick={() => { onActivity(); sfx.plop(); setShown(shown + 1); }}>{shown === 0 ? 'Eerste stap' : 'Volgende stap'}</button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onNext}>Nu zelf</button>
        )}
      </div>
    </div>
  );
}

function Checks({ problems, onDone, onActivity }: { problems: Problem[]; onDone(r: ProblemResult[]): void; onActivity(): void }) {
  const [i, setI] = useState(0);
  const [results, setResults] = useState<ProblemResult[]>([]);
  const p = problems[i];
  return (
    <div className="lesson-panel">
      <p className="lesson-count">Controlevraag {i + 1} van {problems.length}</p>
      <ItemPlayer
        key={p.key}
        problem={p}
        mode={p.kind === 'choice' ? 'kiezen' : 'toetsen'}
        guided
        onActivity={onActivity}
        onDone={(r) => {
          const next = [...results, r];
          setResults(next);
          if (i + 1 < problems.length) setI(i + 1);
          else onDone(next);
        }}
      />
    </div>
  );
}

function TableLesson({ block, onDone, onActivity }: Props) {
  const [step, setStep] = useState<Step>('concreet');
  const spec = block.lesson!;
  const table = spec.focus[spec.focus.length > 1 ? 1 : 0];

  return (
    <div className="lesson">
      <ol className="lesson-steps" aria-label="Stappen">
        {(['concreet', 'schematisch', 'abstract'] as Step[]).map((s, i) => (
          <li key={s} className={s === step ? 'is-active' : ''}>
            <span>{i + 1}</span> {s === 'concreet' ? 'Zien' : s === 'schematisch' ? 'Tekenen' : 'Rekenen'}
          </li>
        ))}
      </ol>
      {step === 'concreet' && <Concreet block={block} table={table} onNext={() => { onActivity(); setStep('schematisch'); }} />}
      {step === 'schematisch' && <Schematisch block={block} table={table} onNext={() => { onActivity(); setStep('abstract'); }} onActivity={onActivity} />}
      {step === 'abstract' && <Abstract block={block} onDone={onDone} onActivity={onActivity} />}
    </div>
  );
}

/** Concreet: bloemen met elk evenveel bijtjes. Tik om er een bloem bij te zetten. */
function Concreet({ block, table, onNext }: { block: Block; table: number; onNext(): void }) {
  const theme = useTheme();
  const [groups, setGroups] = useState(1);
  const max = block.lesson!.strategy === 'splitsen' ? 7 : 5;
  const size = Math.min(table, 10);
  const strategy = block.lesson!.strategy;
  const text =
    groups === 1
      ? `Op deze bloem zitten ${size} bijen. Zet er steeds een bloem bij en kijk hoe het totaal groeit.`
      : groups < max
        ? `${groups} bloemen met elk ${size} bijtjes. Dat is ${groups} × ${size} = ${groups * size}. Nog een erbij?`
        : strategy === 'splitsen'
          ? `${groups} × ${size} = ${groups * size}. Zie je? Eerst 5 bloemen (${5 * size}), dan nog ${groups - 5} erbij (${(groups - 5) * size}).`
          : `${groups} × ${size} = ${groups * size}. "Keer" betekent: zoveel groepjes van ${size}.`;
  return (
    <div className="lesson-panel">
      <ZoemSays mood="nieuwsgierig">{text}</ZoemSays>
      <div className="garden">
        {Array.from({ length: groups }, (_, g) => (
          <div key={g} className={`garden-group ${strategy === 'splitsen' && g >= 5 ? 'garden-group-2' : ''}`}>
            <div className="garden-bees">
              {Array.from({ length: size }, (_, b) => (
                <Bee key={b} size={38} flap={false} outfit={theme.beeOutfit} />
              ))}
            </div>
            <Flower size={58} kind={theme.flower.kind} petal={theme.flower.petals[g % theme.flower.petals.length]} center={theme.flower.center} happy />
          </div>
        ))}
      </div>
      <div className="skip-count" aria-label="Tellen in sprongen">
        {Array.from({ length: groups }, (_, g) => (
          <span key={g} className="skip-chip">{(g + 1) * size}</span>
        ))}
      </div>
      <div className="lesson-actions">
        {groups < max ? (
          <button type="button" className="btn btn-primary" onClick={() => { sfx.plop(); setGroups(groups + 1); }}>
            Nog een bloem erbij
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onNext}>
            Verder
          </button>
        )}
      </div>
    </div>
  );
}

/** Schematisch: het rechthoekmodel. Kies het aantal rijen en zie de som. */
function Schematisch({ block, table, onNext, onActivity }: { block: Block; table: number; onNext(): void; onActivity(): void }) {
  const strategy = block.lesson!.strategy;
  const [rows, setRows] = useState(strategy === 'splitsen' ? 7 : strategy === 'verdubbelen' ? 2 : 3);
  const [turned, setTurned] = useState(false);
  const [seen, setSeen] = useState(1);
  const cols = table;
  const r = turned ? cols : rows;
  const c = turned ? rows : cols;
  const split = strategy === 'splitsen' && r > 5 && r < 10 ? 5 : strategy === 'verdubbelen' && r === 4 ? 2 : undefined;

  const explanation = {
    groepjes: `Elke rij is een groepje van ${cols}. ${rows} rijen = ${rows} × ${cols} = ${rows * cols}.`,
    verdubbelen: rows === 4
      ? `4 × ${cols} is het dubbele van 2 × ${cols}. ${2 * cols} + ${2 * cols} = ${4 * cols}.`
      : `Kies 4 rijen: dan zie je dat 4 keer het dubbele is van 2 keer.`,
    splitsen: rows > 5 && rows < 10
      ? `Splits ${rows} × ${cols} in 5 × ${cols} = ${5 * cols} en ${rows - 5} × ${cols} = ${(rows - 5) * cols}. Samen ${rows * cols}.`
      : `Kies 6, 7, 8 of 9 rijen. Dan splitsen we bij de 5.`,
    omdraaien: turned
      ? `Omgedraaid: ${cols} × ${rows} = ${rows * cols}. Hetzelfde aantal! Weet je er één, dan weet je ze allebei.`
      : `${rows} × ${cols} = ${rows * cols}. Tik op "Draai om" en kijk wat er gebeurt.`,
  }[strategy];

  const change = (d: number) => {
    onActivity();
    sfx.tap();
    setRows((x) => Math.max(1, Math.min(10, x + d)));
    setSeen((s) => s + 1);
  };

  return (
    <div className="lesson-panel">
      <ZoemSays mood="denkend">{explanation}</ZoemSays>
      <div className="model-stage">
        <ArrayModel rows={r} cols={c} split={split} key={`${r}x${c}`} cell={r * c > 60 ? 30 : 40} />
      </div>
      <div className="lesson-actions">
        <button type="button" className="btn btn-round" onClick={() => change(-1)} aria-label="Eén rij minder">−</button>
        <span className="row-count">{rows} rijen</span>
        <button type="button" className="btn btn-round" onClick={() => change(1)} aria-label="Eén rij meer">+</button>
        {strategy === 'omdraaien' && (
          <button type="button" className="btn" onClick={() => { setTurned(!turned); setSeen((s) => s + 1); }}>
            Draai om
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={onNext} disabled={seen < 2}>
          Verder
        </button>
      </div>
    </div>
  );
}

/** Abstract: drie controlevragen met de kale som. */
function Abstract({ block, onDone, onActivity }: { block: Block; onDone(r: ProblemResult[]): void; onActivity(): void }) {
  const problems = useMemo(() => {
    const t = block.lesson!.focus;
    const picks: [number, number][] = block.lesson!.strategy === 'splitsen' ? [[6, t[0]], [7, t[1] ?? t[0]], [8, t[2] ?? t[0]]] : [[3, t[0]], [4, t[1] ?? t[0]], [6, t[2] ?? t[0]]];
    return picks.map(([a, b]) => buildProblem(block.id, 2, a, b, 'product'));
  }, [block]);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<ProblemResult[]>([]);
  return (
    <div className="lesson-panel">
      <p className="lesson-count">Controlevraag {i + 1} van {problems.length}</p>
      <ItemPlayer
        key={problems[i].key}
        problem={problems[i]}
        mode="toetsen"
        guided
        onActivity={onActivity}
        onDone={(r) => {
          const next = [...results, r];
          setResults(next);
          if (i + 1 < problems.length) setI(i + 1);
          else onDone(next);
        }}
      />
    </div>
  );
}
