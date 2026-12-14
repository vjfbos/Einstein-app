/** Getallen in woorden, zoals op school: 250.400 = "tweehonderdvijftigduizend vierhonderd". */

const UNITS = ['', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
const TENS = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];

function below100(n: number): string {
  if (n < 20) return UNITS[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (u === 0) return TENS[t];
  const unit = UNITS[u];
  // tweeëntwintig, drieëntwintig: trema als het eerste woord op een e eindigt
  const en = unit.endsWith('e') ? 'ën' : 'en';
  return `${unit}${en}${TENS[t]}`;
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const hs = h === 0 ? '' : h === 1 ? 'honderd' : `${UNITS[h]}honderd`;
  return `${hs}${r ? below100(r) : ''}`;
}

export function numberWords(n: number): string {
  if (n === 0) return 'nul';
  if (n === 1_000_000) return 'een miljoen';
  const th = Math.floor(n / 1000);
  const r = n % 1000;
  const ts = th === 0 ? '' : th === 1 ? 'duizend' : `${below1000(th)}duizend`;
  const rs = r ? below1000(r) : '';
  return [ts, rs].filter(Boolean).join(' ');
}
