import { create } from 'zustand';
import type { AppEvent } from '../engine/events';
import type { DecoratedDonut } from '../engine/rewards';
import { clearAll, getKV, loadEvents, requestPersistence, saveEvents, setKV } from './db';

export interface Settings {
  childName: string;
  sessionMinutes: number;
  /** −2..+2: moeilijkheid bijsturen vanuit het ouderportaal. */
  levelOffset: number;
  sound: boolean;
  pinnedTheme: string | null;
  focus: string[];
  /** Laat Jolie zien welke sommen nog extra oefening krijgen. */
  showPracticeList: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  childName: 'Jolie',
  sessionMinutes: 30,
  levelOffset: 0,
  sound: true,
  pinnedTheme: null,
  focus: [],
  showPracticeList: true,
};

export interface Cosmetics {
  donuts: DecoratedDonut[];
  seenBees: string[];
  /** Spelletjesdoos: bewaarde spelletjes (maximaal GAME_BOX_SIZE). */
  gameBox: string[];
}

export const GAME_BOX_SIZE = 13;
const EMPTY_COSMETICS: Cosmetics = { donuts: [], seenBees: [], gameBox: [] };

export interface Backup {
  app: 'rekenbij';
  version: 1;
  exportedAt: string;
  events: AppEvent[];
  settings: Settings;
  cosmetics: Cosmetics;
}

interface AppState {
  ready: boolean;
  events: AppEvent[];
  settings: Settings;
  cosmetics: Cosmetics;
  pinHash: string | null;
  placementDone: boolean;
  /** De check voor de nieuwe domeinen (na de tafels) is gedaan of overgeslagen. */
  domainsChecked: boolean;
  init(): Promise<void>;
  addEvents(evs: AppEvent[]): void;
  /** Vervang (of voeg toe) op id, bijv. een sessie die tussendoor wordt bijgewerkt. */
  upsertEvent(ev: AppEvent): void;
  updateSettings(patch: Partial<Settings>): void;
  updateCosmetics(patch: Partial<Cosmetics>): void;
  setPinHash(hash: string): void;
  setPlacementDone(): void;
  setDomainsChecked(): void;
  exportBackup(): Backup;
  importBackup(b: Backup): Promise<void>;
  resetAll(): Promise<void>;
}

export const useApp = create<AppState>((set, get) => ({
  ready: false,
  events: [],
  settings: DEFAULT_SETTINGS,
  cosmetics: EMPTY_COSMETICS,
  pinHash: null,
  placementDone: false,
  domainsChecked: false,

  async init() {
    const [events, settings, cosmetics, pinHash, placementDone, domainsChecked] = await Promise.all([
      loadEvents().catch(() => []),
      getKV<Settings>('settings').catch(() => undefined),
      getKV<Cosmetics>('cosmetics').catch(() => undefined),
      getKV<string>('pinHash').catch(() => undefined),
      getKV<boolean>('placementDone').catch(() => undefined),
      getKV<boolean>('domainsChecked').catch(() => undefined),
    ]);
    set({
      ready: true,
      events,
      settings: { ...DEFAULT_SETTINGS, ...settings },
      cosmetics: { ...EMPTY_COSMETICS, ...cosmetics },
      pinHash: pinHash ?? null,
      placementDone: placementDone ?? false,
      domainsChecked: domainsChecked ?? false,
    });
    void requestPersistence();
  },

  addEvents(evs) {
    if (evs.length === 0) return;
    set({ events: [...get().events, ...evs] });
    void saveEvents(evs);
  },

  upsertEvent(ev) {
    const events = get().events;
    const i = events.findIndex((e) => e.id === ev.id);
    set({ events: i >= 0 ? [...events.slice(0, i), ev, ...events.slice(i + 1)] : [...events, ev] });
    void saveEvents([ev]);
  },

  updateSettings(patch) {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    void setKV('settings', settings);
  },

  updateCosmetics(patch) {
    const cosmetics = { ...get().cosmetics, ...patch };
    set({ cosmetics });
    void setKV('cosmetics', cosmetics);
  },

  setPinHash(hash) {
    set({ pinHash: hash });
    void setKV('pinHash', hash);
  },

  setPlacementDone() {
    set({ placementDone: true });
    void setKV('placementDone', true);
  },

  setDomainsChecked() {
    set({ domainsChecked: true });
    void setKV('domainsChecked', true);
  },

  exportBackup() {
    const { events, settings, cosmetics } = get();
    return { app: 'rekenbij', version: 1, exportedAt: new Date().toISOString(), events, settings, cosmetics };
  },

  async importBackup(b) {
    if (b?.app !== 'rekenbij' || !Array.isArray(b.events)) throw new Error('Dit is geen Rekenbij-back-up.');
    // Samenvoegen op id: niets gaat verloren
    const byId = new Map(get().events.map((e) => [e.id, e]));
    for (const e of b.events) byId.set(e.id, e);
    const events = [...byId.values()];
    await saveEvents(b.events);
    const settings = { ...DEFAULT_SETTINGS, ...b.settings };
    const donutIds = new Set(get().cosmetics.donuts.map((d) => d.id));
    const cosmetics: Cosmetics = {
      donuts: [...get().cosmetics.donuts, ...(b.cosmetics?.donuts ?? []).filter((d) => !donutIds.has(d.id))],
      seenBees: [...new Set([...get().cosmetics.seenBees, ...(b.cosmetics?.seenBees ?? [])])],
      gameBox: [...new Set([...get().cosmetics.gameBox, ...(b.cosmetics?.gameBox ?? [])])].slice(0, GAME_BOX_SIZE),
    };
    await setKV('settings', settings);
    await setKV('cosmetics', cosmetics);
    await setKV('placementDone', true);
    await setKV('domainsChecked', true);
    set({ events, settings, cosmetics, placementDone: true, domainsChecked: true });
  },

  async resetAll() {
    const pin = get().pinHash;
    await clearAll();
    if (pin) await setKV('pinHash', pin);
    set({ events: [], settings: DEFAULT_SETTINGS, cosmetics: EMPTY_COSMETICS, placementDone: false, domainsChecked: false });
  },
}));

/** Pincode hashen (met zout). Dit is een drempel voor kinderen, geen echte beveiliging. */
export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`rekenbij-ouder:${pin}`);
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  // Terugval zonder secure context (bijv. testen via http op het lokale netwerk)
  let h = 5381;
  for (const c of data) h = ((h << 5) + h + c) >>> 0;
  return `djb2-${h.toString(16)}`;
}
