import type { Theme } from './types';

export const maart: Theme = {
  id: 'bloesemlente',
  name: 'Bloesemlente',
  months: [3],
  colors: {
    glazuur: '#E07A9B',
    accent2: '#6B5FD3',
  },
  sky: ['#CFE6F5', '#F4F1EA'],
  hills: ['#BFDDB0', '#A9D199'],
  ground: 'heuvels',
  particles: { kind: 'bloesem', amount: 12, colors: ['#F7C6D6', '#FFFFFF'] },
  beeOutfit: { hat: 'bloemenkrans', hatColor: '#E07A9B' },
  flower: { kind: 'tulp', petals: ['#E07A9B', '#D99A1E', '#6B5FD3', '#E9894A', '#2FA37A'], center: '#F2B233' },
  donutGlaze: ['#C9B6FF', '#FFF07A', '#FFC9A8'],
  greeting: [
    'De lente is begonnen. Klaar voor je sessie?',
    'Alles groeit weer, je rekenwerk ook.',
    'Even oefenen en dan naar buiten.',
  ],
  onSky: '#1F2433',
};
