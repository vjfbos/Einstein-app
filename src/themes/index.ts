import type { Theme, Tokens } from './types';
import { december } from './december';
import { maart } from './maart';
import { honingzomer } from './honingzomer';

export const BASE_TOKENS: Tokens = {
  honing: '#F5B731',
  inkt: '#2D2346',
  room: '#FFF8EA',
  glazuur: '#FF8FB3',
  munt: '#5CCB9F',
  abrikoos: '#FF9F5A',
  lucht: '#8FD3FF',
  kaart: '#FFFDF7',
  accent2: '#7A5CFA',
};

/**
 * Alle thema's. Een nieuw thema toevoegen = één bestand in deze map
 * en het hier in de lijst zetten. Maanden zonder eigen thema krijgen
 * het basisthema "Honingzomer".
 */
export const THEMES: Theme[] = [december, maart, honingzomer];

export function themeForDate(date: Date, pinned?: string | null): Theme {
  if (pinned) {
    const t = THEMES.find((x) => x.id === pinned);
    if (t) return t;
  }
  const month = date.getMonth() + 1;
  return THEMES.find((t) => t.months.includes(month)) ?? honingzomer;
}

/** Zet de kleuren van het thema als CSS-variabelen op de pagina. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const tokens = { ...BASE_TOKENS, ...theme.colors };
  for (const [k, v] of Object.entries(tokens)) root.style.setProperty(`--${k}`, v);
  root.style.setProperty('--sky-top', theme.sky[0]);
  root.style.setProperty('--sky-bottom', theme.sky[1]);
  root.style.setProperty('--on-sky', theme.onSky);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.sky[0]);
}
