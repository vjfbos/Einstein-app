import { useState } from 'react';
import { GAME_BY_ID } from './index';

/** Testpagina: ?spel=<id> toont één spel los (voor controle en screenshots). */
export function GamePreview({ id }: { id: string }) {
  const g = GAME_BY_ID[id];
  const [score, setScore] = useState(0);
  const [over, setOver] = useState<string | null>(null);
  if (!g) return <p>Onbekend spel: {id}</p>;
  const G = g.Component;
  return (
    <div className="session">
      <div className="game-bar"><strong>{g.name}</strong><span className="game-live">{score} <small>{g.unit}</small></span></div>
      <main className="session-main">
        <div className="game-stage" style={{ gridTemplateRows: '1fr' }}>
          <div className="game-area">
            <G seed={20261214} reduced={false} paused={false} onScore={setScore} onOver={(r) => setOver(r.text)} onActivity={() => {}} />
          </div>
        </div>
        {over && <p className="game-over-test" data-testid="over">{over}</p>}
      </main>
    </div>
  );
}
