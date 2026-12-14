# Rekenbij 🐝

Een rekenoefen-app voor groep 7 (Jolie, 11 jaar), gemaakt voor dagelijks oefenen (30 minuten) op de iPad.
Met een strakke, volwassen stijl rond bijen, honingraten en donuts, een adaptieve leerlijn van kleine bouwstenen
Bijenvlucht (het bijenspel dat Jolie zelf heeft bedacht) en elke dag een ander beloningsspelletje.

Alle sommen worden met code gegenereerd. Er is geen content van andere methodes overgenomen,
en alle illustraties zijn eigen SVG. De app heeft geen advertenties, aankopen of account,
en werkt offline.

Het volledige ontwerp (curriculumkaart, sessiestructuur, stijlgids) staat in [`docs/PLAN.md`](docs/PLAN.md).

## Wat er in zit

- **Instaptoets** (eenmalig, als spel). Bouwstenen die Jolie al beheerst worden overgeslagen en komen terug als herhaling.
  Wie de app al gebruikte voor alle domeinen erbij kwamen, krijgt één keer een korte check van de nieuwe onderdelen
  (overslaan mag).
- **Een volledige dagelijkse sessie:** warming-up, uitleg of "weet je nog?", oefenen, mix en daarna het beloningsspel.
  - De timer is een **honingpot** die volloopt, geen klok die aftelt.
  - Een som wordt altijd afgemaakt.
  - Er is een **pauzeknop**, en de app pauzeert vanzelf na 2 minuten stilte of als de iPad dicht gaat.
- **Alle 50 bouwstenen uit de curriculumkaart**, in een leerlijn die de domeinen afwisselt:
  - Tafels en deeltafels, hoofdrekenen, kolomrekenen, grote getallen, getallenlijn, afronden en schatten.
  - Vermenigvuldigen (ook kolom) en delen (met rest, staartdeling, rest in een verhaal).
  - Breuken, kommagetallen, procenten en verhoudingen (tabel, schaal).
  - Meten (lengte, gewicht, inhoud, omtrek en oppervlakte), tijd (klokkijken, tijdsduur, eenheden), geld en
    verhaalsommen in meerdere stappen.
  - Elke som komt uit een generator; er is niets overgenomen uit een methode.
- **Uitleg per bouwsteen:**
  - Tafels: zien (bloemen met bijtjes), tekenen (het rechthoekmodel) en rekenen.
  - Andere bouwstenen: idee met een voorbeeld en een model (getallenlijn, breukstrook, klok, kolom, staartdeling,
    verhoudingstabel, honderdveld, munten, …), daarna een voorbeeld stap voor stap en drie controlevragen.
  - Daarna begeleid oefenen en zelfstandig oefenen.
  - Beheerst = ≥ 85 % goed over de laatste 20 opgaven, verspreid over minstens 2 dagen, en voor tafels ook vlot.
- **Adaptief:**
  - Het niveau per bouwsteen (1–5) gaat omhoog en omlaag.
  - Zwakke tafelfeiten komen vaker.
  - Herhaling volgt spaced repetition (na 1, 3, 7, 14 en 30 dagen).
  - Een fout komt later in de sessie terug als variant (7 × 8 wordt dan 8 × 7).
- **Foutpatronen:** de app herkent onder meer buurfeiten, + in plaats van ×, omgedraaide cijfers en moeite met een
  bepaalde tafel. Bij een terugkerend patroon volgt een mini-les van een minuut.
- **Feedback bij een fout:** eerst een hint, daarna een visuele uitleg van de denkstap. Nooit een rood kruis.
- **Antwoorden:** het eigen toetsenbord krijgt waar nodig een extra toets: komma, breukstreep, "rest" of dubbele punt.
  Gelijkwaardige breuken worden goed gerekend waar dat mag.
- **Spelvormen:** intikken op het grote eigen cijfertoetsenbord, kiezen in de honingraat, **Bijenvlucht** en **Smileys**.
  - Slepen of tik-tik: bijtjes met "bij 1, bij 2…" en een som naar de juiste bloem brengen.
  - **Erbij-variant:** "bij 7" ís het getal dat erbij hoort.
  - **Smileys:** smileys houden de uitkomsten omhoog; tik de goede en hij gaat stralen. Wisselt af met de bijen.
- **Geslaagd!** Zodra Jolie een onderdeel beheerst (bijv. de tafels van 3 en 4), krijgt ze dat meteen te zien met
  de badge. Op het beginscherm staat hoe ver ze op weg is naar "geslaagd".
- **Oefenlijstje** (in het ouderportaal uit te zetten): welke sommen nog extra langskomen, en welke "van de lijst af" zijn.
- **Beloningsspelletje na de les (geen rekenen):** elke dag een ander spel uit 15 eigen spelletjes
  (Honingvangst, Fladderbij, Raatbreker, Bijensprint, Raattoren, Zwermslang, Bellenblazer, Wespenwals, Geheugenraat,
  Tik de bij, Schuifpuzzel, Bloemenmelodie, Vier op een raat, Honingvloed, Donutpop).
  - Vindt ze een spel leuk, dan bewaart ze het in haar **spelletjesdoos** (max. 13; is hij vol, dan gooit ze er eerst één uit).
  - Na **10 gespeelde spelletjes** mag ze kiezen: het nieuwe spel van vandaag óf een spel uit haar doos.
  - Testpagina per spel: `/?spel=<id>` (bijv. `/?spel=fladderbij`).
- **Beloningen:**
  - Donuts die je zelf versiert in de donutbakkerij.
  - 18 bijtjes in de bijenverzameling, verdiend met vaste mijlpalen (geen kansspel).
  - Badges per beheerste bouwsteen.
  - Een vriendelijke streak: één gemiste dag mag.
- **Ouderportaal**, achter een pincode:
  - Oefentijd per dag en week.
  - Percentage goed en de trend.
  - Beheersing per bouwsteen.
  - Foutpatronen en de lastigste tafelfeiten.
  - Instellingen: naam, sessieduur, moeilijkheid bijsturen, focusmodus, thema, geluid, export/import en reset.
- **Thema's per maand**, automatisch op datum:
  - December "Winterlichtjes" (sneeuw, lichtjes, mutsje en sjaal).
  - Maart "Bloesemlente".
  - Een basisthema voor de andere maanden.
- **PWA:** te installeren op het beginscherm van de iPad, en werkt offline. Voortgang staat lokaal in IndexedDB.

## Lokaal draaien

```bash
npm install
npm run dev        # ontwikkelserver (ook bereikbaar vanaf de iPad op hetzelfde wifi)
npm test           # unit tests (Vitest)
npm run build      # typecheck + productiebuild in dist/
```

**Rooktest in een iPad-viewport.** Deze doorloopt de instaptoets, een hele sessie, het bijenspel, de beloningen en
het ouderportaal, liggend en staand. De screenshots komen in `test-results/`. Playwright moet geïnstalleerd zijn.

```bash
npm run build && npx vite preview --port 4173 &
npm run smoke
```

## Publiceren op Netlify

De repository is Netlify-ready (`netlify.toml`: build `npm run build`, publish `dist`, Node 22).

1. Ga in Netlify naar **Add new site → Import an existing project**, kies GitHub en dan `vjfbos/Einstein-app`.
2. Kies de branch die je wilt publiceren. Netlify leest de rest uit `netlify.toml`. Klik op **Deploy**.
3. Open de site-URL op de iPad in **Safari**. Kies **Deel → Zet op beginscherm**.
   Daarna opent Rekenbij als app en werkt hij ook zonder internet.

Updates komen vanzelf binnen: de service worker haalt bij de volgende keer openen de nieuwe versie op.

## Back-up

De voortgang staat alleen op het apparaat. Maak via **Ouderportaal → Instellingen → Exporteren** af en toe een
back-up, als JSON-bestand.

Een back-up importeren **voegt samen**: er gaat niets verloren. De voortgang is namelijk een logboek van
gebeurtenissen dat alleen wordt aangevuld, met een uniek id per gebeurtenis.

Synchronisatie met de telefoon van een ouder (Netlify Functions + Blobs, met gezinscode en pincode) volgt in een
volgende iteratie.

## Techniek

| Map | Wat |
|---|---|
| `src/curriculum/` | De leerlijn als graaf (`blocks.ts`), somgenerators en herkenning van foutpatronen |
| `src/engine/` | Logboek, beheersing, adaptief niveau, spaced repetition, streak, sessieplanning (`director.ts`) en beloningen |
| `src/themes/` | Eén bestand per thema. Een nieuw thema toevoegen: zie hieronder |
| `src/game/` | Bijenvlucht en het beloningsspel (Arcade) |
| `src/screens/` | Beginscherm, sessie, uitleg, instaptoets, beloningen en ouderportaal |
| `src/components/art/` | Alle illustraties (bij, donut, bloem/kerstbal/tulp, honingpot, smiley, badge, honingraatvak) als SVG |
| `tests/` | Vitest: generators (1000 opgaven per niveau), unieke sommen per sessie, beheersing, streak en foutpatronen |

**Een maandthema toevoegen:** kopieer `src/themes/maart.ts`, pas de maand, kleuren, deeltjes, bijenoutfit,
bloemsoort en groeten aan, en zet het thema in de lijst in `src/themes/index.ts`.

**Een bouwsteen bouwen:** schrijf een generator die een `Problem` teruggeeft (zie `src/curriculum/types.ts`)
en hang die aan de bouwsteen in `blocks.ts`. Voorkennis, beheersing, herhaling en het ouderportaal werken dan
vanzelf mee.

## Privacy

Er zijn geen accounts, geen tracking en geen externe verzoeken. Het lettertype (Figtree, open licentie) zit in de app.
De pincode van het ouderportaal wordt gehasht opgeslagen. Dat is een drempel voor kinderen, geen echte beveiliging.
