import { useEffect } from 'react';
import { sfx } from '../audio/sound';

interface Props {
  value: string;
  onChange(v: string): void;
  onSubmit(): void;
  maxLength?: number;
  disabled?: boolean;
  /** Extra toets: komma, breukstreep, "rest" of dubbele punt (tijd). */
  extra?: ',' | '/' | 'r' | ':' | null;
}

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3'];
const EXTRA_LABEL: Record<string, string> = { ',': ',', '/': 'breuk', r: 'rest', ':': ':' };

/** Groot eigen cijfertoetsenbord (nooit het iPad-toetsenbord). Werkt ook met een echt toetsenbord. */
export function Keypad({ value, onChange, onSubmit, maxLength = 4, disabled, extra = null }: Props) {
  const press = (k: string) => {
    if (disabled) return;
    sfx.tap();
    if (k === 'wis') onChange(value.slice(0, -1));
    else if (k === 'ok') {
      if (value.length > 0 && !/[,/r:]$/.test(value)) onSubmit();
    } else if (k === extra) {
      // De extra toets mag één keer, en niet als eerste (behalve een komma: ",5" wordt "0,5")
      if (value.includes(k)) return;
      if (value === '' && k !== ',') return;
      onChange(value === '' ? '0,' : value + k);
    } else if (value.length < maxLength) {
      onChange(value === '0' ? k : value + k); // geen voorloopnul
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('wis');
      else if (e.key === 'Enter') press('ok');
      else if (extra && (e.key === extra || (extra === ',' && e.key === '.') || (extra === 'r' && e.key === ' '))) press(extra);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const wis = (
    <button key="wis" type="button" className="key key-wis" onClick={() => press('wis')} disabled={disabled} aria-label="Wissen">
      <svg viewBox="0 0 32 24" width="34" height="26" aria-hidden>
        <path d="M10 2 H29 a2 2 0 0 1 2 2 V20 a2 2 0 0 1 -2 2 H10 L1 12 Z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M15 8 L23 16 M23 8 L15 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </button>
  );
  const ok = (
    <button key="ok" type="button" className="key key-ok" onClick={() => press('ok')} disabled={disabled || value.length === 0}>
      Klaar
    </button>
  );
  const zero = (
    <button key="0" type="button" className="key" onClick={() => press('0')} disabled={disabled}>0</button>
  );
  const digits = KEYS.map((k) => (
    <button key={k} type="button" className="key" onClick={() => press(k)} disabled={disabled}>{k}</button>
  ));

  if (!extra) {
    return (
      <div className="keypad" role="group" aria-label="Cijfers">
        {digits}
        {wis}
        {zero}
        {ok}
      </div>
    );
  }
  return (
    <div className="keypad keypad-extra" role="group" aria-label="Cijfers">
      {digits}
      {wis}
      {zero}
      <button type="button" className={`key key-extra ${extra === 'r' || extra === '/' ? 'key-word' : ''}`} onClick={() => press(extra)} disabled={disabled || value.includes(extra)} aria-label={extra === 'r' ? 'rest' : extra === '/' ? 'breukstreep' : extra}>
        {extra === '/' ? (
          <span className="key-frac" aria-hidden>
            <span>▢</span>
            <span className="frac-bar" />
            <span>▢</span>
          </span>
        ) : (
          EXTRA_LABEL[extra]
        )}
      </button>
      {ok}
    </div>
  );
}
