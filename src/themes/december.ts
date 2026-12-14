import type { Theme } from './types';

export const december: Theme = {
  id: 'winterlichtjes',
  name: 'Winterlichtjes',
  months: [12],
  colors: {
    kaart: '#FFFDF9',
    room: '#F4F1FF',
    glazuur: '#E8466B',
    accent2: '#5B4B8A',
  },
  sky: ['#2B3A6B', '#6A5A9E'],
  hills: ['#DCE6F7', '#FFFFFF'],
  ground: 'sneeuw',
  particles: { kind: 'sneeuw', amount: 28, colors: ['#FFFFFF', '#E8F0FF'] },
  lights: ['#F5B731', '#FF8FB3', '#5CCB9F', '#8FD3FF'],
  beeOutfit: { hat: 'muts', hatColor: '#D93A4E', scarf: ['#D93A4E', '#FFFFFF'] },
  flower: { kind: 'kerstbal', petals: ['#E8466B', '#5CCB9F', '#F5B731', '#7A5CFA', '#3FA7E0'], center: '#FFFFFF' },
  donutGlaze: ['#FFFFFF', '#E8466B', '#5CCB9F'],
  greeting: [
    'Brrr, even opwarmen met een paar sommen!',
    'Wat fijn dat je er bent. Zullen we beginnen?',
    'De lichtjes zijn aan. Tijd om te rekenen!',
  ],
  onSky: '#FFFFFF',
};
