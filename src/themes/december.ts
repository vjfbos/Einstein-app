import type { Theme } from './types';

export const december: Theme = {
  id: 'winterlichtjes',
  name: 'Winterlichtjes',
  months: [12],
  colors: {
    glazuur: '#D94A6A',
    accent2: '#4F5BD5',
  },
  sky: ['#18213D', '#34406E'],
  hills: ['#2C3866', '#3A4779'],
  ground: 'sneeuw',
  particles: { kind: 'sneeuw', amount: 16, colors: ['#FFFFFF', '#DCE6FF'] },
  lights: ['#F2B233', '#F2B233', '#FFE3A3'],
  beeOutfit: { hat: 'muts', hatColor: '#C8374A', scarf: ['#C8374A', '#F3EFE6'] },
  flower: { kind: 'kerstbal', petals: ['#C8374A', '#2FA37A', '#D99A1E', '#4F5BD5', '#3E8FC7'], center: '#FFFFFF' },
  donutGlaze: ['#FFFFFF', '#D94A6A', '#2FA37A'],
  greeting: [
    'Buiten koud, binnen even rekenen.',
    'Klaar voor je sessie van vandaag?',
    'Een half uurtje oefenen en dan lekker verder met je dag.',
  ],
  onSky: '#FFFFFF',
};
