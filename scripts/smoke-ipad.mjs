// Rooktest in een iPad-viewport: doorloopt instaptoets, een hele sessie, het bijenspel,
// pauze, beloningsspel, beloningen en ouderportaal. Maakt screenshots in ./test-results.
// Gebruik: npm run build && npx vite preview --port 4173 &  dan: npm run smoke
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const OUT = new URL('../test-results/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const errors = [];
const shots = new Set();
let page;

async function shot(name, force = false) {
  if (shots.has(name) && !force) return;
  shots.add(name);
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log('📸', name);
}

async function checkOverflow(label) {
  const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (o > 1) errors.push(`${label}: horizontaal ${o}px te breed`);
}

/** Lees de som van het scherm en reken het antwoord uit. */
async function solveVisible() {
  const hooked = await page.locator('[data-test-answer]').first().getAttribute('data-test-answer', { timeout: 500 }).catch(() => null);
  if (hooked !== null) return /^\d+$/.test(hooked) ? Number(hooked) : hooked;
  return page.evaluate(() => {
    const el = document.querySelector('.item-top .problem');
    if (!el) return null;
    const parts = [...el.children].map((c) => (c.classList.contains('num') ? Number(c.textContent) : c.classList.contains('answer-box') ? '?' : c.textContent));
    // a × b = ?   of   a × ? = p
    if (parts[2] === '?') return parts[4] / parts[0];
    return parts[0] * parts[2];
  });
}

async function typeNumber(n) {
  for (const d of String(n)) await page.click(/\d/.test(d) ? `.keypad .key:text-is("${d}")` : '.keypad .key-extra');
  await page.click('.keypad .key-ok');
}

async function dragTo(from, to) {
  const a = await from.boundingBox();
  const b = await to.boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + 40);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(a.x + a.width / 2 + ((b.x + b.width / 2 - a.x - a.width / 2) * i) / 6, a.y + 40 + ((b.y + 40 - a.y - 40) * i) / 6);
  await page.mouse.up();
}

let wrongDone = { keypad: 0, flight: 0, choice: 0, smiley: 0 };

async function playFlight() {
  const mode = (await page.locator('.flower-label-sum').count()) > 0 ? 'erbij' : 'bijen';
  await shot(mode === 'erbij' ? 'erbij-variant' : 'bijenvlucht');
  for (let guard = 0; guard < 12; guard++) {
    const bees = page.locator('.flybee:not(.flybee-landed)');
    if ((await bees.count()) === 0) break;
    const bee = bees.first();
    const label = await bee.getAttribute('aria-label');
    let flower;
    if (mode === 'bijen') {
      const m = label.match(/: (\d+) × (\d+)/);
      const ans = Number(m[1]) * Number(m[2]);
      if (wrongDone.flight < 2) {
        // Bewust een foute bloem, om de hint (en daarna de uitleg) te zien
        const wrong = page.locator(`.flower-target:not(.flower-done):not([aria-label="vakje ${ans}"])`).first();
        if ((await wrong.count()) > 0) {
          await dragTo(bee, wrong);
          await page.clock.runFor(700);
          wrongDone.flight++;
          await shot(wrongDone.flight === 1 ? 'bijenvlucht-hint' : 'bijenvlucht-uitleg');
          continue;
        }
      }
      flower = page.locator(`.flower-target[aria-label="vakje ${ans}"]`);
    } else {
      const v = Number(label.replace('bij ', ''));
      const labels = await page.locator('.flower-target:not(.flower-done)').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
      const idx = labels.findIndex((l) => {
        const m = l.match(/vakje (\d+) × \? = (\d+)/);
        return m && Number(m[2]) / Number(m[1]) === v;
      });
      flower = page.locator('.flower-target:not(.flower-done)').nth(idx);
    }
    await dragTo(bee, flower);
    await page.clock.runFor(800);
  }
  await page.clock.runFor(1500);
}

async function playSmileys() {
  await shot('smileys');
  for (let guard = 0; guard < 8; guard++) {
    const txt = await page.locator('.smileys-sum-text').textContent().catch(() => null);
    if (!txt) break;
    const m = txt.match(/(\d+|…) × (\d+|…) = (\d+|…)/);
    if (!m) break;
    const [a, b, c] = [m[1], m[2], m[3]];
    const ans = c === '…' ? Number(a) * Number(b) : a === '…' ? Number(c) / Number(b) : Number(c) / Number(a);
    if (wrongDone.smiley < 2) {
      const wrong = page.locator(`.smiley-btn:not(.is-gone):not([aria-label="smiley ${ans}"])`).first();
      if (await wrong.count()) {
        await wrong.click({ force: true });
        wrongDone.smiley++;
        await page.clock.runFor(400);
        await shot(wrongDone.smiley === 1 ? 'smileys-hint' : 'smileys-uitleg');
      }
    }
    const target = page.locator(`.smiley-btn:not(.is-gone)[aria-label="smiley ${ans}"]`);
    if (!(await target.count())) {
      await page.clock.runFor(1500);
      if (!(await page.locator('.smileys').count())) break;
      continue;
    }
    await target.first().click({ force: true });
    await page.clock.runFor(1800);
    if (!(await page.locator('.smileys').count())) break;
  }
  await page.clock.runFor(1500);
}

async function playItem() {
  if (await page.locator('.smileys').count()) return playSmileys();
  if (await page.locator('.flight').count()) return playFlight();
  if (await page.locator('.honeycomb, .sign-choices').count()) {
    await shot('kiezen-honingraat');
    const ans = String(await solveVisible());
    const btns = '.hex-btn, .sign-btn';
    if (wrongDone.choice < 1) {
      wrongDone.choice++;
      const wrong = page.locator(btns).and(page.locator(`:not([data-value="${ans}"])`)).first();
      await wrong.click();
      await page.clock.runFor(300);
      await shot('kiezen-hint');
    }
    await page.locator(`.hex-btn[data-value="${ans}"], .sign-btn[data-value="${ans}"]`).first().click();
    await page.clock.runFor(1300);
    return;
  }
  if (await page.locator('.keypad').count()) {
    await shot('som-toetsen');
    const ans = await solveVisible();
    if (wrongDone.keypad < 2) {
      // Twee keer fout: eerst hint, dan visuele uitleg
      wrongDone.keypad += 2;
      await typeNumber(typeof ans === 'number' ? ans + 1 : 9);
      await page.clock.runFor(400);
      await shot('som-hint');
      await typeNumber(typeof ans === 'number' ? ans + 2 : 8);
      await page.clock.runFor(400);
      await shot('som-uitleg');
    }
    await typeNumber(ans);
    await page.clock.runFor(1300);
    await shot('som-goed-volgende');
  }
}

async function playLesson() {
  await shot('uitleg-1-concreet');
  while (await page.locator('button:has-text("Nog een bloem erbij")').count()) {
    await page.click('button:has-text("Nog een bloem erbij")');
    await page.clock.runFor(200);
  }
  await shot('uitleg-1-concreet-vol');
  await page.click('button:has-text("Verder")');
  await page.click('button[aria-label="Eén rij meer"]');
  await page.clock.runFor(500);
  await shot('uitleg-2-schematisch');
  await page.click('button:has-text("Verder")');
  for (let i = 0; i < 3; i++) {
    if (i === 0) await shot('uitleg-3-abstract');
    const ans = await solveVisible();
    await typeNumber(ans);
    await page.clock.runFor(1300);
  }
}

async function runSession() {
  await page.click('button:has-text("Start je sessie")');
  await shot('sessie-intro');
  await page.click('button:has-text("Beginnen")');
  for (let step = 0; step < 400; step++) {
    if (await page.locator('.lesson-steps').count()) {
      await playLesson();
      continue;
    }
    if (await page.locator('button:has-text("Verder")').count()) {
      await shot('weet-je-nog');
      await page.click('button:has-text("Verder")');
      continue;
    }
    if (await page.locator('button:has-text("Duidelijk")').count()) {
      await shot('mini-les-zoemtip');
      await page.click('button:has-text("Duidelijk")');
      continue;
    }
    if (await page.locator('.celebrate').count()) {
      await shot('geslaagd');
      await page.click('.celebrate button:has-text("Verder")');
      continue;
    }
    if (await page.locator('button:has-text("Door naar je spelletje")').count()) {
      await shot('sessie-samenvatting');
      await page.click('button:has-text("Door naar je spelletje")');
      // Beloning: echt spelletje, dan de tijd laten verstrijken
      await shot('spel-intro');
      await page.click('button:has-text("Spelen")');
      await page.clock.runFor(500);
      const area = await page.locator('.game-area').boundingBox();
      for (let k = 0; k < 8; k++) {
        const start = page.locator('.game-start button');
        if (await start.count()) await start.click();
        else await page.mouse.click(area.x + area.width / 2, area.y + area.height / 2);
        await page.clock.runFor(400);
      }
      await shot('spel-spelen');
      // Laat de beloningstijd verstrijken; blijf af en toe tikken (anders volgt na 2 min de stilte-pauze)
      for (let k = 0; k < 16 && !(await page.locator('.game-end').count()); k++) {
        await page.clock.runFor(30_000);
        if (await page.locator('.overlay button:has-text("Verder")').count()) await page.click('.overlay button:has-text("Verder")');
        if (await page.locator('.game-area').count()) await page.mouse.click(area.x + area.width / 2, area.y + area.height * 0.7);
        if (k === 9) await shot('spel-tijd-om');
      }
      await page.locator('.game-end').waitFor();
      await page.click('button:has-text("Bewaar in mijn spelletjesdoos")');
      await page.clock.runFor(300);
      await shot('spel-einde');
      await page.click('button:has-text("Klaar voor vandaag")');
      await shot('sessie-klaar');
      await page.click('button:has-text("Naar huis")');
      return;
    }
    if (step === 12) {
      await page.click('button[aria-label="Pauze"]');
      await shot('pauze');
      await page.click('.overlay button:has-text("Verder")');
    }
    await playItem();
    // tijd laten lopen (actief), zodat de onderdelen opschuiven
    await page.clock.runFor(45_000);
    await checkOverflow(`sessie stap ${step}`);
  }
  await page.screenshot({ path: `${OUT}vast.png` });
  throw new Error('Sessie liep niet af');
}

async function main() {
  const browser = await chromium.launch();
  for (const [name, viewport] of [['liggend', { width: 1180, height: 820 }], ['staand', { width: 820, height: 1180 }]]) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, locale: 'nl-NL' });
    page = await ctx.newPage();
    page.on('console', (m) => m.type() === 'error' && errors.push(`[${name}] console: ${m.text()}`));
    page.on('pageerror', (e) => errors.push(`[${name}] pageerror: ${e.message}`));
    await page.clock.install({ time: new Date('2026-12-14T16:00:00') });
    await ctx.addInitScript(() => localStorage.setItem('rekenbij-test', '1'));
    await page.goto(BASE);
    await page.clock.runFor(500);
    shots.clear();
    const pfx = (s) => `${name}-${s}`;
    const sh = (s) => shot(pfx(s));

    // Instaptoets
    await page.waitForSelector('text=Start de check');
    await sh('instaptoets-start');
    await page.click('text=Start de check');
    for (let i = 0; i < 4; i++) await typeNumber(await solveVisible());
    await sh('instaptoets-som');
    // T2: één fout → hier beginnen
    await typeNumber((await solveVisible()) + 1);
    await page.clock.runFor(300);
    // Daarna komen de andere domeinen; die laten we allemaal fout gaan
    for (let guard = 0; guard < 80 && !(await page.locator('button:has-text("Naar huis")').count()); guard++) {
      if (await page.locator('.keypad .key-ok').count()) {
        const ok = page.locator('.keypad .key-ok');
        await page.locator('.keypad .key:text-is("1")').click();
        if (await ok.isEnabled()) await ok.click();
      } else {
        const btn = page.locator('.hex-btn, .sign-btn').first();
        if (await btn.count()) await btn.click();
      }
      await page.clock.runFor(400);
    }
    await sh('instaptoets-klaar');
    await page.click('button:has-text("Naar huis")');
    await page.clock.runFor(500);
    await sh('home');
    await checkOverflow('home');

    if (name === 'liggend') {
      wrongDone = { keypad: 0, flight: 0, choice: 0 };
      // eigen shot-wrapper met prefix
      const prev = shot;
      shot = (s, f) => prev(pfx(s), f);
      await runSession();
      shot = prev;
      await page.clock.runFor(500);
      await sh('home-na-sessie');

      // Beloningen
      await page.click('.tile:has-text("Donutbakkerij")');
      await page.click('.topping:has-text("Spikkels")');
      await page.click('.topping:has-text("Sneeuwvlokjes")');
      await sh('donutbakkerij');
      await page.click('button:has-text("In de vitrine")');
      await page.clock.runFor(300);
      await sh('donutbakkerij-vitrine');
      await page.click('button:has-text("Terug")');
      await page.click('.tile:has-text("Bijenverzameling")');
      await sh('bijenverzameling');
      await page.click('button:has-text("Terug")');
      await page.click('.tile:has-text("Badges")');
      await sh('badges');
      await page.click('button:has-text("Terug")');
      await page.click('.tile:has-text("Spelletjesdoos")');
      await sh('spelletjesdoos');
      if (!(await page.locator('.box-slot:not(.is-empty)').count())) throw new Error('Spel niet bewaard in de spelletjesdoos');
      await page.click('button:has-text("Terug")');

      // Ouderportaal
      await page.click('button[aria-label="Voor ouders"]');
      for (let k = 0; k < 2; k++) await typeNumber(1234);
      await page.clock.runFor(500);
      await sh('ouders-overzicht');
      await page.click('.tab:has-text("Bouwstenen")');
      await sh('ouders-bouwstenen');
      await page.click('.tab:has-text("Foutpatronen")');
      await sh('ouders-foutpatronen');
      await page.click('.tab:has-text("Instellingen")');
      await sh('ouders-instellingen');
      await page.click('button:has-text("Bloesemlente")');
      await page.click('button:has-text("Terug")');
      await page.clock.runFor(500);
      await sh('home-thema-maart');
      // Herladen: voortgang moet bewaard zijn (IndexedDB)
      await page.reload();
      await page.clock.runFor(800);
      const persisted = await page.locator('text=Hoi Jolie').count();
      if (!persisted) errors.push('Na herladen niet op het beginscherm: opslag werkt niet?');
      await sh('home-na-herladen');
    } else {
      await page.click('button:has-text("Start je sessie")');
      await page.click('button:has-text("Beginnen")');
      await page.clock.runFor(500);
      const prev = shot;
      shot = (s, f) => prev(pfx(s), f);
      wrongDone = { keypad: 2, flight: 2, choice: 1 };
      for (let i = 0; i < 8; i++) {
        if (await page.locator('.lesson-steps').count()) {
          await playLesson();
          continue;
        }
        await playItem();
        await page.clock.runFor(20_000);
        await checkOverflow(`staand stap ${i}`);
      }
      shot = prev;
    }
    await ctx.close();
  }
  await browser.close();
  if (errors.length) {
    console.log('\n❌ Problemen:\n' + errors.join('\n'));
    process.exit(1);
  }
  console.log('\n✅ Rooktest geslaagd');
}

main().catch(async (e) => {
  console.error(e);
  await page?.screenshot({ path: `${OUT}fout.png` }).catch(() => undefined);
  console.log(errors.join('\n'));
  process.exit(1);
});
