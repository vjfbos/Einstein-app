import { useEffect, useMemo, useState } from 'react';
import { BLOCKS, DOMAINS } from '../curriculum/blocks';
import { totalDonuts } from '../engine/progress';
import { BEES, GLAZES, TOPPINGS, earnedBees, rewardStats, toppingAvailable } from '../engine/rewards';
import { uid } from '../lib/rng';
import { useApp } from '../store/app';
import { useProgress, useTheme } from '../hooks';
import { Bee } from '../components/art/Bee';
import { Donut } from '../components/art/Donut';
import { HexSticker } from '../components/art/Misc';
import { ZoemSays } from '../components/ZoemSays';
import { sfx } from '../audio/sound';

function TopBar({ title, onBack }: { title: string; onBack(): void }) {
  return (
    <header className="page-top">
      <button type="button" className="btn btn-quiet" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M15 5 L8 12 L15 19" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Terug
      </button>
      <h1>{title}</h1>
      <span />
    </header>
  );
}

/** Donutbakkerij: elke verdiende donut mag je zelf versieren. */
export function Bakery({ onBack }: { onBack(): void }) {
  const events = useApp((s) => s.events);
  const cosmetics = useApp((s) => s.cosmetics);
  const updateCosmetics = useApp((s) => s.updateCosmetics);
  const theme = useTheme();
  const earned = totalDonuts(events);
  const toDecorate = Math.max(0, earned - cosmetics.donuts.length);
  const month = new Date().getMonth() + 1;
  const [glaze, setGlaze] = useState(theme.donutGlaze[0] ?? GLAZES[0]);
  const [toppings, setToppings] = useState<string[]>(['gezichtje']);
  const [seed] = useState(() => Math.floor(Math.random() * 1000));
  const glazes = [...new Set([...theme.donutGlaze, ...GLAZES])];

  const toggle = (id: string) => {
    sfx.tap();
    setToppings((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  };

  const bake = () => {
    sfx.fanfare();
    updateCosmetics({ donuts: [...cosmetics.donuts, { id: uid(), ts: Date.now(), glaze, toppings, }] });
    setToppings(['gezichtje']);
  };

  return (
    <div className="page">
      <TopBar title="Donutbakkerij" onBack={onBack} />
      {toDecorate > 0 ? (
        <div className="bakery">
          <div className="bakery-stage">
            <Donut size={260} glaze={glaze} toppings={toppings} seed={seed} />
            <p className="bakery-count">Nog {toDecorate} {toDecorate === 1 ? 'donut' : 'donuts'} om te versieren</p>
          </div>
          <div className="bakery-tools">
            <h2>Glazuur</h2>
            <div className="swatches">
              {glazes.map((g) => (
                <button key={g} type="button" className={`swatch ${g === glaze ? 'is-on' : ''}`} style={{ background: g }} onClick={() => { sfx.tap(); setGlaze(g); }} aria-label={`glazuur ${g}`} />
              ))}
            </div>
            <h2>Toppings</h2>
            <div className="topping-grid">
              {TOPPINGS.filter((t) => !t.month || toppingAvailable(t, earned, month)).map((t) => {
                const ok = toppingAvailable(t, earned, month);
                return (
                  <button key={t.id} type="button" className={`topping ${toppings.includes(t.id) ? 'is-on' : ''}`} disabled={!ok} onClick={() => toggle(t.id)}>
                    {t.name}
                    {!ok && <small>bij {t.needDonuts} donuts</small>}
                    {t.month && <small>seizoen</small>}
                  </button>
                );
              })}
            </div>
            <button type="button" className="btn btn-primary btn-big" onClick={bake}>In de vitrine!</button>
          </div>
        </div>
      ) : (
        <ZoemSays mood="blij">
          {earned === 0 ? 'Maak een sessie af en verdien je eerste donut. Die mag je hier versieren!' : 'Alle donuts zijn versierd. Na je volgende sessie bak je er weer een!'}
        </ZoemSays>
      )}
      {cosmetics.donuts.length > 0 && (
        <section className="vitrine">
          <h2>Jouw vitrine</h2>
          <div className="vitrine-shelf">
            {cosmetics.donuts.slice().reverse().map((d, i) => (
              <Donut key={d.id} size={96} glaze={d.glaze} toppings={d.toppings} seed={i + d.ts % 997} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Bijenverzameling: vaste mijlpalen, geen kansspel. */
export function Collection({ onBack }: { onBack(): void }) {
  const events = useApp((s) => s.events);
  const cosmetics = useApp((s) => s.cosmetics);
  const updateCosmetics = useApp((s) => s.updateCosmetics);
  const progress = useProgress();
  const earned = useMemo(() => new Set(earnedBees(rewardStats(events, progress)).map((b) => b.id)), [events, progress]);
  const [seenAtOpen] = useState(() => new Set(cosmetics.seenBees));
  useEffect(() => {
    const all = [...earned];
    if (all.some((b) => !cosmetics.seenBees.includes(b))) updateCosmetics({ seenBees: all });
  }, [earned]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <TopBar title="Bijenverzameling" onBack={onBack} />
      <p className="page-intro">{earned.size} van de {BEES.length} bijtjes wonen al in je korf.</p>
      <div className="bee-grid">
        {BEES.map((b) => {
          const has = earned.has(b.id);
          return (
            <div key={b.id} className={`bee-card ${has ? '' : 'is-locked'} ${b.rare ? 'is-rare' : ''}`}>
              {has && !seenAtOpen.has(b.id) && <span className="badge-new">Nieuw!</span>}
              <div className="bee-card-art">{has ? <Bee size={110} look={b.look} /> : <Bee size={110} look={{ body: '#DDD6EA', stripe: '#C2B8D6', wing: '#F1EEF6' }} flap={false} mood="slapend" />}</div>
              <strong>{has ? b.name : '???'}</strong>
              <small>{b.how}</small>
              {b.rare && <span className="rare-tag">zeldzaam</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Stickerboek: één sticker per beheerste bouwsteen, per domein. */
export function Stickers({ onBack }: { onBack(): void }) {
  const progress = useProgress();
  return (
    <div className="page">
      <TopBar title="Stickerboek" onBack={onBack} />
      {DOMAINS.map((d) => {
        const blocks = BLOCKS.filter((b) => b.domain === d.id);
        return (
          <section key={d.id} className="sticker-page">
            <h2>{d.name}</h2>
            <div className="sticker-row">
              {blocks.map((b) => {
                const p = progress.blocks[b.id];
                const has = p?.everMastered;
                return (
                  <div key={b.id} className="sticker">
                    <HexSticker size={84} color={b.sticker.color} label={b.name} earned={!!has} />
                    <small>{b.short}</small>
                    {!has && p && p.phase !== 'locked' && b.generator && (
                      <span className="mini-progress"><span style={{ width: `${Math.round(p.readiness * 100)}%` }} /></span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
