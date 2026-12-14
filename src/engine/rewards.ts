import type { AppEvent } from './events';
import { dayKey } from './events';
import { computeStreak, practiceDays, type Progress } from './progress';

export interface BeeLook {
  body: string;
  stripe: string;
  wing: string;
  extra?: 'kroon' | 'ster' | 'bloem' | 'sjaal' | 'bril' | 'strik' | 'hart' | 'blad' | 'sneeuw';
}

export interface BeeDef {
  id: string;
  name: string;
  how: string; // hoe verdien je hem (vaste mijlpaal, geen kans)
  rare?: boolean;
  look: BeeLook;
  earned: (s: RewardStats) => boolean;
}

export interface RewardStats {
  items: number;
  correct: number;
  sessions: number;
  longestStreak: number;
  mastered: Set<string>;
  queenWins: number;
  erbijGood: number;
  smileyGood: number;
  /** Aantal verschillende beloningsspelletjes gespeeld. */
  gamesTried: number;
  persisted: number;
  months: Set<number>;
}

export function rewardStats(events: AppEvent[], progress: Progress, today: string = dayKey(Date.now())): RewardStats {
  let items = 0, correct = 0, sessions = 0, queenWins = 0, erbijGood = 0, smileyGood = 0, persisted = 0;
  const games = new Set<string>();
  const months = new Set<number>();
  for (const e of events) {
    if (e.type === 'attempt') {
      items++;
      if (e.correct) correct++;
      if (e.tags.includes('koningin') && e.correct) queenWins++;
      if (e.mode === 'erbij' && e.correct) erbijGood++;
      if (e.mode === 'smileys' && e.correct) smileyGood++;
      if (!e.correct && e.tries > 1) persisted++;
    } else if (e.type === 'game') {
      games.add(e.gameId);
    } else if (e.type === 'session' && e.completed) {
      sessions++;
      months.add(new Date(e.ts).getMonth() + 1);
    }
  }
  const streak = computeStreak(practiceDays(events), today);
  const mastered = new Set(Object.values(progress.blocks).filter((b) => b.everMastered).map((b) => b.id));
  return { items, correct, sessions, longestStreak: streak.longest, mastered, queenWins, erbijGood, smileyGood, gamesTried: games.size, persisted, months };
}

const L = (body: string, stripe: string, wing: string, extra?: BeeLook['extra']): BeeLook => ({ body, stripe, wing, extra });

export const BEES: BeeDef[] = [
  { id: 'zoem', name: 'Zoem', how: 'Je eerste vriendje', look: L('#F5B731', '#2D2346', '#DFF3FF'), earned: () => true },
  { id: 'honing', name: 'Honing', how: 'Maak je eerste sessie af', look: L('#FFC94D', '#7B4A2B', '#E8F7FF', 'strik'), earned: (s) => s.sessions >= 1 },
  { id: 'dubbel', name: 'Dubbel', how: 'Maak 2 sessies af', look: L('#FFB347', '#2D2346', '#E8F7FF', 'bril'), earned: (s) => s.sessions >= 2 },
  { id: 'trouw', name: 'Trouwe Tom', how: 'Maak 10 sessies af', look: L('#E9A93A', '#3B2A5C', '#E6F0FF', 'hart'), earned: (s) => s.sessions >= 10 },
  { id: 'ster', name: 'Sterretje', how: 'Maak 100 sommen', look: L('#FFD95A', '#2D2346', '#FFF6C9', 'ster'), earned: (s) => s.items >= 100 },
  { id: 'berg', name: 'Bergbij', how: 'Maak 500 sommen', look: L('#C9A0FF', '#3B2A5C', '#F1E8FF', 'ster'), earned: (s) => s.items >= 500, rare: true },
  { id: 'doorzetter', name: 'Doorzetter', how: 'Zet 15 keer door na een hint', look: L('#FF9F5A', '#2D2346', '#FFE9D9', 'blad'), earned: (s) => s.persisted >= 15 },
  { id: 'erbij', name: 'Erbij-bij', how: 'Vind 10 keer de bij die erbij hoort', look: L('#7FDDB5', '#2D2346', '#E2FFF3', 'bloem'), earned: (s) => s.erbijGood >= 10 },
  { id: 'koningin', name: 'Koningin Honingraat', how: 'Speel 10 verschillende spelletjes', look: L('#F5B731', '#7A5CFA', '#F4EDFF', 'kroon'), earned: (s) => s.queenWins >= 1 || s.gamesTried >= 10, rare: true },
  { id: 'lachbek', name: 'Lachebek', how: 'Laat 25 smileys lachen', look: L('#FFD95A', '#1F2433', '#FFFFFF', 'hart'), earned: (s) => s.smileyGood >= 25 },
  { id: 'drie', name: 'Drietje', how: 'Oefen 3 dagen achter elkaar', look: L('#8FD3FF', '#2D2346', '#EAF8FF'), earned: (s) => s.longestStreak >= 3 },
  { id: 'week', name: 'Weekbij', how: 'Oefen 7 dagen achter elkaar (1 rustdag mag)', look: L('#5CCB9F', '#2D2346', '#E2FFF3', 'ster'), earned: (s) => s.longestStreak >= 7, rare: true },
  { id: 'madelief', name: 'Madelief', how: 'Beheers de tafels van 1, 2, 5 en 10', look: L('#FFFFFF', '#F5B731', '#FFF7D6', 'bloem'), earned: (s) => s.mastered.has('T1') },
  { id: 'drop', name: 'Druppel', how: 'Beheers de tafels van 3 en 4', look: L('#FFB347', '#7B4A2B', '#FFF0D6', 'strik'), earned: (s) => s.mastered.has('T2') },
  { id: 'tulp', name: 'Tulpje', how: 'Beheers de tafels van 6 t/m 9', look: L('#FF8FB3', '#2D2346', '#FFE6EF', 'bloem'), earned: (s) => s.mastered.has('T3') },
  { id: 'tafelkroon', name: 'Tafelkampioen', how: 'Beheers alle tafels door elkaar', look: L('#F5B731', '#E8466B', '#FFF6C9', 'kroon'), earned: (s) => s.mastered.has('T4'), rare: true },
  { id: 'deler', name: 'Deeltje', how: 'Beheers de deeltafels', look: L('#9EE0C4', '#2D2346', '#E2FFF3', 'blad'), earned: (s) => s.mastered.has('T5') },
  { id: 'reus', name: 'Reuzenbij', how: 'Beheers getallen tot een miljoen', look: L('#8FD3FF', '#1F2433', '#EAF8FF', 'bril'), earned: (s) => s.mastered.has('G1') },
  { id: 'donutje', name: 'Donutje', how: 'Beheers drie onderdelen van breuken', look: L('#FF8FB3', '#6B3F25', '#FFE6EF', 'hart'), earned: (s) => [...s.mastered].filter((m) => m.startsWith('B')).length >= 3 },
  { id: 'komma', name: 'Kommaatje', how: 'Beheers kommagetallen optellen en aftrekken', look: L('#FFD95A', '#5B4B8A', '#FFF6C9', 'strik'), earned: (s) => s.mastered.has('K3') },
  { id: 'procent', name: 'Procentje', how: 'Beheers procenten van een hoeveelheid', look: L('#C9A0FF', '#2D2346', '#F1E8FF', 'ster'), earned: (s) => s.mastered.has('P3') },
  { id: 'meetlint', name: 'Meetlint', how: 'Beheers lengte, gewicht én inhoud', look: L('#5CCB9F', '#2D2346', '#E2FFF3', 'bril'), earned: (s) => ['M1', 'M2', 'M3'].every((m) => s.mastered.has(m)) },
  { id: 'klokje', name: 'Klokje', how: 'Beheers klokkijken en tijdsduur', look: L('#FFB347', '#1F2433', '#FFF0D6', 'ster'), earned: (s) => s.mastered.has('TG1') && s.mastered.has('TG2') },
  { id: 'schatkist', name: 'Schatkist', how: 'Beheers rekenen met geld', look: L('#F2B233', '#6B3F25', '#FFF6C9', 'kroon'), earned: (s) => s.mastered.has('TG4') },
  { id: 'kaartlezer', name: 'Kaartlezer', how: 'Beheers schaal en kaart', look: L('#6FA8DC', '#2D2346', '#EAF8FF', 'blad'), earned: (s) => s.mastered.has('R3') },
  { id: 'rekenmeester', name: 'Rekenmeester', how: 'Beheers de meerstappige verhaalsommen', look: L('#F5B731', '#2D2346', '#FFFFFF', 'kroon'), earned: (s) => s.mastered.has('VS1'), rare: true },
  { id: 'veelzijdig', name: 'Veelzijdig', how: 'Beheers iets uit 6 verschillende domeinen', look: L('#E86A8E', '#2D2346', '#FFE6EF', 'ster'), earned: (s) => new Set([...s.mastered].map((m) => m.replace(/\d+$/, ''))).size >= 6, rare: true },
  { id: 'sneeuw', name: 'Sneeuwvlokje', how: 'Oefen in december', look: L('#E8F0FF', '#5B4B8A', '#FFFFFF', 'sneeuw'), earned: (s) => s.months.has(12), rare: true },
  { id: 'bloesem', name: 'Bloesem', how: 'Oefen in maart', look: L('#FFC2D6', '#2D2346', '#FFF0F5', 'bloem'), earned: (s) => s.months.has(3), rare: true },
];

export function earnedBees(s: RewardStats): BeeDef[] {
  return BEES.filter((b) => b.earned(s));
}

// ── Donuts versieren ─────────────────────────────────────────────

export interface Topping {
  id: string;
  name: string;
  needDonuts: number;
  month?: number; // seizoenstopping: alleen in deze maand vrij te kiezen
}

export const TOPPINGS: Topping[] = [
  { id: 'spikkels', name: 'Spikkels', needDonuts: 0 },
  { id: 'gezichtje', name: 'Smiley', needDonuts: 0 },
  { id: 'honing', name: 'Honingdruppels', needDonuts: 0 },
  { id: 'sterren', name: 'Sterretjes', needDonuts: 3 },
  { id: 'hartjes', name: 'Hartjes', needDonuts: 5 },
  { id: 'chocola', name: 'Chocoladeschilfers', needDonuts: 8 },
  { id: 'bijtje', name: 'Bijtje erop', needDonuts: 12 },
  { id: 'regenboog', name: 'Regenboogspikkels', needDonuts: 20 },
  { id: 'sneeuw', name: 'Sneeuwvlokjes', needDonuts: 0, month: 12 },
  { id: 'bloesem', name: 'Bloesem', needDonuts: 0, month: 3 },
];

export const GLAZES = ['#E86A8E', '#6B3F25', '#FFFFFF', '#F2B233', '#6FA8DC', '#B9A6F0', '#2FA37A', '#C8374A'];

export interface DecoratedDonut {
  id: string;
  ts: number;
  glaze: string;
  toppings: string[];
}

export function toppingAvailable(t: Topping, earnedTotal: number, month: number): boolean {
  if (t.month) return t.month === month || earnedTotal >= 30;
  return earnedTotal >= t.needDonuts;
}
