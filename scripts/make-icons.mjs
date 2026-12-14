// Maakt de app-iconen (PNG) uit public/favicon.svg met Playwright.
import { createRequire } from 'node:module';
// Playwright is op deze machine globaal geïnstalleerd; lokaal kan ook: npm i -D playwright
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, mkdirSync } from 'node:fs';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
mkdirSync(new URL('../public/icons/', import.meta.url), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const sizes = [
  ['icon-192.png', 192, 0.12],
  ['icon-512.png', 512, 0.12],
  ['icon-512-maskable.png', 512, 0.24],
  ['apple-touch-icon.png', 180, 0.12],
];
for (const [name, size, pad] of sizes) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - pad * 2));
  await page.setContent(`<html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:linear-gradient(180deg,#FFE7A3,#F5B731)">
    <div style="width:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" `)}</div></body></html>`);
  await page.screenshot({ path: new URL(`../public/icons/${name}`, import.meta.url).pathname });
}
await browser.close();
console.log('iconen gemaakt');
