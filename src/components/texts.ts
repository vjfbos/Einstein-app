/** Teksten in groeimindset-taal: complimenten voor aanpak en inzet, niet voor "slim zijn". */
export const PRAISE = [
  'Goed zo!',
  'Ja, die klopt!',
  'Mooi gerekend!',
  'Precies!',
  'Lekker bezig!',
  'Zoem zoem, helemaal goed!',
];

export const PRAISE_AFTER_EFFORT = [
  'Goed dat je doorzette!',
  'Zie je? Door te blijven proberen lukt het.',
  'Wat slim dat je de hint gebruikte!',
  'Je brein groeit als het moeite kost. Dit was zo’n moment!',
];

export const TRY_AGAIN = [
  'Bijna! Kijk nog eens:',
  'Nog niet, maar je bent er dichtbij.',
  'Hmm, probeer het nog een keer:',
];

export const EXPLAIN_INTRO = [
  'Laten we het samen bekijken.',
  'Zo kun je het uitrekenen:',
  'Kijk, zo werkt het:',
];

export const RETRY_INTRO = 'Deze kwam net al even langs. Nu weet je hem!';

export function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}
