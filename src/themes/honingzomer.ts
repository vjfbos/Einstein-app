import type { Theme } from './types';

/** Basisthema voor maanden die (nog) geen eigen thema hebben. */
export const honingzomer: Theme = {
  id: 'honingzomer',
  name: 'Honingtuin',
  months: [],
  colors: {},
  sky: ['#DCEAF2', '#F4F1EA'],
  hills: ['#CFE3C2', '#BAD8A8'],
  ground: 'heuvels',
  particles: { kind: 'blad', amount: 6, colors: ['#F2B233', '#F7D58A'] },
  beeOutfit: { hat: 'none' },
  flower: { kind: 'bloem', petals: ['#E07A9B', '#D99A1E', '#3E8FC7', '#E9894A', '#6B5FD3'], center: '#F2B233' },
  donutGlaze: ['#E86A8E', '#6B3F25', '#FFFFFF'],
  greeting: ['Klaar voor je sessie van vandaag?', 'Even oefenen, dan ben je klaar voor vandaag.', 'Fijn dat je er bent.'],
  onSky: '#1F2433',
};
