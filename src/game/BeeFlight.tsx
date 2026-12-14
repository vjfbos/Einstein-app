import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Problem } from '../curriculum/types';
import { Bee } from '../components/art/Bee';
import { HexCell } from '../components/art/Misc';
import { ExplainModel } from '../components/ItemPlayer';
import { display } from '../curriculum/answers';
import { ZoemSays } from '../components/ZoemSays';
import type { ProblemResult } from '../components/ItemPlayer';
import { PRAISE, pick } from '../components/texts';
import { sfx } from '../audio/sound';
import { useReducedMotion, useTheme } from '../hooks';

export type FlightMode = 'bijen' | 'erbij';

interface Props {
  problems: Problem[];
  mode: FlightMode;
  onDone(results: ProblemResult[]): void;
  onActivity?(): void;
  /** Extra (foute) bloemen, bijv. bij de koninginnenronde. */
  extraFlowers?: string[];
  queen?: boolean;
  /** Seed voor de volgorde van de bloemen. */
  seed?: number;
  onCorrect?(firstTry: boolean): void;
}

interface FlowerSpec {
  key: string;
  /** Bijen-modus: de uitkomst. Erbij-modus: index van de som. */
  value: string;
  problemIdx: number | null;
}

type BeeState = 'fly' | 'drag' | 'selected' | 'return' | 'landed';

interface BeePos {
  x: number;
  y: number;
  state: BeeState;
  from?: { x: number; y: number; t0: number };
  phase: number;
  speed: number;
}

const BEE_W = 112;
const BEE_H = 132;

/**
 * Bijenvlucht (het idee van Jolie): bijtjes met "bij 1, bij 2…" en een som
 * vliegen rond. Sleep (of tik-tik) elk bijtje naar de bloem met de uitkomst.
 * Erbij-variant: het label van de bij ís het getal dat erbij hoort.
 */
export function BeeFlight({ problems, mode, onDone, onActivity, extraFlowers = [], queen, seed = 1, onCorrect }: Props) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const beeEls = useRef<(HTMLDivElement | null)[]>([]);
  const flowerEls = useRef<(HTMLButtonElement | null)[]>([]);
  const pos = useRef<BeePos[]>([]);
  const drag = useRef<{ i: number; dx: number; dy: number; sx: number; sy: number; moved: boolean; pointer: number } | null>(null);
  const startTs = useRef(performance.now());

  const [landed, setLanded] = useState<boolean[]>(() => problems.map(() => false));
  const [happy, setHappy] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [wrongs, setWrongs] = useState<number[]>(() => problems.map(() => 0));
  const [message, setMessage] = useState<{ text: string; mood: 'blij' | 'nieuwsgierig' | 'denkend' | 'trots' } | null>(null);
  const [explain, setExplain] = useState<number | null>(null);
  const results = useRef<(Partial<ProblemResult> & { tries: number })[]>(problems.map(() => ({ tries: 0 })));
  const finished = useRef(false);

  // Bijen dragen in de bijen-modus een som; in de erbij-modus is hun label het getal.
  const beeValues = useMemo(() => problems.map((p) => p.answer), [problems]);

  const flowers: FlowerSpec[] = useMemo(() => {
    const list: FlowerSpec[] = problems.map((p, i) => ({ key: `f${i}`, value: mode === 'bijen' ? p.answer : String(i), problemIdx: i }));
    extraFlowers.forEach((v, i) => list.push({ key: `x${i}`, value: v, problemIdx: null }));
    // Volgorde husselen (voorspelbaar per seed), zodat bij 1 niet altijd boven bloem 1 hangt
    let s = seed * 9301 + 49297;
    return list
      .map((f) => {
        s = (s * 9301 + 49297) % 233280;
        return { f, k: s };
      })
      .sort((a, b) => a.k - b.k)
      .map((x) => x.f);
  }, [problems, extraFlowers, mode, seed]);

  // Startposities
  useLayoutEffect(() => {
    pos.current = problems.map((_, i) => ({ x: 0, y: 0, state: 'fly', phase: i * 1.7 + seed, speed: 0.8 + ((i * 37) % 10) / 25 }));
  }, [problems, seed]);

  const pathAt = useCallback(
    (i: number, t: number) => {
      const z = zone.current;
      const W = z?.clientWidth ?? 800;
      const H = z?.clientHeight ?? 300;
      const n = problems.length;
      const cell = W / n;
      const cx = cell * (i + 0.5) - BEE_W / 2;
      const cy = H * 0.5 - BEE_H / 2 + (i % 2 ? -1 : 1) * Math.min(30, H * 0.1);
      const p = pos.current[i];
      const ax = reduced ? 3 : Math.max(8, Math.min(cell * 0.28, 70));
      const ay = reduced ? 3 : Math.min(36, H * 0.14);
      const sp = reduced ? 0.3 : p.speed;
      const x = cx + Math.sin(t * 0.0008 * sp + p.phase) * ax;
      const y = cy + Math.sin(t * 0.0013 * sp + p.phase * 1.3) * ay;
      return { x: Math.max(0, Math.min(W - BEE_W, x)), y: Math.max(0, Math.min(H - BEE_H, y)) };
    },
    [problems.length, reduced],
  );

  // Animatielus: alleen transform aanpassen, geen React-renders per frame
  useEffect(() => {
    let raf = 0;
    const tick = (t: number) => {
      pos.current.forEach((p, i) => {
        const el = beeEls.current[i];
        if (!el) return;
        if (p.state === 'fly') {
          const q = pathAt(i, t);
          p.x = q.x;
          p.y = q.y;
        } else if (p.state === 'return' && p.from) {
          const k = Math.min(1, (t - p.from.t0) / 450);
          const e = 1 - Math.pow(1 - k, 3);
          const q = pathAt(i, t);
          p.x = p.from.x + (q.x - p.from.x) * e;
          p.y = p.from.y + (q.y - p.from.y) * e;
          if (k >= 1) p.state = 'fly';
        } else if (p.state === 'landed') {
          return;
        }
        el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pathAt]);

  const flowerAt = (clientX: number, clientY: number): number | null => {
    for (let j = 0; j < flowerEls.current.length; j++) {
      const r = flowerEls.current[j]?.getBoundingClientRect();
      if (r && clientX >= r.left - 12 && clientX <= r.right + 12 && clientY >= r.top - 24 && clientY <= r.bottom) return j;
    }
    return null;
  };

  const sendBack = (i: number) => {
    const p = pos.current[i];
    p.from = { x: p.x, y: p.y, t0: performance.now() };
    p.state = 'return';
  };

  const finishIfDone = (nextLanded: boolean[]) => {
    if (finished.current || !nextLanded.every(Boolean)) return;
    finished.current = true;
    setMessage({ text: queen ? 'Koninginnenronde gehaald. Er komt een zeldzame bij in je verzameling.' : pick(PRAISE), mood: 'trots' });
    setTimeout(() => {
      onDone(
        problems.map((problem, i) => {
          const r = results.current[i];
          return { problem, given: r.given ?? problem.answer, correct: r.tries === 1, tries: r.tries, hintUsed: r.tries > 1, ms: r.ms ?? 0 };
        }),
      );
    }, 1200);
  };

  const tryDrop = (beeIdx: number, flowerIdx: number) => {
    onActivity?.();
    const fl = flowers[flowerIdx];
    if (happy.includes(flowerIdx)) {
      // Op deze bloem zit al een bij
      setSelected(null);
      sendBack(beeIdx);
      return;
    }
    // Bijen-modus: de som van de bij wordt beoordeeld, het antwoord is het getal op de bloem.
    // Erbij-modus: de som op de bloem wordt beoordeeld, het antwoord is het getal van de bij.
    const probIdx = mode === 'bijen' ? beeIdx : (fl.problemIdx ?? beeIdx);
    const given = mode === 'bijen' ? fl.value : beeValues[beeIdx];
    const correct = fl.problemIdx !== null && problems[fl.problemIdx].answer === beeValues[beeIdx];
    const r = results.current[probIdx];
    r.tries++;
    if (r.given === undefined) {
      r.given = given;
      r.ms = Math.round(performance.now() - startTs.current);
    }
    setSelected(null);

    if (correct) {
      sfx.plop();
      setTimeout(() => sfx.good(), 120);
      onCorrect?.(r.tries === 1);
      // Naar de bloem vliegen
      const el = beeEls.current[beeIdx];
      const fr = flowerEls.current[flowerIdx]?.getBoundingClientRect();
      const zr = zone.current?.getBoundingClientRect();
      const p = pos.current[beeIdx];
      p.state = 'landed';
      if (el && fr && zr) {
        const x = fr.left - zr.left + fr.width / 2 - BEE_W / 2;
        const y = fr.top - zr.top - BEE_H * 0.55;
        el.classList.add('landing');
        el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(0.8)`;
      }
      // Uitkomsten zijn uniek, dus bij i hoort altijd bij som i
      const nl = landed.slice();
      nl[beeIdx] = true;
      setLanded(nl);
      setHappy((h) => [...h, flowerIdx]);
      setExplain(null);
      setMessage({ text: pick(['Klopt.', 'Goed.', 'Precies.', 'Netjes.']), mood: 'blij' });
      finishIfDone(nl);
      return;
    }

    sfx.tryAgain();
    sendBack(beeIdx);
    const w = wrongs.slice();
    w[probIdx]++;
    setWrongs(w);
    const prob = problems[probIdx];
    const label = `bij ${mode === 'erbij' ? beeValues[beeIdx] : beeIdx + 1}`;
    if (w[probIdx] >= 2) {
      setExplain(probIdx);
      setMessage({ text: `Zo reken je ${prob.text.replace(' = ?', '').replace('?', '…')} uit: ${prob.steps.join(' → ')}`, mood: 'denkend' });
    } else if (mode === 'bijen') {
      setMessage({ text: `Dat vakje hoort niet bij ${label}. ${prob.hint}`, mood: 'nieuwsgierig' });
    } else {
      setMessage({ text: `${label} past hier niet. ${prob.hint}`, mood: 'nieuwsgierig' });
    }
  };

  // ── Aanwijzer: slepen of tikken ─────────────────────────────
  const onPointerDown = (i: number) => (e: React.PointerEvent) => {
    if (pos.current[i]?.state === 'landed') return;
    e.preventDefault();
    onActivity?.();
    const zr = zone.current!.getBoundingClientRect();
    const p = pos.current[i];
    drag.current = { i, dx: e.clientX - zr.left - p.x, dy: e.clientY - zr.top - p.y, sx: e.clientX, sy: e.clientY, moved: false, pointer: e.pointerId };
    p.state = 'drag';
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    sfx.zoem();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 10) d.moved = true;
    const zr = zone.current!.getBoundingClientRect();
    const p = pos.current[d.i];
    p.x = e.clientX - zr.left - d.dx;
    p.y = e.clientY - zr.top - d.dy;
    const el = beeEls.current[d.i];
    if (el) el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(1.08)`;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) {
      // Tik: bij kiezen (of loslaten), daarna op een bloem tikken
      if (selected === d.i) {
        setSelected(null);
        sendBack(d.i);
      } else {
        if (selected !== null) sendBack(selected);
        setSelected(d.i);
        pos.current[d.i].state = 'selected';
      }
      return;
    }
    const j = flowerAt(e.clientX, e.clientY);
    if (j !== null) tryDrop(d.i, j);
    else sendBack(d.i);
  };

  const onFlowerTap = (j: number) => {
    if (selected === null) {
      setMessage({ text: mode === 'bijen' ? 'Kies eerst een bij: sleep hem hierheen, of tik hem aan.' : 'Welke bij hoort erbij? Kies eerst een bij.', mood: 'blij' });
      return;
    }
    tryDrop(selected, j);
  };

  const intro =
    mode === 'bijen'
      ? queen
        ? 'Koninginnenronde: één lastige som. Breng de koningin naar het goede vakje.'
        : 'Sleep elke bij naar het vakje met de uitkomst van zijn som.'
      : 'Welke bij hoort erbij? Het getal op de bij maakt de som compleet.';

  const explainProb = explain !== null ? problems[explain] : null;
  const glowFlower = explain !== null ? flowers.findIndex((f) => f.problemIdx === explain) : -1;

  return (
    <div className={`flight ${queen ? 'flight-queen' : ''}`} ref={wrap}>
      <div className="flight-msg">
        <ZoemSays mood={message?.mood ?? 'blij'} size={64}>
          {message?.text ?? intro}
        </ZoemSays>
        {explainProb && explainProb.model && (
          <div className="flight-explain">
            <ExplainModel problem={explainProb} small />
          </div>
        )}
      </div>
      <div className="flight-zone" ref={zone} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        {problems.map((p, i) => {
          const isLanded = landed[i];
          return (
            <div
              key={p.key}
              ref={(el) => {
                beeEls.current[i] = el;
              }}
              className={`flybee ${selected === i ? 'flybee-selected' : ''} ${isLanded ? 'flybee-landed' : ''} ${queen ? 'flybee-queen' : ''}`}
              onPointerDown={onPointerDown(i)}
              role="button"
              aria-label={mode === 'bijen' ? `bij ${i + 1}: ${p.text}` : `bij ${beeValues[i]}`}
              tabIndex={0}
            >
              <div className="bee-tag">{mode === 'bijen' ? (queen ? 'koningin' : `bij ${i + 1}`) : `bij ${display(p.kind, beeValues[i])}`}</div>
              <Bee size={queen ? 112 : 96} mood={isLanded ? 'trots' : selected === i ? 'nieuwsgierig' : 'blij'} outfit={theme.beeOutfit} look={queen ? { body: '#F2B233', stripe: '#3B2F6B', wing: '#FFFFFF', extra: 'kroon' } : undefined} />
              {mode === 'bijen' && (
                <div className={`bee-sign ${(p.label ?? '').length > 9 ? 'bee-sign-long' : ''}`}>
                  {p.label ?? p.text}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flowers">
        {flowers.map((f, j) => {
          const prob = f.problemIdx !== null ? problems[f.problemIdx] : null;
          const done = happy.includes(j);
          return (
            <button
              key={f.key}
              type="button"
              ref={(el) => {
                flowerEls.current[j] = el;
              }}
              className={`flower-target ${done ? 'flower-done' : ''} ${glowFlower === j ? 'flower-glow' : ''}`}
              onClick={() => onFlowerTap(j)}
              aria-label={mode === 'bijen' ? `vakje ${display(problems[0]?.kind ?? 'int', f.value)}` : `vakje ${prob?.text}`}
            >
              <HexCell size={mode === 'erbij' ? 150 : 124} done={done} />
              <span className={`flower-label ${mode === 'erbij' ? 'flower-label-sum' : ''} ${mode === 'bijen' && display(problems[0]?.kind ?? 'int', f.value).length > 5 ? 'flower-label-long' : ''}`}>
                {mode === 'bijen' ? (
                  display(problems[0]?.kind ?? 'int', f.value)
                ) : prob ? (
                  <>
                    {prob.a} × <span className="mini-bee">{done ? prob.answer : <Bee size={34} flap={false} />}</span> = {(prob.a ?? 0) * (prob.b ?? 0)}
                  </>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
