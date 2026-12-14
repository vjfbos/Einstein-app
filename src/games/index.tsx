import type { AppEvent, GameEvent } from '../engine/events';
import { dayKey } from '../engine/events';
import { createRng } from '../lib/rng';
import type { GameDef } from './types';
import { Fladderbij, Honingvangst, Raatbreker } from './action1';
import { Bellenblazer, Bijensprint, Raattoren, Wespenwals, Zwermslang } from './action2';
import { Bloemenmelodie, Geheugenraat, Schuifpuzzel, TikDeBij } from './puzzles1';
import { Donutpop, Honingvloed, VierOpEenRaat } from './puzzles2';

/** Alle beloningsspelletjes. Geen rekenen: gewoon spelen. */
export const GAMES: GameDef[] = [
  { id: 'honingvangst', name: 'Honingvangst', tagline: 'Vang de vallende honing.', howTo: 'Schuif de pot heen en weer. Gouden druppels zijn 5 punten, wespen kosten een leven.', kind: 'actie', unit: 'druppels', colors: ['#BFE0F5', '#F2B233'], Component: Honingvangst },
  { id: 'fladderbij', name: 'Fladderbij', tagline: 'Fladder tussen de bloemen door.', howTo: 'Tik om omhoog te fladderen. Raak de stelen niet.', kind: 'actie', unit: 'poortjes', colors: ['#FFD9A8', '#E86A8E'], Component: Fladderbij },
  { id: 'raatbreker', name: 'Raatbreker', tagline: 'Kaats de bal en breek de raat.', howTo: 'Schuif de staaf onder de bal. Waar de bal raakt, bepaalt de richting.', kind: 'actie', unit: 'punten', colors: ['#232B4A', '#7B6CF0'], Component: Raatbreker },
  { id: 'bijensprint', name: 'Bijensprint', tagline: 'Ren, spring en pak de druppels.', howTo: 'Tik om te springen, tik nog eens in de lucht voor een dubbele sprong.', kind: 'actie', unit: 'meter', colors: ['#A9D8F0', '#2FA37A'], Component: Bijensprint },
  { id: 'raattoren', name: 'Raattoren', tagline: 'Bouw de hoogste toren.', howTo: 'Tik om de raat te laten vallen. Wat uitsteekt, valt eraf.', kind: 'actie', unit: 'raten', colors: ['#9CC9EB', '#E9894A'], Component: Raattoren },
  { id: 'zwermslang', name: 'Zwermslang', tagline: 'Laat je zwerm groeien.', howTo: 'Veeg of gebruik de pijltjes. Raak de rand en je eigen zwerm niet.', kind: 'actie', unit: 'bijen', colors: ['#DCEFD3', '#F2B233'], Component: Zwermslang },
  { id: 'bellenblazer', name: 'Bellenblazer', tagline: 'Prik zoveel mogelijk bellen.', howTo: 'Prik bellen met een bij of ster. Bellen met een wesp laat je zweven.', kind: 'actie', unit: 'punten', colors: ['#C8E6F7', '#B9A6F0'], Component: Bellenblazer },
  { id: 'wespenwals', name: 'Wespenwals', tagline: 'Dans om de wespen heen.', howTo: 'Sleep de bij naar de bloemen en blijf uit de buurt van de wespen.', kind: 'actie', unit: 'bloemen', colors: ['#FCE7C8', '#1F2433'], Component: Wespenwals },
  { id: 'geheugenraat', name: 'Geheugenraat', tagline: 'Zoek alle paren.', howTo: 'Draai steeds twee kaartjes om. Onthoud waar alles ligt.', kind: 'denken', unit: 'beurten', lowerIsBetter: true, colors: ['#FCEFCF', '#4F5BD5'], Component: Geheugenraat },
  { id: 'tikdebij', name: 'Tik de bij', tagline: 'Snel, snel, snel!', howTo: 'Tik de bijen die uit de raat kijken. De koningin is 5 punten. Laat de wespen met rust.', kind: 'actie', unit: 'punten', colors: ['#F2B233', '#1F2433'], Component: TikDeBij },
  { id: 'schuifpuzzel', name: 'Schuifpuzzel', tagline: 'Maak het plaatje weer heel.', howTo: 'Tik een tegel naast het lege vakje om hem te schuiven.', kind: 'puzzel', unit: 'zetten', lowerIsBetter: true, colors: ['#BFE0F5', '#9CCB8A'], Component: Schuifpuzzel },
  { id: 'bloemenmelodie', name: 'Bloemenmelodie', tagline: 'Onthoud het liedje van de bloemen.', howTo: 'Kijk en luister. Tik de bloemen daarna in dezelfde volgorde.', kind: 'denken', unit: 'noten', colors: ['#E86A8E', '#6FA8DC'], Component: Bloemenmelodie },
  { id: 'vieropeenraat', name: 'Vier op een raat', tagline: 'Vier op een rij tegen Zoem.', howTo: 'Laat om de beurt een munt vallen. Wie eerst vier op een rij heeft, wint.', kind: 'denken', unit: 'gewonnen', colors: ['#F2B233', '#7B6CF0'], Component: VierOpEenRaat },
  { id: 'honingvloed', name: 'Honingvloed', tagline: 'Kleur het hele veld.', howTo: 'Kies steeds een kleur. Het vlak linksboven groeit mee. Lukt het binnen 24 zetten?', kind: 'puzzel', unit: 'zetten', lowerIsBetter: true, colors: ['#2FA37A', '#E9894A'], Component: Honingvloed },
  { id: 'donutpop', name: 'Donutpop', tagline: 'Laat de donuts verdwijnen.', howTo: 'Tik een groepje van twee of meer dezelfde donuts. Hoe groter de groep, hoe meer punten.', kind: 'puzzel', unit: 'punten', colors: ['#FCE3EA', '#E86A8E'], Component: Donutpop },
];

export const GAME_BY_ID: Record<string, GameDef> = Object.fromEntries(GAMES.map((g) => [g.id, g]));

/** Na hoeveel gespeelde spelletjes ze ook uit haar doos mag kiezen. */
export const CHOOSE_AFTER = 10;

export function gameEvents(events: AppEvent[]): GameEvent[] {
  return events.filter((e): e is GameEvent => e.type === 'game');
}

/** Aantal gespeelde spelletjes (één per sessie, herkansingen tellen niet apart). */
export function gamesPlayed(events: AppEvent[]): number {
  return gameEvents(events).length;
}

/**
 * Het spel van vandaag: eerst alle spelletjes die ze nog nooit speelde (in een vaste,
 * gehusselde volgorde), daarna het spel dat het langst geleden is. Nooit hetzelfde als
 * gisteren. Kijkt alleen naar dagen vóór vandaag, zodat het de hele dag hetzelfde blijft.
 */
export function gameOfTheDay(events: AppEvent[], now = Date.now()): GameDef {
  const today = dayKey(now);
  const order = createRng(20261214).shuffle(GAMES.map((g) => g.id));
  const lastPlayed = new Map<string, number>();
  let lastDayGame: string | null = null;
  let lastDayTs = -1;
  for (const e of gameEvents(events)) {
    if (dayKey(e.ts) >= today) continue;
    lastPlayed.set(e.gameId, Math.max(lastPlayed.get(e.gameId) ?? 0, e.ts));
    if (e.ts > lastDayTs) {
      lastDayTs = e.ts;
      lastDayGame = e.gameId;
    }
  }
  const fresh = order.find((id) => !lastPlayed.has(id));
  if (fresh) return GAME_BY_ID[fresh];
  const sorted = order.filter((id) => id !== lastDayGame).sort((a, b) => (lastPlayed.get(a) ?? 0) - (lastPlayed.get(b) ?? 0));
  return GAME_BY_ID[sorted[0] ?? order[0]];
}

/** Beste score ooit per spel. */
export function bestScores(events: AppEvent[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of gameEvents(events)) {
    if (e.best === null) continue;
    const def = GAME_BY_ID[e.gameId];
    if (!def) continue;
    const cur = out[e.gameId];
    if (cur === undefined || (def.lowerIsBetter ? e.best < cur : e.best > cur)) out[e.gameId] = e.best;
  }
  return out;
}

/** Het icoon van een spel: een rond vierkantje met een eigen tekeningetje. */
export function GameIcon({ id, size = 88 }: { id: string; size?: number }) {
  const g = GAME_BY_ID[id];
  if (!g) return null;
  const [a, b] = g.colors;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="game-icon" aria-hidden>
      <defs>
        <linearGradient id={`gi-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={mix(a, b)} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill={`url(#gi-${id})`} />
      <Glyph id={id} b={b} />
    </svg>
  );
}

function mix(a: string, b: string) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v * 0.7 + y[i] * 0.3)).join(',')})`;
}

const INK = '#1F2433';
const HONEY = '#F2B233';

function MiniBee({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx="-3" cy="-11" rx="6" ry="9" fill="#fff" opacity="0.9" />
      <ellipse cx="6" cy="-11" rx="5" ry="8" fill="#fff" opacity="0.9" />
      <ellipse cx="0" cy="0" rx="15" ry="11" fill={HONEY} />
      <rect x="-8" y="-11" width="4" height="22" fill={INK} />
      <rect x="-1" y="-11" width="4" height="22" fill={INK} />
      <circle cx="15" cy="-2" r="8" fill={INK} />
      <circle cx="17" cy="-4" r="1.2" fill="#fff" />
    </g>
  );
}

function Hex({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${x + Math.cos(a) * r},${y + Math.sin(a) * r}`;
  }).join(' ');
  return <polygon points={pts} fill={fill} />;
}

function Drop({ x, y, s = 1, fill = HONEY }: { x: number; y: number; s?: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -12 C6 -4 9 0 9 4 A9 9 0 0 1 -9 4 C-9 0 -6 -4 0 -12 Z" fill={fill} />;
}

function Glyph({ id, b }: { id: string; b: string }) {
  switch (id) {
    case 'honingvangst':
      return (
        <g>
          <Drop x={34} y={30} />
          <Drop x={62} y={22} s={0.8} />
          <path d="M28 58 Q24 76 34 84 H66 Q76 76 72 58 Z" fill="#FBF3E2" />
          <rect x="26" y="52" width="48" height="8" rx="3" fill={INK} />
          <rect x="32" y="70" width="36" height="14" rx="4" fill={HONEY} />
        </g>
      );
    case 'fladderbij':
      return (
        <g>
          <rect x="66" y="0" width="8" height="34" rx="4" fill="#5E9E5A" />
          <rect x="66" y="66" width="8" height="34" rx="4" fill="#5E9E5A" />
          <circle cx="70" cy="34" r="9" fill={b} />
          <circle cx="70" cy="66" r="9" fill={b} />
          <MiniBee x={36} y={52} s={1.2} />
        </g>
      );
    case 'raatbreker':
      return (
        <g>
          {[0, 1, 2, 3].map((i) => <Hex key={i} x={20 + i * 20} y={26} r={10} fill={['#E86A8E', '#E9894A', HONEY, '#2FA37A'][i]} />)}
          {[0, 1, 2].map((i) => <Hex key={i} x={30 + i * 20} y={43} r={10} fill={['#6FA8DC', b, '#E86A8E'][i]} />)}
          <circle cx="56" cy="66" r="6" fill="#FFE08A" />
          <rect x="30" y="80" width="40" height="8" rx="4" fill={HONEY} />
        </g>
      );
    case 'bijensprint':
      return (
        <g>
          <rect x="0" y="76" width="100" height="24" fill="#9CCB8A" />
          <rect x="68" y="58" width="5" height="18" fill="#5E9E5A" />
          <circle cx="70" cy="54" r="9" fill="#9A7BD9" />
          <MiniBee x={34} y={46} s={1.2} />
          <path d="M14 66 Q24 60 30 66" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'raattoren':
      return (
        <g>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={28 + (i % 2) * 6 - (i === 3 ? 4 : 0)} y={78 - i * 15} width={44 - i * 4} height="13" rx="4" fill={[HONEY, '#F5C55A', b, '#E86A8E'][i]} />)}
          <rect x="18" y="16" width="34" height="13" rx="4" fill={HONEY} opacity="0.9" />
        </g>
      );
    case 'zwermslang':
      return (
        <g>
          <circle cx="78" cy="26" r="8" fill="#E86A8E" />
          <MiniBee x={22} y={70} s={0.75} />
          <MiniBee x={44} y={62} s={0.8} />
          <MiniBee x={62} y={46} s={0.95} />
        </g>
      );
    case 'bellenblazer':
      return (
        <g>
          <circle cx="40" cy="58" r="24" fill="rgba(255,255,255,0.35)" stroke="#fff" strokeWidth="2.5" />
          <MiniBee x={37} y={60} s={0.9} />
          <circle cx="72" cy="30" r="14" fill="rgba(255,255,255,0.35)" stroke="#fff" strokeWidth="2.5" />
          <circle cx="76" cy="70" r="8" fill="rgba(255,255,255,0.35)" stroke="#fff" strokeWidth="2" />
        </g>
      );
    case 'wespenwals':
      return (
        <g>
          <MiniBee x={36} y={60} s={1.1} />
          <g transform="translate(70 30) scale(0.9)">
            <ellipse cx="0" cy="0" rx="14" ry="8" fill="#F7D23E" />
            <rect x="-6" y="-8" width="3" height="16" fill="#111" />
            <rect x="1" y="-8" width="3" height="16" fill="#111" />
            <circle cx="14" cy="-1" r="6" fill="#111" />
          </g>
          <path d="M18 30 Q30 20 44 28" stroke="#fff" strokeWidth="3" fill="none" strokeDasharray="4 5" strokeLinecap="round" />
        </g>
      );
    case 'geheugenraat':
      return (
        <g>
          <rect x="16" y="22" width="30" height="40" rx="7" fill={b} />
          <rect x="54" y="38" width="30" height="40" rx="7" fill="#fff" />
          <path d="M69 48 L72 56 L80 57 L74 62 L76 70 L69 66 L62 70 L64 62 L58 57 L66 56 Z" fill={HONEY} />
        </g>
      );
    case 'tikdebij':
      return (
        <g>
          <ellipse cx="50" cy="78" rx="30" ry="8" fill={INK} opacity="0.85" />
          <MiniBee x={46} y={56} s={1.4} />
          <path d="M76 22 L82 14 M80 30 L90 28 M70 18 L70 8" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'schuifpuzzel':
      return (
        <g>
          {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (r === 2 && c === 2 ? null : <rect key={`${r}${c}`} x={18 + c * 22} y={18 + r * 22} width="20" height="20" rx="4" fill={(r + c) % 2 ? '#fff' : b} opacity={(r + c) % 2 ? 0.85 : 1} />)))}
        </g>
      );
    case 'bloemenmelodie':
      return (
        <g>
          {[[34, 36, '#E86A8E'], [66, 36, HONEY], [34, 66, '#fff'], [66, 66, '#2FA37A']].map(([x, y, c], i) => (
            <g key={i}>
              {Array.from({ length: 6 }, (_, k) => {
                const a = (Math.PI / 3) * k;
                return <circle key={k} cx={(x as number) + Math.cos(a) * 7} cy={(y as number) + Math.sin(a) * 7} r="6" fill={c as string} />;
              })}
              <circle cx={x as number} cy={y as number} r="4.5" fill="#FCEFCF" />
            </g>
          ))}
        </g>
      );
    case 'vieropeenraat':
      return (
        <g>
          <rect x="14" y="20" width="72" height="62" rx="10" fill={INK} opacity="0.9" />
          {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
            <circle key={`${r}${c}`} cx={26 + c * 16} cy={32 + r * 14} r="5.5" fill={r === 3 - c ? HONEY : r === 3 && c === 0 ? HONEY : (r + c) % 3 === 0 ? b : 'rgba(255,255,255,0.18)'} />
          )))}
        </g>
      );
    case 'honingvloed':
      return (
        <g>
          {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => (
            <rect key={`${r}${c}`} x={18 + c * 16} y={18 + r * 16} width="16" height="16" fill={r + c < 3 ? HONEY : ['#E86A8E', '#6FA8DC', '#2FA37A', '#B9A6F0', b][(r * 3 + c) % 5]} />
          )))}
        </g>
      );
    case 'donutpop':
      return (
        <g>
          {[[32, 64, '#E86A8E'], [62, 64, '#E86A8E'], [47, 38, '#6FA8DC']].map(([x, y, c], i) => (
            <g key={i}>
              <circle cx={x as number} cy={y as number} r="14" fill="#C98A56" />
              <circle cx={x as number} cy={y as number} r="11" fill={c as string} />
              <circle cx={x as number} cy={y as number} r="4.5" fill="#FCE3EA" />
            </g>
          ))}
        </g>
      );
  }
  return null;
}
