import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GAME_BOX_SIZE, useApp } from '../store/app';
import type { GameEvent } from '../engine/events';
import { dayKey } from '../engine/events';
import { useReducedMotion } from '../hooks';
import { sfx } from '../audio/sound';
import { CHOOSE_AFTER, GAME_BY_ID, GameIcon, bestScores, gameOfTheDay, gamesPlayed } from './index';
import type { GameDef } from './types';

interface Props {
  sessionId: string;
  paused: boolean;
  timeUp: boolean;
  onActivity(): void;
  onFinish(): void;
}

type Phase = 'kies' | 'intro' | 'spelen' | 'einde' | 'doos-vol';

/** Seed die per dag verschilt, zodat het speelveld elke dag anders is. */
function daySeed(run: number) {
  const k = dayKey(Date.now()).replace(/-/g, '');
  return Number(k) * 31 + run * 7919;
}

/**
 * Het beloningsspelletje na de les: elke dag een ander spel. Wat ze leuk vindt, bewaart ze in
 * haar spelletjesdoos (max. 13). Na 10 gespeelde spelletjes mag ze ook uit haar doos kiezen.
 */
export function RewardGames({ sessionId, paused, timeUp, onActivity, onFinish }: Props) {
  const events = useApp((s) => s.events);
  const upsertEvent = useApp((s) => s.upsertEvent);
  const box = useApp((s) => s.cosmetics.gameBox);
  const updateCosmetics = useApp((s) => s.updateCosmetics);
  const reduced = useReducedMotion();

  // Vast bij de start van de beloning
  const start = useRef<{ today: GameDef; canChoose: boolean; played: number } | null>(null);
  if (!start.current) {
    const played = gamesPlayed(events);
    start.current = { today: gameOfTheDay(events), canChoose: played >= CHOOSE_AFTER && box.length > 0, played };
  }
  const { today, canChoose, played } = start.current;

  const [game, setGame] = useState<GameDef>(today);
  const [phase, setPhase] = useState<Phase>(canChoose ? 'kies' : 'intro');
  const [run, setRun] = useState(0);
  const [live, setLive] = useState(0);
  const [result, setResult] = useState<{ score: number; text: string } | null>(null);
  const [toss, setToss] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const liveRef = useRef(0);
  const best = useMemo(() => bestScores(events), [events]);

  const evId = `${sessionId}:${game.id}`;
  const record = useCallback(
    (score: number | null) => {
      const prev = useApp.getState().events.find((e) => e.id === evId) as GameEvent | undefined;
      const def = game;
      let b = prev?.best ?? null;
      if (score !== null && (b === null || (def.lowerIsBetter ? score < b : score > b))) b = score;
      upsertEvent({ type: 'game', id: evId, ts: prev?.ts ?? Date.now(), sessionId, gameId: game.id, plays: (prev?.plays ?? 0) + (score === null ? 1 : 0), best: b });
    },
    [evId, game, sessionId, upsertEvent],
  );

  const play = () => {
    onActivity();
    sfx.tap();
    record(null);
    liveRef.current = 0;
    setLive(0);
    setResult(null);
    setRun((r) => r + 1);
    setPhase('spelen');
  };

  const onOver = useCallback(
    (r: { score: number; text: string }) => {
      record(r.score);
      setResult(r);
      setPhase('einde');
    },
    [record],
  );
  const onScore = useCallback((n: number) => {
    liveRef.current = n;
    setLive(n);
  }, []);

  // Tijd om: het potje mag nog even af, maar niet eindeloos
  useEffect(() => {
    if (!timeUp || phase !== 'spelen' || paused) return;
    const t = setTimeout(() => onOver({ score: liveRef.current, text: 'De tijd is om.' }), 45_000);
    return () => clearTimeout(t);
  }, [timeUp, phase, paused, onOver]);

  const inBox = box.includes(game.id);
  const save = () => {
    onActivity();
    if (inBox) return;
    if (box.length >= GAME_BOX_SIZE) {
      setToss(null);
      setPhase('doos-vol');
      return;
    }
    updateCosmetics({ gameBox: [...box, game.id] });
    sfx.good();
    setSavedMsg(`${game.name} zit in je spelletjesdoos.`);
  };
  const swap = () => {
    if (!toss) return;
    updateCosmetics({ gameBox: [...box.filter((id) => id !== toss), game.id] });
    sfx.good();
    setSavedMsg(`${GAME_BY_ID[toss].name} eruit, ${game.name} erin.`);
    setPhase('einde');
  };

  const G = game.Component;
  const bestHere = best[game.id];

  return (
    <div className="reward">
      {phase === 'kies' && (
        <div className="lesson-panel center reward-choose">
          <span className="panel-title">Wat wil je spelen?</span>
          <button type="button" className="game-pick is-today" onClick={() => { setGame(today); setPhase('intro'); }}>
            <GameIcon id={today.id} size={96} />
            <span>
              <small>Nieuw spel van vandaag</small>
              <strong>{today.name}</strong>
              <em>{today.tagline}</em>
            </span>
          </button>
          <p className="reward-or">of kies uit je spelletjesdoos</p>
          <div className="box-grid">
            {box.map((id) => GAME_BY_ID[id] && (
              <button key={id} type="button" className="box-item" onClick={() => { setGame(GAME_BY_ID[id]); setPhase('intro'); }}>
                <GameIcon id={id} size={72} />
                <span>{GAME_BY_ID[id].name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'intro' && (
        <div className="lesson-panel center game-intro">
          <GameIcon id={game.id} size={132} />
          <div className="game-intro-text">
            <small>{game.id === today.id ? 'Spel van vandaag' : 'Uit je spelletjesdoos'}</small>
            <h2>{game.name}</h2>
            <p className="game-tagline">{game.tagline}</p>
            <p>{game.howTo}</p>
            {bestHere !== undefined && <p className="game-best">Jouw beste: {bestHere} {game.unit}</p>}
          </div>
          <button type="button" className="btn btn-primary btn-big" onClick={play}>Spelen</button>
          {!canChoose && played < CHOOSE_AFTER && (
            <p className="game-note">Nog {CHOOSE_AFTER - played} {CHOOSE_AFTER - played === 1 ? 'spelletje' : 'spelletjes'}, dan mag je ook zelf kiezen uit je spelletjesdoos.</p>
          )}
        </div>
      )}

      {phase === 'spelen' && (
        <div className="game-stage">
          <div className="game-bar">
            <GameIcon id={game.id} size={40} />
            <strong>{game.name}</strong>
            <span className="game-live">{live} <small>{game.unit}</small></span>
          </div>
          {timeUp && <div className="game-timeup">De tijd is om. Maak dit potje rustig af.</div>}
          <div className="game-area">
            <G key={run} seed={daySeed(run)} reduced={reduced} paused={paused} onScore={onScore} onOver={onOver} onActivity={onActivity} />
          </div>
        </div>
      )}

      {phase === 'einde' && result && (
        <div className="lesson-panel center game-end">
          <GameIcon id={game.id} size={96} />
          <span className="panel-title">{game.name}</span>
          <p className="game-result">{result.text}</p>
          {bestHere !== undefined && (
            <p className="game-best">
              {bestHere === result.score ? 'Dat is je beste score tot nu toe.' : `Jouw beste: ${bestHere} ${game.unit}`}
            </p>
          )}
          <div className="game-like">
            {inBox ? (
              <p className="game-saved">✓ {savedMsg ?? 'Dit spel zit in je spelletjesdoos.'}</p>
            ) : (
              <button type="button" className="btn btn-like" onClick={save}>
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M12 20 C5 15 2.5 11.5 4 8 C5.5 4.5 10 4.5 12 8 C14 4.5 18.5 4.5 20 8 C21.5 11.5 19 15 12 20 Z" fill="currentColor" /></svg>
                Leuk! Bewaar in mijn spelletjesdoos
              </button>
            )}
            <small>{box.length} / {GAME_BOX_SIZE} in je doos</small>
          </div>
          <div className="lesson-actions">
            {!timeUp && <button type="button" className="btn btn-big" onClick={play}>Nog een keer</button>}
            <button type="button" className={`btn btn-big ${timeUp ? 'btn-primary' : ''}`} onClick={onFinish}>Klaar voor vandaag</button>
          </div>
        </div>
      )}

      {phase === 'doos-vol' && (
        <div className="lesson-panel center game-full">
          <span className="panel-title">Je spelletjesdoos is vol</span>
          <p>Er passen {GAME_BOX_SIZE} spelletjes in. Kies er één om weg te gooien, dan komt {game.name} erin.</p>
          <div className="box-grid">
            {box.map((id) => GAME_BY_ID[id] && (
              <button key={id} type="button" className={`box-item ${toss === id ? 'is-toss' : ''}`} onClick={() => { onActivity(); setToss(id); }} aria-pressed={toss === id}>
                <GameIcon id={id} size={72} />
                <span>{GAME_BY_ID[id].name}</span>
              </button>
            ))}
          </div>
          <div className="lesson-actions">
            <button type="button" className="btn btn-big" onClick={() => setPhase('einde')}>Toch niet</button>
            <button type="button" className="btn btn-primary btn-big" disabled={!toss} onClick={swap}>
              {toss ? `Gooi ${GAME_BY_ID[toss].name} weg` : 'Kies eerst een spel'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
