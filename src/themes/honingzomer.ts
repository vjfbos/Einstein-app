import type { Theme } from './types';

/** Basisthema voor maanden die (nog) geen eigen thema hebben. */
export const honingzomer: Theme = {
  id: 'honingzomer',
  name: 'Honingtuin',
  months: [],
  colors: {},
  sky: ['#9FDCFF', '#FFF8EA'],
  hills: ['#B5E39A', '#8ED17A'],
  ground: 'heuvels',
  particles: { kind: 'blad', amount: 8, colors: ['#F5B731', '#FFE39A'] },
  beeOutfit: { hat: 'none' },
  flower: { kind: 'bloem', petals: ['#FF8FB3', '#F5B731', '#8FD3FF', '#FF9F5A', '#B79CFF'], center: '#F5B731' },
  donutGlaze: ['#FF8FB3', '#7B4A2B', '#FFFFFF'],
  greeting: ['Zoem zoem! Zullen we beginnen?', 'Fijn dat je er bent!', 'Klaar voor een rondje rekenen?'],
  onSky: '#2D2346',
};
