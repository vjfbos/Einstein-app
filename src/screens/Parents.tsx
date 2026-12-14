import { useMemo, useRef, useState } from 'react';
import { BLOCKS, DOMAINS } from '../curriculum/blocks';
import { dayKey } from '../engine/events';
import type { AttemptEvent } from '../engine/events';
import { computeStreak, practiceDays, timePerDay, type Phase } from '../engine/progress';
import { detectPatterns, hardestFacts } from '../engine/patterns';
import { THEMES } from '../themes';
import { hashPin, useApp, type Backup } from '../store/app';
import { useProgress } from '../hooks';
import { Keypad } from '../components/Keypad';

const PHASE_TEXT: Record<Phase, string> = {
  locked: 'op slot',
  begrijpen: 'nog niet begonnen',
  begeleid: 'begeleid oefenen',
  zelfstandig: 'zelfstandig oefenen',
  beheerst: 'beheerst',
};

export function Parents({ onBack }: { onBack(): void }) {
  const pinHash = useApp((s) => s.pinHash);
  const [unlocked, setUnlocked] = useState(false);
  if (!unlocked) return <PinGate hasPin={!!pinHash} onOk={() => setUnlocked(true)} onBack={onBack} />;
  return <Dashboard onBack={onBack} />;
}

function PinGate({ hasPin, onOk, onBack }: { hasPin: boolean; onOk(): void; onBack(): void }) {
  const pinHash = useApp((s) => s.pinHash);
  const setPinHash = useApp((s) => s.setPinHash);
  const [pin, setPin] = useState('');
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState('');

  const submit = async () => {
    if (pin.length < 4) return setError('Kies 4 cijfers.');
    if (!hasPin) {
      if (!first) {
        setFirst(pin);
        setPin('');
        setError('');
        return;
      }
      if (first !== pin) {
        setFirst(null);
        setPin('');
        return setError('De twee pincodes waren niet gelijk. Probeer opnieuw.');
      }
      setPinHash(await hashPin(pin));
      return onOk();
    }
    if ((await hashPin(pin)) === pinHash) onOk();
    else {
      setPin('');
      setError('Die pincode klopt niet.');
    }
  };

  return (
    <div className="page parents">
      <header className="page-top">
        <button type="button" className="btn btn-quiet" onClick={onBack}>Terug</button>
        <h1>Voor ouders</h1>
        <span />
      </header>
      <div className="pin-card">
        <p>{!hasPin ? (first ? 'Typ de pincode nog een keer.' : 'Kies een pincode van 4 cijfers voor het ouderportaal.') : 'Typ je pincode.'}</p>
        <div className="pin-dots" aria-label={`${pin.length} van 4 cijfers`}>
          {[0, 1, 2, 3].map((i) => <span key={i} className={i < pin.length ? 'is-on' : ''} />)}
        </div>
        {error && <p className="pin-error">{error}</p>}
        <Keypad value={pin} onChange={(v) => { setError(''); setPin(v); }} onSubmit={submit} maxLength={4} />
      </div>
    </div>
  );
}

type Tab = 'overzicht' | 'bouwstenen' | 'patronen' | 'instellingen';

function Dashboard({ onBack }: { onBack(): void }) {
  const [tab, setTab] = useState<Tab>('overzicht');
  return (
    <div className="page parents">
      <header className="page-top">
        <button type="button" className="btn btn-quiet" onClick={onBack}>Terug</button>
        <h1>Ouderportaal</h1>
        <span />
      </header>
      <nav className="tabs" role="tablist">
        {(['overzicht', 'bouwstenen', 'patronen', 'instellingen'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? 'is-on' : ''}`} onClick={() => setTab(t)}>
            {t === 'patronen' ? 'Foutpatronen' : t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>
      {tab === 'overzicht' && <Overview />}
      {tab === 'bouwstenen' && <BlocksView />}
      {tab === 'patronen' && <PatternsView />}
      {tab === 'instellingen' && <SettingsView />}
    </div>
  );
}

const fmtMin = (ms: number) => `${Math.round(ms / 60000)} min`;
const pct = (a: number, b: number) => (b === 0 ? '–' : `${Math.round((a / b) * 100)}%`);

function Overview() {
  const events = useApp((s) => s.events);
  const attempts = useMemo(() => events.filter((e): e is AttemptEvent => e.type === 'attempt'), [events]);
  const perDay = useMemo(() => timePerDay(events), [events]);
  const today = dayKey(Date.now());
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const k = dayKey(d.getTime());
    return { k, label: `${d.getDate()}/${d.getMonth() + 1}`, wd: ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'][d.getDay()], ms: perDay.get(k) ?? 0 };
  });
  const week = days.slice(7).reduce((s, d) => s + d.ms, 0);
  const prevWeek = days.slice(0, 7).reduce((s, d) => s + d.ms, 0);
  const streak = computeStreak(practiceDays(events), today);
  const last7 = attempts.filter((a) => a.ts >= Date.now() - 7 * 86400000);
  const prev7 = attempts.filter((a) => a.ts < Date.now() - 7 * 86400000 && a.ts >= Date.now() - 14 * 86400000);
  const ok7 = last7.filter((a) => a.correct).length;
  const okPrev = prev7.filter((a) => a.correct).length;
  const trend = prev7.length >= 10 && last7.length >= 10 ? Math.round((ok7 / last7.length - okPrev / prev7.length) * 100) : null;

  return (
    <div className="pp-section">
      <div className="stat-row">
        <Stat label="Deze week" value={fmtMin(week)} sub={`vorige week ${fmtMin(prevWeek)}`} />
        <Stat label="Vandaag" value={fmtMin(perDay.get(today) ?? 0)} />
        <Stat label="Goed bij de eerste poging (7 dagen)" value={pct(ok7, last7.length)} sub={trend === null ? `${last7.length} sommen` : `${trend >= 0 ? '+' : ''}${trend} procentpunt t.o.v. vorige week`} />
        <Stat label="Oefendagen op rij" value={String(streak.current)} sub={`record ${streak.longest}`} />
      </div>
      <TimeChart days={days} />
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

/** Staafdiagram: actieve oefentijd per dag (laatste 14 dagen). Eén reeks, dus geen legenda. */
function TimeChart({ days }: { days: { k: string; label: string; wd: string; ms: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 220, padL = 36, padB = 34, padT = 16;
  const maxMin = Math.max(30, ...days.map((d) => Math.ceil(d.ms / 60000 / 10) * 10));
  const slot = (W - padL) / days.length;
  const barW = Math.min(24, slot * 0.6);
  const y = (min: number) => padT + (H - padT - padB) * (1 - min / maxMin);
  const ticks = [0, maxMin / 2, maxMin];
  const target = 25;
  return (
    <figure className="chart-card">
      <figcaption>
        <strong>Oefentijd per dag</strong> <span>actieve minuten, laatste 14 dagen</span>
      </figcaption>
      <div className="chart-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Oefentijd per dag">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="#ECE7F5" strokeWidth="1" />
              <text x={padL - 6} y={y(t) + 4} textAnchor="end" className="chart-tick">{t}</text>
            </g>
          ))}
          <line x1={padL} x2={W} y1={y(target)} y2={y(target)} stroke="#6B6380" strokeWidth="1.5" strokeDasharray="6 4" />
          <text x={padL + 4} y={y(target) - 5} className="chart-ref">doel les 25 min</text>
          {days.map((d, i) => {
            const min = d.ms / 60000;
            const x = padL + slot * i + (slot - barW) / 2;
            const top = y(min);
            const h = Math.max(0, y(0) - top);
            return (
              <g key={d.k} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} onClick={() => setHover(i)}>
                <rect x={padL + slot * i} y={padT} width={slot} height={H - padT - padB} fill="transparent" />
                {h > 0 && <path d={roundTop(x, top, barW, h)} fill="#C98A00" opacity={hover === null || hover === i ? 1 : 0.55} />}
                {min >= 1 && (hover === i || i === days.length - 1) && (
                  <text x={x + barW / 2} y={top - 6} textAnchor="middle" className="chart-val">{Math.round(min)}</text>
                )}
                <text x={x + barW / 2} y={H - padB + 16} textAnchor="middle" className="chart-tick">{d.wd}</text>
                <text x={x + barW / 2} y={H - padB + 29} textAnchor="middle" className="chart-tick chart-tick-sm">{d.label}</text>
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="chart-tip" style={{ left: `${((padL + slot * hover + slot / 2) / W) * 100}%` }}>
            <strong>{days[hover].wd} {days[hover].label}</strong>
            <span>{Math.round(days[hover].ms / 60000)} minuten actief</span>
          </div>
        )}
      </div>
      <details className="chart-table">
        <summary>Als tabel</summary>
        <table>
          <thead><tr><th>Dag</th><th>Minuten</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.k}><td>{d.wd} {d.label}</td><td>{Math.round(d.ms / 60000)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

function roundTop(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, h, w / 2);
  return `M${x} ${y + h} V${y + r} Q${x} ${y} ${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h} Z`;
}

function BlocksView() {
  const progress = useProgress();
  return (
    <div className="pp-section">
      <p className="pp-note">
        Een bouwsteen is beheerst bij minstens 85% goed over de laatste 20 opgaven, verspreid over 2 of meer dagen
        (bij tafels ook vlot: meestal binnen 5 seconden). Daarna komt hij terug als herhaling na 1, 3, 7, 14 en 30 dagen.
      </p>
      {DOMAINS.map((d) => {
        const blocks = BLOCKS.filter((b) => b.domain === d.id);
        const built = blocks.some((b) => b.generator);
        return (
          <section key={d.id} className="pp-domain">
            <h3>{d.name}{!built && <span className="soon"> · komt in een volgende versie</span>}</h3>
            {built && (
              <table className="pp-table pp-blocks">
                <colgroup><col className="c-name" /><col className="c-phase" /><col className="c-bar" /><col className="c-pct" /><col className="c-lvl" /><col className="c-due" /></colgroup>
                <thead><tr><th>Bouwsteen</th><th>Fase</th><th>Op weg naar beheersing</th><th>Goed</th><th>Niveau</th><th>Herhaling</th></tr></thead>
                <tbody>
                  {blocks.map((b) => {
                    const p = progress.blocks[b.id];
                    return (
                      <tr key={b.id}>
                        <td><strong>{b.id}</strong> {b.name}</td>
                        <td><span className={`phase phase-${p.phase}`}>{b.generator ? PHASE_TEXT[p.phase] : 'nog niet gebouwd'}</span></td>
                        <td>{b.generator && <span className="mini-progress wide" aria-label={`${Math.round(p.readiness * 100)}%`}><span style={{ width: `${Math.round(p.readiness * 100)}%` }} /></span>}</td>
                        <td>{pct(p.correct, p.attempts)} <small>({p.attempts})</small></td>
                        <td>{b.generator ? p.level : '–'}</td>
                        <td>{p.nextDue && p.phase === 'beheerst' ? new Date(p.nextDue).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) : '–'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>
        );
      })}
    </div>
  );
}

function PatternsView() {
  const events = useApp((s) => s.events);
  const attempts = useMemo(() => events.filter((e): e is AttemptEvent => e.type === 'attempt'), [events]);
  const patterns = detectPatterns(attempts, Date.now());
  const hard = hardestFacts(attempts);
  return (
    <div className="pp-section">
      <h3>Wat valt op (laatste 14 dagen)</h3>
      {patterns.length === 0 ? (
        <p className="pp-note">Nog geen duidelijke foutpatronen. Een patroon verschijnt pas als het minstens 3 keer voorkomt, verspreid over 2 sessies.</p>
      ) : (
        <ul className="pattern-list">
          {patterns.map((p) => (
            <li key={p.id}>
              <strong>{p.text}</strong>
              <span>{p.evidence}</span>
              <em>De app geeft hier een mini-les over en laat deze sommen vaker terugkomen.</em>
            </li>
          ))}
        </ul>
      )}
      <h3>Lastigste keer- en deelfeiten</h3>
      {hard.length === 0 ? (
        <p className="pp-note">Nog te weinig gegevens.</p>
      ) : (
        <table className="pp-table">
          <thead><tr><th>Feit</th><th>Fout</th><th>Keer geoefend</th></tr></thead>
          <tbody>{hard.map((h) => <tr key={h.fact}><td>{h.fact.replace('x', ' × ')}</td><td>{h.wrong}</td><td>{h.n}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

function SettingsView() {
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const exportBackup = useApp((s) => s.exportBackup);
  const importBackup = useApp((s) => s.importBackup);
  const resetAll = useApp((s) => s.resetAll);
  const setPinHash = useApp((s) => s.setPinHash);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportBackup(), null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `rekenbij-backup-${dayKey(Date.now())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setMsg('Back-up gedownload.');
  };

  const doImport = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as Backup;
      await importBackup(data);
      setMsg(`Back-up ingelezen en samengevoegd (${data.events.length} gebeurtenissen).`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Inlezen mislukt.');
    }
  };

  return (
    <div className="pp-section settings">
      <label className="field">
        <span>Naam</span>
        <input value={settings.childName} onChange={(e) => update({ childName: e.target.value })} maxLength={20} />
      </label>

      <div className="field">
        <span>Sessieduur</span>
        <div className="seg">
          {[15, 20, 30, 40].map((m) => (
            <button key={m} type="button" className={settings.sessionMinutes === m ? 'is-on' : ''} onClick={() => update({ sessionMinutes: m })}>{m} min</button>
          ))}
        </div>
        <small>Inclusief ongeveer 5 minuten beloningsspel (3 minuten bij korte sessies).</small>
      </div>

      <div className="field">
        <span>Moeilijkheid bijsturen</span>
        <div className="seg">
          {[-2, -1, 0, 1, 2].map((o) => (
            <button key={o} type="button" className={settings.levelOffset === o ? 'is-on' : ''} onClick={() => update({ levelOffset: o })}>
              {o === 0 ? 'automatisch' : o > 0 ? `+${o}` : o}
            </button>
          ))}
        </div>
        <small>De app past het niveau per bouwsteen zelf aan. Hiermee schuif je dat niveau omhoog of omlaag.</small>
      </div>

      <div className="field">
        <span>Focus voor de komende periode</span>
        <div className="checks">
          {DOMAINS.map((d) => {
            const built = BLOCKS.some((b) => b.domain === d.id && b.generator);
            const on = settings.focus.includes(d.id);
            return (
              <label key={d.id} className={`check ${built ? '' : 'is-disabled'}`}>
                <input type="checkbox" checked={on} disabled={!built} onChange={() => update({ focus: on ? settings.focus.filter((x) => x !== d.id) : [...settings.focus, d.id] })} />
                {d.name}
              </label>
            );
          })}
        </div>
        <small>Nieuwe bouwstenen komen dan uit deze onderwerpen. Ontbreekt er voorkennis, dan plant de app die eerst in. Niets aangevinkt? Dan wisselt de app de onderwerpen af.</small>
      </div>

      <div className="field">
        <span>Thema</span>
        <div className="seg">
          <button type="button" className={!settings.pinnedTheme ? 'is-on' : ''} onClick={() => update({ pinnedTheme: null })}>per maand</button>
          {THEMES.map((t) => (
            <button key={t.id} type="button" className={settings.pinnedTheme === t.id ? 'is-on' : ''} onClick={() => update({ pinnedTheme: t.id })}>{t.name}</button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Geluid</span>
        <div className="seg">
          <button type="button" className={settings.sound ? 'is-on' : ''} onClick={() => update({ sound: true })}>aan</button>
          <button type="button" className={!settings.sound ? 'is-on' : ''} onClick={() => update({ sound: false })}>uit</button>
        </div>
      </div>

      <div className="field">
        <span>Oefenlijstje op het beginscherm</span>
        <small>Laat Jolie zien welke sommen nog extra langskomen (en welke ze van de lijst af heeft). Het oefenen zelf past zich altijd aan, ook als dit uit staat.</small>
        <div className="seg">
          <button type="button" className={settings.showPracticeList ? 'is-on' : ''} onClick={() => update({ showPracticeList: true })}>tonen</button>
          <button type="button" className={!settings.showPracticeList ? 'is-on' : ''} onClick={() => update({ showPracticeList: false })}>verbergen</button>
        </div>
      </div>

      <div className="field">
        <span>Voortgang</span>
        <div className="btn-row">
          <button type="button" className="btn" onClick={doExport}>Exporteren (back-up)</button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>Importeren</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
          {!confirmReset ? (
            <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>Alles resetten…</button>
          ) : (
            <>
              <button type="button" className="btn btn-danger" onClick={async () => { await resetAll(); setConfirmReset(false); setMsg('Alle voortgang is gewist.'); }}>Ja, wis alle voortgang</button>
              <button type="button" className="btn" onClick={() => setConfirmReset(false)}>Annuleren</button>
            </>
          )}
          <button type="button" className="btn" onClick={() => { setPinHash(''); setMsg('Pincode gewist. Bij de volgende keer kies je een nieuwe.'); }}>Pincode wijzigen</button>
        </div>
        {msg && <p className="pp-msg" role="status">{msg}</p>}
        <small>Alles wordt op dit apparaat bewaard. Maak af en toe een back-up. Synchroniseren met je telefoon komt in een volgende versie.</small>
      </div>
    </div>
  );
}
