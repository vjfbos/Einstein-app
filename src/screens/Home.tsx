import { useMemo } from 'react';
import { BLOCK_BY_ID } from '../curriculum/blocks';
import { dayKey } from '../engine/events';
import { computeStreak, currentBlock, practiceDays, totalDonuts } from '../engine/progress';
import { useApp } from '../store/app';
import { useProgress, useTheme } from '../hooks';
import { Bee } from '../components/art/Bee';
import { Donut } from '../components/art/Donut';
import { HexSticker } from '../components/art/Misc';
import type { Screen } from '../App';

export function Home({ go }: { go(s: Screen): void }) {
  const theme = useTheme();
  const events = useApp((s) => s.events);
  const settings = useApp((s) => s.settings);
  const cosmetics = useApp((s) => s.cosmetics);
  const progress = useProgress();
  const today = dayKey(Date.now());
  const days = useMemo(() => practiceDays(events), [events]);
  const streak = computeStreak(days, today);
  const blockId = currentBlock(progress, settings.focus);
  const block = blockId ? BLOCK_BY_ID[blockId] : null;
  const earned = totalDonuts(events);
  const toDecorate = Math.max(0, earned - cosmetics.donuts.length);
  const greeting = useMemo(() => theme.greeting[new Date().getDate() % theme.greeting.length], [theme]);
  const bp = blockId ? progress.blocks[blockId] : null;

  // Laatste 7 dagen als honingraatjes
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const k = dayKey(d.getTime());
    return { k, done: days.includes(k), label: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][d.getDay()], today: k === today };
  });

  return (
    <div className="home">
      <header className="home-top">
        <div className="brand">
          <Bee size={44} flap={false} />
          <span>Rekenbij</span>
        </div>
        <div className="home-top-right">
          <span className="theme-chip">{theme.name}</span>
          <button type="button" className="btn btn-quiet" onClick={() => go('ouders')} aria-label="Voor ouders">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
              <rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2.2" fill="none" />
            </svg>
            Ouders
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-zoem">
          <Bee size={170} mood={streak.practicedToday ? 'trots' : 'blij'} outfit={theme.beeOutfit} className="zoem-bob" />
        </div>
        <div className="hero-text">
          <h1>Hoi {settings.childName}</h1>
          <p className="hero-greet">{streak.practicedToday ? 'Je hebt vandaag al geoefend. Nog een ronde mag altijd.' : greeting}</p>
          {block && (
            <p className="hero-plan">
              Vandaag: <strong>{block.name}</strong>
              {bp && bp.phase !== 'begrijpen' && (
                <span className="mini-progress" aria-label={`voortgang ${Math.round(bp.readiness * 100)}%`}>
                  <span style={{ width: `${Math.round(bp.readiness * 100)}%` }} />
                </span>
              )}
            </p>
          )}
          <button type="button" className="btn btn-primary btn-huge" onClick={() => go('sessie')}>
            Start je sessie
            <small>{settings.sessionMinutes} minuten</small>
          </button>
        </div>
      </section>

      <section className="streak-card" aria-label="Je oefendagen">
        <div className="streak-cells">
          {week.map((d) => (
            <div key={d.k} className={`streak-cell ${d.done ? 'is-done' : ''} ${d.today ? 'is-today' : ''}`}>
              <svg viewBox="0 0 40 46" width="40" height="46" aria-hidden>
                <polygon points="20,2 38,12 38,34 20,44 2,34 2,12" />
              </svg>
              <span>{d.label}</span>
            </div>
          ))}
        </div>
        <p>
          {streak.current > 0 ? (
            <>
              <strong>{streak.current} {streak.current === 1 ? 'dag' : 'dagen'}</strong> op rij geoefend
              {streak.usingRestDay ? ' (gisteren was een rustdag)' : ''}
            </>
          ) : (
            'Elke dag even oefenen werkt het best. Eén dag overslaan mag.'
          )}
        </p>
      </section>

      <nav className="tiles">
        <button type="button" className="tile" onClick={() => go('bakkerij')}>
          <Donut size={84} glaze={theme.donutGlaze[1] ?? '#E86A8E'} toppings={['spikkels']} seed={3} />
          <span className="tile-title">Donutbakkerij</span>
          <span className="tile-sub">{toDecorate > 0 ? `${toDecorate} om te versieren` : `${cosmetics.donuts.length} in de vitrine`}</span>
        </button>
        <button type="button" className="tile" onClick={() => go('bijen')}>
          <Bee size={96} flap={false} look={{ body: '#F2B233', stripe: '#3B2F6B', wing: '#FFFFFF', extra: 'kroon' }} />
          <span className="tile-title">Bijenverzameling</span>
          <span className="tile-sub">Gewone en zeldzame bijen</span>
        </button>
        <button type="button" className="tile" onClick={() => go('stickers')}>
          <HexSticker size={84} color="#2FA37A" label="badge" code="T1" earned />
          <span className="tile-title">Badges</span>
          <span className="tile-sub">Eén per onderwerp dat je beheerst</span>
        </button>
      </nav>
    </div>
  );
}
