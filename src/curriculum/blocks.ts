import type { Block, Domain, DomainId } from './types';
import { tableGenerator } from './generators/tables';

export const DOMAINS: Domain[] = [
  { id: 'T', name: 'Tafels', emoji: '✖️' },
  { id: 'V', name: 'Vermenigvuldigen', emoji: '🧮' },
  { id: 'D', name: 'Delen', emoji: '➗' },
  { id: 'O', name: 'Optellen en aftrekken', emoji: '➕' },
  { id: 'G', name: 'Getallen en schatten', emoji: '🔢' },
  { id: 'B', name: 'Breuken', emoji: '🍩' },
  { id: 'K', name: 'Kommagetallen', emoji: '🔸' },
  { id: 'P', name: 'Procenten', emoji: '💯' },
  { id: 'R', name: 'Verhoudingen', emoji: '⚖️' },
  { id: 'M', name: 'Meten', emoji: '📏' },
  { id: 'TG', name: 'Tijd en geld', emoji: '⏰' },
  { id: 'VS', name: 'Verhaalsommen', emoji: '📖' },
];

const s = (emoji: string, color: string) => ({ emoji, color });

/** De hele leerlijn. Bouwstenen zonder generator zijn nog niet gebouwd. */
export const BLOCKS: Block[] = [
  // Tafels
  {
    id: 'T1', domain: 'T', name: 'Tafels van 1, 2, 5 en 10', short: 'Tafels 1·2·5·10', prereqs: [], fluency: true,
    generator: tableGenerator({ blockId: 'T1', tables: [1, 2, 5, 10] }),
    lesson: { focus: [2, 5, 10], strategy: 'groepjes' }, sticker: s('🌼', '#F5B731'),
  },
  {
    id: 'T2', domain: 'T', name: 'Tafels van 3 en 4', short: 'Tafels 3·4', prereqs: ['T1'], fluency: true,
    generator: tableGenerator({ blockId: 'T2', tables: [3, 4] }),
    lesson: { focus: [3, 4], strategy: 'verdubbelen' }, sticker: s('🍯', '#FF9F5A'),
  },
  {
    id: 'T3', domain: 'T', name: 'Tafels van 6, 7, 8 en 9', short: 'Tafels 6·7·8·9', prereqs: ['T2'], fluency: true,
    generator: tableGenerator({ blockId: 'T3', tables: [6, 7, 8, 9] }),
    lesson: { focus: [6, 7, 8, 9], strategy: 'splitsen' }, sticker: s('🌷', '#FF8FB3'),
  },
  {
    id: 'T4', domain: 'T', name: 'Alle tafels door elkaar', short: 'Alle tafels', prereqs: ['T3'], fluency: true,
    generator: tableGenerator({ blockId: 'T4', tables: [2, 3, 4, 5, 6, 7, 8, 9, 10] }),
    lesson: { focus: [7, 8], strategy: 'omdraaien' }, sticker: s('👑', '#7A5CFA'),
  },
  { id: 'T5', domain: 'T', name: 'Deeltafels', short: 'Deeltafels', prereqs: ['T4'], fluency: true, sticker: s('🐝', '#5CCB9F') },
  // Optellen/aftrekken
  { id: 'O1', domain: 'O', name: 'Hoofdrekenen + en − tot 1000', short: '+ en − tot 1000', prereqs: [], sticker: s('🌻', '#F5B731') },
  { id: 'O2', domain: 'O', name: 'Kolomsgewijs optellen en aftrekken', short: 'Kolom + en −', prereqs: ['O1', 'G1'], sticker: s('🏛️', '#8FD3FF') },
  // Vermenigvuldigen
  { id: 'V1', domain: 'V', name: '×10, ×100, ×1000 en rekenen met nullen', short: '× met nullen', prereqs: ['T4', 'G1'], sticker: s('💫', '#F5B731') },
  { id: 'V2', domain: 'V', name: '2-cijferig × 1-cijferig', short: '48 × 7', prereqs: ['V1'], sticker: s('🧩', '#FF9F5A') },
  { id: 'V3', domain: 'V', name: '2-cijferig × 2-cijferig', short: '24 × 36', prereqs: ['V2'], sticker: s('🟨', '#5CCB9F') },
  { id: 'V4', domain: 'V', name: 'Kolomsgewijs vermenigvuldigen', short: 'Kolom ×', prereqs: ['V3', 'O2'], sticker: s('🏗️', '#7A5CFA') },
  // Delen
  { id: 'D1', domain: 'D', name: 'Delen met rest', short: 'Met rest', prereqs: ['T5'], sticker: s('🧺', '#FF9F5A') },
  { id: 'D2', domain: 'D', name: ':10, :100 en delen met nullen', short: ': met nullen', prereqs: ['T5', 'V1'], sticker: s('🌀', '#8FD3FF') },
  { id: 'D3', domain: 'D', name: 'Groot getal : 1-cijferig', short: '252 : 6', prereqs: ['D1', 'D2'], sticker: s('🍪', '#F5B731') },
  { id: 'D4', domain: 'D', name: 'Staartdeling', short: 'Staartdeling', prereqs: ['D3', 'V2'], sticker: s('🦚', '#5CCB9F') },
  { id: 'D5', domain: 'D', name: 'De rest in verhaalsommen', short: 'Rest gebruiken', prereqs: ['D3'], sticker: s('🚌', '#FF8FB3') },
  // Getallen
  { id: 'G1', domain: 'G', name: 'Getallen tot 1.000.000', short: 'Tot 1 miljoen', prereqs: [], sticker: s('🏔️', '#8FD3FF') },
  { id: 'G2', domain: 'G', name: 'Getallenlijn en ordenen', short: 'Getallenlijn', prereqs: ['G1'], sticker: s('📍', '#FF9F5A') },
  { id: 'G3', domain: 'G', name: 'Afronden', short: 'Afronden', prereqs: ['G2'], sticker: s('🎯', '#F5B731') },
  { id: 'G4', domain: 'G', name: 'Schatten', short: 'Schatten', prereqs: ['G3', 'V1'], sticker: s('🔮', '#7A5CFA') },
  // Breuken
  { id: 'B1', domain: 'B', name: 'Breukbegrip', short: 'Wat is een breuk', prereqs: ['T1'], sticker: s('🍩', '#FF8FB3') },
  { id: 'B2', domain: 'B', name: 'Breuken vergelijken en op de getallenlijn', short: 'Breuken vergelijken', prereqs: ['B1'], sticker: s('📏', '#F5B731') },
  { id: 'B3', domain: 'B', name: 'Gelijkwaardige breuken', short: 'Gelijkwaardig', prereqs: ['B2', 'T4'], sticker: s('👯', '#5CCB9F') },
  { id: 'B4', domain: 'B', name: 'Vereenvoudigen', short: 'Vereenvoudigen', prereqs: ['B3', 'T5'], sticker: s('✂️', '#8FD3FF') },
  { id: 'B5', domain: 'B', name: 'Gelijknamig maken', short: 'Gelijknamig', prereqs: ['B3'], sticker: s('🤝', '#FF9F5A') },
  { id: 'B6', domain: 'B', name: 'Gelijknamige breuken + en −', short: 'Breuken + en −', prereqs: ['B2'], sticker: s('🍰', '#FF8FB3') },
  { id: 'B7', domain: 'B', name: 'Ongelijknamige breuken + en −', short: 'Ongelijknamig', prereqs: ['B5', 'B6'], sticker: s('🎂', '#7A5CFA') },
  { id: 'B8', domain: 'B', name: 'Breuk van een hoeveelheid', short: '¾ van 24', prereqs: ['B1', 'T5'], sticker: s('🧁', '#F5B731') },
  // Kommagetallen
  { id: 'K1', domain: 'K', name: 'Tienden en honderdsten', short: 'Tienden', prereqs: ['G1', 'B1'], sticker: s('🪙', '#F5B731') },
  { id: 'K2', domain: 'K', name: 'Kommagetallen vergelijken', short: 'Vergelijken', prereqs: ['K1'], sticker: s('🔍', '#8FD3FF') },
  { id: 'K3', domain: 'K', name: 'Kommagetallen + en −', short: 'Komma + en −', prereqs: ['K2', 'O1'], sticker: s('🧃', '#5CCB9F') },
  { id: 'K4', domain: 'K', name: 'Kommagetallen ×10 en :10', short: 'Komma verschuiven', prereqs: ['K1', 'V1'], sticker: s('🛝', '#FF9F5A') },
  { id: 'K5', domain: 'K', name: 'Kommagetal × heel getal', short: '0,4 × 6', prereqs: ['K4', 'T4'], sticker: s('🍓', '#FF8FB3') },
  { id: 'K6', domain: 'K', name: 'Breuk ↔ kommagetal', short: '½ = 0,5', prereqs: ['K1', 'B3'], sticker: s('🔁', '#7A5CFA') },
  // Procenten
  { id: 'P1', domain: 'P', name: 'Procentbegrip', short: 'Wat is %', prereqs: ['K1', 'B1'], sticker: s('💯', '#FF8FB3') },
  { id: 'P2', domain: 'P', name: 'Procent, breuk en kommagetal', short: '% ↔ breuk', prereqs: ['P1', 'K6'], sticker: s('🎭', '#8FD3FF') },
  { id: 'P3', domain: 'P', name: 'Percentage van een hoeveelheid', short: '25% van 80', prereqs: ['P2', 'B8'], sticker: s('🥧', '#F5B731') },
  { id: 'P4', domain: 'P', name: 'Korting en prijzen', short: 'Korting', prereqs: ['P3', 'TG4'], sticker: s('🏷️', '#5CCB9F') },
  // Verhoudingen
  { id: 'R1', domain: 'R', name: 'Verhoudingstabel', short: 'Verhoudingstabel', prereqs: ['T4'], sticker: s('📊', '#FF9F5A') },
  { id: 'R2', domain: 'R', name: 'Rekenen met de verhoudingstabel', short: 'Recepten', prereqs: ['R1', 'D3'], sticker: s('🥞', '#F5B731') },
  { id: 'R3', domain: 'R', name: 'Schaal en kaart', short: 'Schaal', prereqs: ['R2', 'M1'], sticker: s('🗺️', '#8FD3FF') },
  // Meten
  { id: 'M1', domain: 'M', name: 'Lengte omrekenen', short: 'km, m, cm', prereqs: ['V1', 'K1'], sticker: s('📏', '#5CCB9F') },
  { id: 'M2', domain: 'M', name: 'Gewicht omrekenen', short: 'kg, g', prereqs: ['M1'], sticker: s('🏋️', '#FF9F5A') },
  { id: 'M3', domain: 'M', name: 'Inhoud omrekenen', short: 'l, dl, ml', prereqs: ['M1'], sticker: s('🥛', '#8FD3FF') },
  { id: 'M4', domain: 'M', name: 'Omtrek en oppervlakte', short: 'Omtrek, opp.', prereqs: ['M1', 'V2'], sticker: s('🟩', '#7A5CFA') },
  // Tijd en geld
  { id: 'TG1', domain: 'TG', name: 'Klokkijken', short: 'Klokkijken', prereqs: [], sticker: s('⏰', '#F5B731') },
  { id: 'TG2', domain: 'TG', name: 'Tijdsduur', short: 'Hoe lang duurt het', prereqs: ['TG1', 'O1'], sticker: s('⏳', '#FF9F5A') },
  { id: 'TG3', domain: 'TG', name: 'Tijdseenheden', short: 'Uur, min, sec', prereqs: ['TG1', 'T4'], sticker: s('📅', '#8FD3FF') },
  { id: 'TG4', domain: 'TG', name: 'Rekenen met geld', short: 'Geld', prereqs: ['K3'], sticker: s('💶', '#5CCB9F') },
  // Verhaalsommen
  { id: 'VS1', domain: 'VS', name: 'Meerstappige verhaalsommen', short: 'Verhaalsommen', prereqs: ['V2', 'D3', 'B8', 'K3'], sticker: s('📖', '#FF8FB3') },
];

export const BLOCK_BY_ID: Record<string, Block> = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

export function domainOf(id: DomainId): Domain {
  return DOMAINS.find((d) => d.id === id)!;
}

export const isBuilt = (b: Block) => Boolean(b.generator);
