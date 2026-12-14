/**
 * Teksten in groeimindset-taal, in een nuchtere toon voor een kind van 11:
 * complimenten voor aanpak en inzet, niet voor "slim zijn", en zonder overdreven uitroepen.
 */
export const PRAISE = ['Klopt.', 'Goed.', 'Precies.', 'Netjes.', 'Juist.', 'Helemaal goed.'];

export const PRAISE_AFTER_EFFORT = [
  'Goed doorgezet.',
  'Mooi dat je de tip gebruikte. Zo leer je het.',
  'Proberen, kijken, opnieuw: zo werkt leren.',
  'Dit kostte moeite, en juist daar leer je van.',
];

export const TRY_AGAIN = ['Nog niet.', 'Bijna.', 'Kijk nog eens.'];

export const EXPLAIN_INTRO = ['Zo reken je het uit:', 'Stap voor stap:', 'De denkstap:'];

export const RETRY_INTRO = 'Deze kwam net ook langs, in een andere vorm.';

export function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}
