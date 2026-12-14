import type { Block, Domain, DomainId } from './types';
import { tableGenerator } from './generators/tables';
import {
  afronden, delenNullen, delenRest, delenSplitsen, deeltafels, getallenlijn, groteGetallen, hoofdrekenen, keerNullen,
  keerRechthoek, keerSplitsen, kolomKeer, kolomPlusMin, restVerhaal, schatten, staartdeling,
} from './generators/arith';
import {
  breukKomma, breukVan, breukbegrip, breukenVergelijken, gelijknamig, gelijknamigPlusMin, gelijkwaardig, kommaKeer,
  kommaPlusMin, kommaVergelijken, kommaVerschuiven, korting, ongelijknamig, procentBegrip, procentOmzetten, procentVan,
  tienden, vereenvoudigen,
} from './generators/fractions';
import {
  geld, gewicht, inhoud, klokkijken, lengte, omtrekOpp, schaal, tijdsduur, tijdseenheden, verhaalsommen,
  verhoudingRekenen, verhoudingstabel,
} from './generators/measure';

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

/** De hele leerlijn. */
export const BLOCKS: Block[] = [
  // Tafels
  {
    id: 'T1', domain: 'T', name: 'Tafels van 1, 2, 5 en 10', short: 'Tafels 1·2·5·10', prereqs: [], fluency: true,
    generator: tableGenerator({ blockId: 'T1', tables: [1, 2, 5, 10] }), sets: true,
    lesson: { focus: [2, 5, 10], strategy: 'groepjes' }, sticker: s('🌼', '#F5B731'),
  },
  {
    id: 'T2', domain: 'T', name: 'Tafels van 3 en 4', short: 'Tafels 3·4', prereqs: ['T1'], fluency: true,
    sets: true, generator: tableGenerator({ blockId: 'T2', tables: [3, 4] }),
    lesson: { focus: [3, 4], strategy: 'verdubbelen' }, sticker: s('🍯', '#FF9F5A'),
  },
  {
    id: 'T3', domain: 'T', name: 'Tafels van 6, 7, 8 en 9', short: 'Tafels 6·7·8·9', prereqs: ['T2'], fluency: true,
    sets: true, generator: tableGenerator({ blockId: 'T3', tables: [6, 7, 8, 9] }),
    lesson: { focus: [6, 7, 8, 9], strategy: 'splitsen' }, sticker: s('🌷', '#FF8FB3'),
  },
  {
    id: 'T4', domain: 'T', name: 'Alle tafels door elkaar', short: 'Alle tafels', prereqs: ['T3'], fluency: true,
    sets: true, generator: tableGenerator({ blockId: 'T4', tables: [2, 3, 4, 5, 6, 7, 8, 9, 10] }),
    lesson: { focus: [7, 8], strategy: 'omdraaien' }, sticker: s('👑', '#7A5CFA'),
  },
  {
    id: 'T5', domain: 'T', name: 'Deeltafels', short: 'Deeltafels', prereqs: ['T4'], fluency: true, sets: true,
    generator: deeltafels, sticker: s('🐝', '#5CCB9F'),
    teach: { intro: 'Delen is de keersom omgekeerd. 56 : 8 vraagt: hoeveel keer past 8 in 56? Ken je 7 × 8 = 56, dan weet je meteen: 56 : 8 = 7.', tip: 'Zoek de keersom die erbij hoort: ? × 8 = 56.' },
  },
  // Optellen/aftrekken
  {
    id: 'O1', domain: 'O', name: 'Hoofdrekenen + en − tot 1000', short: '+ en − tot 1000', prereqs: [], sets: true,
    generator: hoofdrekenen, sticker: s('🌻', '#F5B731'),
    teach: { intro: 'Grote sommen reken je in stukjes uit je hoofd. Splits het tweede getal: 47 + 36 = 47 + 30 + 6. Of ga eerst naar een mooi rond getal.', tip: 'Splits het tweede getal en doe eerst de tientallen, dan de eenheden.' },
  },
  {
    id: 'O2', domain: 'O', name: 'Kolomsgewijs optellen en aftrekken', short: 'Kolom + en −', prereqs: ['O1', 'G1'],
    generator: kolomPlusMin, sticker: s('🏛️', '#8FD3FF'),
    teach: { intro: 'Bij hele grote getallen zet je ze onder elkaar: eenheden onder eenheden, tientallen onder tientallen. Je begint rechts.', tip: 'Begin rechts. Meer dan 9? Onthoud 1. Te weinig? Leen 1 van links.' },
  },
  // Vermenigvuldigen
  {
    id: 'V1', domain: 'V', name: '×10, ×100, ×1000 en rekenen met nullen', short: '× met nullen', prereqs: ['T4', 'G1'], sets: true,
    generator: keerNullen, sticker: s('💫', '#F5B731'),
    teach: { intro: 'Keer 10 maakt een getal tien keer zo groot: er komt een 0 achter. Bij 30 × 40 reken je eerst 3 × 4 = 12 en zet je de nullen erachter: 1200.', tip: 'Reken zonder nullen, tel de nullen, en zet ze er weer achter.' },
  },
  {
    id: 'V2', domain: 'V', name: '2-cijferig × 1-cijferig', short: '48 × 7', prereqs: ['V1'], sets: true,
    generator: keerSplitsen, sticker: s('🧩', '#FF9F5A'),
    teach: { intro: '7 × 48 is lastig in één keer. Splits 48 in 40 en 8. Dan: 7 × 40 = 280 en 7 × 8 = 56. Samen 336.', tip: 'Splits in tientallen en eenheden, vermenigvuldig allebei, tel op.' },
  },
  {
    id: 'V3', domain: 'V', name: '2-cijferig × 2-cijferig', short: '24 × 36', prereqs: ['V2'], sets: true,
    generator: keerRechthoek, sticker: s('🟨', '#5CCB9F'),
    teach: { intro: 'Teken een rechthoek en splits allebei de getallen. 24 × 36: (20 + 4) × (30 + 6). Dat geeft vier kleine keersommen die je optelt.', tip: 'Rechthoekmodel: vier vakjes, vier keersommen, optellen.' },
  },
  {
    id: 'V4', domain: 'V', name: 'Kolomsgewijs vermenigvuldigen', short: 'Kolom ×', prereqs: ['V3', 'O2'],
    generator: kolomKeer, sticker: s('🏗️', '#7A5CFA'),
    teach: { intro: 'Onder elkaar vermenigvuldigen: je begint rechts en onthoudt wat er over de 9 heen gaat. Bij × 2 cijfers maak je twee regels en telt die op.', tip: 'Eerst × de eenheden, dan × de tientallen (met een 0 vooraan), dan optellen.' },
  },
  // Delen
  {
    id: 'D1', domain: 'D', name: 'Delen met rest', short: 'Met rest', prereqs: ['T5'], sets: true,
    generator: delenRest, sticker: s('🧺', '#FF9F5A'),
    teach: { intro: '37 snoepjes verdelen over 5 kinderen: iedereen krijgt er 7 (dat is 35) en er blijven 2 over. Dat schrijf je als 37 : 5 = 7 rest 2.', tip: 'Zoek de grootste keersom die past, en kijk wat er overblijft.' },
  },
  {
    id: 'D2', domain: 'D', name: ':10, :100 en delen met nullen', short: ': met nullen', prereqs: ['T5', 'V1'], sets: true,
    generator: delenNullen, sticker: s('🌀', '#8FD3FF'),
    teach: { intro: 'Gedeeld door 10 maakt een getal tien keer zo klein: er gaat een 0 af. 2400 : 6? Denk aan 24 : 6 = 4. Dan is 2400 : 6 = 400.', tip: 'Gebruik de deeltafel en zet daarna de nullen goed.' },
  },
  {
    id: 'D3', domain: 'D', name: 'Groot getal : 1-cijferig', short: '252 : 6', prereqs: ['D1', 'D2'], sets: true,
    generator: delenSplitsen, sticker: s('🍪', '#F5B731'),
    teach: { intro: '252 : 6 splits je in handige stukken: 240 : 6 = 40 en 12 : 6 = 2. Samen 42.', tip: 'Splits in een stuk dat je makkelijk kunt delen (10× of 100×) en de rest.' },
  },
  {
    id: 'D4', domain: 'D', name: 'Staartdeling', short: 'Staartdeling', prereqs: ['D3', 'V2'],
    generator: staartdeling, sticker: s('🦚', '#5CCB9F'),
    teach: { intro: 'Bij een staartdeling neem je steeds een hap: 10 keer, 100 keer of een paar keer de deler. Die hap haal je eraf, tot er niets (of een rest) over is. Tel de happen op.', tip: 'Neem grote happen, schrijf op hoeveel keer, haal eraf, en tel alle keren op.' },
  },
  {
    id: 'D5', domain: 'D', name: 'De rest in verhaalsommen', short: 'Rest gebruiken', prereqs: ['D3'],
    generator: restVerhaal, sticker: s('🚌', '#FF8FB3'),
    teach: { intro: 'Bij een verhaalsom moet je nadenken over de rest. Moeten de laatste kinderen ook mee? Dan een bus extra (naar boven). Kun je van de rest geen heel kaartje kopen? Dan laat je hem weg (naar beneden).', tip: 'Reken de deling uit en vraag je af: wat betekent die rest in het verhaal?' },
  },
  // Getallen
  {
    id: 'G1', domain: 'G', name: 'Getallen tot 1.000.000', short: 'Tot 1 miljoen', prereqs: [],
    generator: groteGetallen, sticker: s('🏔️', '#8FD3FF'),
    teach: { intro: 'In 345.600 heeft elk cijfer een plek: honderdduizendtallen, tienduizendtallen, duizendtallen, honderdtallen, tientallen en eenheden. De plek bepaalt wat het cijfer waard is.', tip: 'Kijk naar de plek van het cijfer: de 4 in 345.600 is 40.000 waard.' },
  },
  {
    id: 'G2', domain: 'G', name: 'Getallenlijn en ordenen', short: 'Getallenlijn', prereqs: ['G1'],
    generator: getallenlijn, sticker: s('📍', '#FF9F5A'),
    teach: { intro: 'Op een getallenlijn staan de getallen op volgorde. Kijk eerst hoeveel één streepje is. Bij vergelijken kijk je van links naar rechts: het eerste cijfer dat verschilt beslist.', tip: 'Hoeveel is één streepje? Tel dan vanaf het dichtstbijzijnde getal.' },
  },
  {
    id: 'G3', domain: 'G', name: 'Afronden', short: 'Afronden', prereqs: ['G2'],
    generator: afronden, sticker: s('🎯', '#F5B731'),
    teach: { intro: 'Afronden is: welk rond getal ligt het dichtst bij? 3.468 op honderdtallen ligt tussen 3.400 en 3.500, en dichter bij 3.500. Precies in het midden rond je naar boven af.', tip: 'Tussen welke twee ronde getallen ligt het? Welke is het dichtst bij?' },
  },
  {
    id: 'G4', domain: 'G', name: 'Schatten', short: 'Schatten', prereqs: ['G3', 'V1'],
    generator: schatten, sticker: s('🔮', '#7A5CFA'),
    teach: { intro: 'Schatten is snel ongeveer uitrekenen. Rond eerst af naar handige getallen: 49 × 21 is ongeveer 50 × 20 = 1000. Zo zie je ook of een antwoord kan kloppen.', tip: 'Rond af naar handige getallen en reken daarmee.' },
  },
  // Breuken
  {
    id: 'B1', domain: 'B', name: 'Breukbegrip', short: 'Wat is een breuk', prereqs: ['T1'],
    generator: breukbegrip, sticker: s('🍩', '#FF8FB3'),
    teach: { intro: 'Een breuk is een deel van een geheel. Een donut in 4 gelijke stukken: elk stuk is 1/4. Onder de streep (noemer): in hoeveel stukken. Boven de streep (teller): hoeveel stukken je hebt.', tip: 'Noemer = alle stukken, teller = de stukken die je bedoelt.' },
  },
  {
    id: 'B2', domain: 'B', name: 'Breuken vergelijken en op de getallenlijn', short: 'Breuken vergelijken', prereqs: ['B1'],
    generator: breukenVergelijken, sticker: s('📏', '#F5B731'),
    teach: { intro: 'Zelfde noemer? Dan zijn de stukken even groot en wint wie meer stukken heeft. Zelfde teller? Dan wint de kleinste noemer, want die stukken zijn groter: 1/3 is meer dan 1/5.', tip: 'Even grote stukken: tel de stukken. Even veel stukken: kijk hoe groot ze zijn.' },
  },
  {
    id: 'B3', domain: 'B', name: 'Gelijkwaardige breuken', short: 'Gelijkwaardig', prereqs: ['B2', 'T4'], sets: true,
    generator: gelijkwaardig, sticker: s('👯', '#5CCB9F'),
    teach: { intro: 'Snijd elk stuk van een halve donut nog eens doormidden: je hebt nu 2/4. Het is nog steeds evenveel donut. 1/2 = 2/4 = 4/8. Wat je met de noemer doet, doe je ook met de teller.', tip: 'Teller en noemer allebei met hetzelfde getal vermenigvuldigen.' },
  },
  {
    id: 'B4', domain: 'B', name: 'Vereenvoudigen', short: 'Vereenvoudigen', prereqs: ['B3', 'T5'], sets: true,
    generator: vereenvoudigen, sticker: s('✂️', '#8FD3FF'),
    teach: { intro: 'Vereenvoudigen is gelijkwaardig maken, maar dan kleiner. 6/8: 6 en 8 zitten allebei in de tafel van 2. Deel allebei door 2: 3/4. Kan het niet verder? Dan ben je klaar.', tip: 'Deel teller en noemer door hetzelfde getal, zo groot mogelijk.' },
  },
  {
    id: 'B5', domain: 'B', name: 'Gelijknamig maken', short: 'Gelijknamig', prereqs: ['B3'],
    generator: gelijknamig, sticker: s('🤝', '#FF9F5A'),
    teach: { intro: 'Breuken met verschillende noemers kun je pas optellen als de stukken even groot zijn. 1/3 en 1/4: zoek een getal in de tafel van 3 én van 4. Dat is 12. Dus 4/12 en 3/12.', tip: 'Zoek het kleinste getal dat in beide tafels zit.' },
  },
  {
    id: 'B6', domain: 'B', name: 'Gelijknamige breuken + en −', short: 'Breuken + en −', prereqs: ['B2'], sets: true,
    generator: gelijknamigPlusMin, sticker: s('🍰', '#FF8FB3'),
    teach: { intro: '2/7 + 3/7: de stukken zijn even groot (zevende), dus je telt alleen de stukken: 5/7. De noemer blijft hetzelfde. Nooit de noemers optellen!', tip: 'De noemer blijft, reken alleen met de tellers.' },
  },
  {
    id: 'B7', domain: 'B', name: 'Ongelijknamige breuken + en −', short: 'Ongelijknamig', prereqs: ['B5', 'B6'], sets: true,
    generator: ongelijknamig, sticker: s('🎂', '#7A5CFA'),
    teach: { intro: '1/2 + 1/3? Eerst gelijknamig maken: 3/6 + 2/6. Nu zijn de stukken even groot: 5/6.', tip: 'Eerst gelijknamig maken, daarna de tellers optellen of aftrekken.' },
  },
  {
    id: 'B8', domain: 'B', name: 'Breuk van een hoeveelheid', short: '¾ van 24', prereqs: ['B1', 'T5'], sets: true,
    generator: breukVan, sticker: s('🧁', '#F5B731'),
    teach: { intro: '3/4 van 24: verdeel 24 eerst in 4 gelijke groepjes, dat is 6 per groepje. Je wilt er 3: 3 × 6 = 18.', tip: 'Eerst delen door de noemer, dan keer de teller.' },
  },
  // Kommagetallen
  {
    id: 'K1', domain: 'K', name: 'Tienden en honderdsten', short: 'Tienden', prereqs: ['G1', 'B1'],
    generator: tienden, sticker: s('🪙', '#F5B731'),
    teach: { intro: 'Na de komma komen de stukjes kleiner dan 1. De eerste plek zijn tienden (0,1 = 1/10), de tweede honderdsten (0,01 = 1/100). € 2,35 is 2 euro en 35 cent.', tip: 'Eerste plek na de komma: tienden. Tweede plek: honderdsten.' },
  },
  {
    id: 'K2', domain: 'K', name: 'Kommagetallen vergelijken', short: 'Vergelijken', prereqs: ['K1'],
    generator: kommaVergelijken, sticker: s('🔍', '#8FD3FF'),
    teach: { intro: 'Is 0,45 groter dan 0,5? Nee! Maak ze even lang: 0,45 en 0,50. Nu zie je: 50 honderdsten is meer dan 45 honderdsten. Langer betekent niet groter.', tip: 'Maak ze even lang met nullen achteraan en vergelijk dan.' },
  },
  {
    id: 'K3', domain: 'K', name: 'Kommagetallen + en −', short: 'Komma + en −', prereqs: ['K2', 'O1'], sets: true,
    generator: kommaPlusMin, sticker: s('🧃', '#5CCB9F'),
    teach: { intro: 'Kommagetallen optellen gaat net als geld. Zet de komma’s onder elkaar en maak ze even lang: 2,5 + 1,25 = 2,50 + 1,25 = 3,75.', tip: 'Komma onder komma, even lang maken, dan gewoon rekenen.' },
  },
  {
    id: 'K4', domain: 'K', name: 'Kommagetallen ×10 en :10', short: 'Komma verschuiven', prereqs: ['K1', 'V1'], sets: true,
    generator: kommaVerschuiven, sticker: s('🛝', '#FF9F5A'),
    teach: { intro: 'Bij × 10 wordt alles tien keer zo groot: elk cijfer schuift één plek naar links. 3,45 × 10 = 34,5. Bij : 10 schuift alles naar rechts: 4,5 : 10 = 0,45.', tip: '× 10, 100, 1000: cijfers 1, 2, 3 plekken naar links. Delen: naar rechts.' },
  },
  {
    id: 'K5', domain: 'K', name: 'Kommagetal × heel getal', short: '0,4 × 6', prereqs: ['K4', 'T4'], sets: true,
    generator: kommaKeer, sticker: s('🍓', '#FF8FB3'),
    teach: { intro: '0,4 × 6: 0,4 is 4 tienden. 6 × 4 tienden = 24 tienden. 24 tienden is 2,4.', tip: 'Reken zonder komma in tienden of honderdsten, en zet de komma terug.' },
  },
  {
    id: 'K6', domain: 'K', name: 'Breuk ↔ kommagetal', short: '½ = 0,5', prereqs: ['K1', 'B3'], sets: true,
    generator: breukKomma, sticker: s('🔁', '#7A5CFA'),
    teach: { intro: 'Een breuk en een kommagetal kunnen hetzelfde zijn. 1/2 = 5/10 = 0,5. 3/4 = 75/100 = 0,75. Maak de noemer 10 of 100, dan zie je het kommagetal.', tip: 'Maak de noemer 10 of 100.' },
  },
  // Procenten
  {
    id: 'P1', domain: 'P', name: 'Procentbegrip', short: 'Wat is %', prereqs: ['K1', 'B1'],
    generator: procentBegrip, sticker: s('💯', '#FF8FB3'),
    teach: { intro: 'Procent betekent "van de honderd". Een honderdveld heeft 100 hokjes: 30 gekleurd is 30%. 100% is alles, 50% is de helft, 25% een kwart.', tip: 'Elk hokje van het honderdveld is 1%.' },
  },
  {
    id: 'P2', domain: 'P', name: 'Procent, breuk en kommagetal', short: '% ↔ breuk', prereqs: ['P1', 'K6'],
    generator: procentOmzetten, sticker: s('🎭', '#8FD3FF'),
    teach: { intro: '25% = 25/100 = 1/4 = 0,25. Het zijn drie manieren om hetzelfde op te schrijven. Procent → kommagetal: delen door 100.', tip: 'Schrijf het eerst als ?/100. Daarna kun je alle kanten op.' },
  },
  {
    id: 'P3', domain: 'P', name: 'Percentage van een hoeveelheid', short: '25% van 80', prereqs: ['P2', 'B8'], sets: true,
    generator: procentVan, sticker: s('🥧', '#F5B731'),
    teach: { intro: '30% van 80: reken eerst 10% uit. 10% is één tiende: 80 : 10 = 8. 30% is drie keer zo veel: 24. Voor 50% neem je de helft, voor 25% een kwart.', tip: 'Eerst 10% (delen door 10), dan verder rekenen.' },
  },
  {
    id: 'P4', domain: 'P', name: 'Korting en prijzen', short: 'Korting', prereqs: ['P3', 'TG4'],
    generator: korting, sticker: s('🏷️', '#5CCB9F'),
    teach: { intro: 'Bij korting reken je eerst uit hoeveel euro de korting is. Die haal je van de prijs af. 25% korting op € 40: de korting is € 10, je betaalt € 30.', tip: 'Eerst de korting in euro’s, dan aftrekken van de prijs.' },
  },
  // Verhoudingen
  {
    id: 'R1', domain: 'R', name: 'Verhoudingstabel', short: 'Verhoudingstabel', prereqs: ['T4'],
    generator: verhoudingstabel, sticker: s('📊', '#FF9F5A'),
    teach: { intro: 'In een verhoudingstabel horen de getallen boven en onder bij elkaar. 1 pakje = 6 koekjes, 2 pakjes = 12 koekjes. Wat je boven doet (× 2, : 2, × 10), doe je onder ook.', tip: 'Wat je boven doet, doe je onder ook.' },
  },
  {
    id: 'R2', domain: 'R', name: 'Rekenen met de verhoudingstabel', short: 'Recepten', prereqs: ['R1', 'D3'],
    generator: verhoudingRekenen, sticker: s('🥞', '#F5B731'),
    teach: { intro: 'Een recept voor 4 personen, maar je bent met 10? Maak een verhoudingstabel. Reken eerst uit wat er bij 1 hoort, of zoek een handige tussenstap.', tip: 'Zet het in een tabel, reken naar 1 (of een handig getal) en dan naar wat gevraagd wordt.' },
  },
  {
    id: 'R3', domain: 'R', name: 'Schaal en kaart', short: 'Schaal', prereqs: ['R2', 'M1'],
    generator: schaal, sticker: s('🗺️', '#8FD3FF'),
    teach: { intro: 'Op een kaart is alles kleiner. "1 cm is 5 km" betekent: elke cm op de kaart is in het echt 5 km. Schaal 1 : 100 betekent: in het echt is alles 100 keer zo groot.', tip: 'Hoeveel is 1 cm in het echt? Dan keer het aantal cm.' },
  },
  // Meten
  {
    id: 'M1', domain: 'M', name: 'Lengte omrekenen', short: 'km, m, cm', prereqs: ['V1', 'K1'], sets: true,
    generator: lengte, sticker: s('📏', '#5CCB9F'),
    teach: { intro: 'Het metriek trapje: km, hm, dam, m, dm, cm, mm. Elke tree naar beneden is × 10, naar boven is : 10. Van m naar cm is twee treden omlaag: × 100.', tip: 'Tel de treden: omlaag keer 10 per tree, omhoog gedeeld door 10.' },
  },
  {
    id: 'M2', domain: 'M', name: 'Gewicht omrekenen', short: 'kg, g', prereqs: ['M1'], sets: true,
    generator: gewicht, sticker: s('🏋️', '#FF9F5A'),
    teach: { intro: 'Gewicht werkt met hetzelfde trapje: kg, hg, dag, g, dg, cg, mg. 1 kg = 1000 g. En nog één extra: 1 ton = 1000 kg.', tip: 'Zelfde trapje als lengte. 1 kg = 1000 g, 1 ton = 1000 kg.' },
  },
  {
    id: 'M3', domain: 'M', name: 'Inhoud omrekenen', short: 'l, dl, ml', prereqs: ['M1'], sets: true,
    generator: inhoud, sticker: s('🥛', '#8FD3FF'),
    teach: { intro: 'Inhoud: kl, hl, dal, l, dl, cl, ml. 1 liter = 10 dl = 100 cl = 1000 ml. En een pak melk van 1 liter is precies 1 dm³.', tip: 'Zelfde trapje. Handig: 1 l = 1 dm³ en 1 ml = 1 cm³.' },
  },
  {
    id: 'M4', domain: 'M', name: 'Omtrek en oppervlakte', short: 'Omtrek, opp.', prereqs: ['M1', 'V2'],
    generator: omtrekOpp, sticker: s('🟩', '#7A5CFA'),
    teach: { intro: 'De omtrek is hoe lang de rand is: loop er één keer omheen. De oppervlakte is hoeveel ruimte erin zit: hoeveel vierkantjes van 1 cm² passen erin? Lengte × breedte.', tip: 'Omtrek: alle zijden optellen. Oppervlakte: lengte × breedte.' },
  },
  // Tijd en geld
  {
    id: 'TG1', domain: 'TG', name: 'Klokkijken', short: 'Klokkijken', prereqs: [],
    generator: klokkijken, sticker: s('⏰', '#F5B731'),
    teach: { intro: 'De korte wijzer wijst de uren, de lange de minuten. Elk cijfer is 5 minuten. "Half vier" is 3:30: je bent half op weg naar vier. ’s Middags tel je door: 3 uur ’s middags is 15:00.', tip: 'Korte wijzer: uur. Lange wijzer: minuten (cijfer × 5).' },
  },
  {
    id: 'TG2', domain: 'TG', name: 'Tijdsduur', short: 'Hoe lang duurt het', prereqs: ['TG1', 'O1'],
    generator: tijdsduur, sticker: s('⏳', '#FF9F5A'),
    teach: { intro: 'Hoe lang duurt het van 9:45 tot 11:20? Spring eerst naar het hele uur (10:00, 15 minuten), dan hele uren (11:00, 60 minuten), dan de rest (20 minuten). Samen 95 minuten.', tip: 'Spring naar het hele uur, dan hele uren, dan de rest.' },
  },
  {
    id: 'TG3', domain: 'TG', name: 'Tijdseenheden', short: 'Uur, min, sec', prereqs: ['TG1', 'T4'], sets: true,
    generator: tijdseenheden, sticker: s('📅', '#8FD3FF'),
    teach: { intro: 'Tijd rekent niet met 10, maar met 60, 24, 7 en 12. Een uur = 60 minuten, een minuut = 60 seconden, een dag = 24 uur, een week = 7 dagen, een jaar = 12 maanden.', tip: '60 – 60 – 24 – 7 – 12: ken deze getallen uit je hoofd.' },
  },
  {
    id: 'TG4', domain: 'TG', name: 'Rekenen met geld', short: 'Geld', prereqs: ['K3'],
    generator: geld, sticker: s('💶', '#5CCB9F'),
    teach: { intro: 'Geld is rekenen met kommagetallen: € 3,45 is 3 euro en 45 cent. Wisselgeld reken je uit door op te tellen vanaf de prijs. In de winkel wordt afgerond op 5 cent.', tip: 'Reken euro’s en centen apart, of reken alles in centen.' },
  },
  // Verhaalsommen
  {
    id: 'VS1', domain: 'VS', name: 'Meerstappige verhaalsommen', short: 'Verhaalsommen', prereqs: ['V2', 'D3', 'B8', 'K3'],
    generator: verhaalsommen, sticker: s('📖', '#FF8FB3'),
    teach: { intro: 'Bij een lange verhaalsom maak je eerst een plan. Wat weet ik? Wat wordt er gevraagd? Welke sommen heb ik nodig, en in welke volgorde?', tip: 'Wat weet ik, wat vraag ik, welke sommen? Eén stap tegelijk.' },
  },
];

/**
 * Volgorde waarin nieuwe bouwstenen aan bod komen: de domeinen wisselen elkaar af,
 * en elke bouwsteen staat na zijn voorkennis.
 */
export const LEARNING_ORDER = [
  'T1', 'T2', 'T3', 'T4', 'O1', 'G1', 'TG1', 'T5', 'B1', 'G2', 'O2', 'V1', 'K1', 'TG3', 'G3', 'D1', 'D2', 'B2', 'V2', 'B8',
  'K2', 'M1', 'TG2', 'B3', 'D3', 'P1', 'R1', 'B6', 'K3', 'V3', 'G4', 'K4', 'M2', 'M3', 'B4', 'B5', 'TG4', 'K6', 'D5', 'B7',
  'P2', 'M4', 'R2', 'K5', 'D4', 'V4', 'P3', 'R3', 'P4', 'VS1',
];

export const BLOCK_BY_ID: Record<string, Block> = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

export function domainOf(id: DomainId): Domain {
  return DOMAINS.find((d) => d.id === id)!;
}

export const isBuilt = (b: Block) => Boolean(b.generator);
