import type { Theme } from './types';

export const maart: Theme = {
  id: 'bloesemlente',
  name: 'Bloesemlente',
  months: [3],
  colors: {
    room: '#FFF6E5',
    glazuur: '#FF8FB3',
    accent2: '#9B7BE8',
  },
  sky: ['#BEE7FF', '#FFF6E5'],
  hills: ['#9EDB8A', '#7CCB6B'],
  ground: 'heuvels',
  particles: { kind: 'bloesem', amount: 22, colors: ['#FFC2D6', '#FFFFFF', '#FFD9E6'] },
  beeOutfit: { hat: 'bloemenkrans', hatColor: '#FF8FB3', prop: 'gieter' },
  flower: { kind: 'tulp', petals: ['#FF8FB3', '#F5B731', '#B79CFF', '#FF9F5A', '#FFFFFF'], center: '#F5B731' },
  donutGlaze: ['#C9B6FF', '#FFF07A', '#FFC9A8'],
  greeting: [
    'De lente is begonnen, tijd om te zoemen!',
    'Alles bloeit, je brein ook!',
    'Fijn dat je er bent. Zullen we beginnen?',
  ],
  onSky: '#2D2346',
};
