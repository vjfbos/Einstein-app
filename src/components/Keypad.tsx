import { useEffect } from 'react';
import { sfx } from '../audio/sound';

interface Props {
  value: string;
  onChange(v: string): void;
  onSubmit(): void;
  maxLength?: number;
  disabled?: boolean;
}

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3'];

/** Groot eigen cijfertoetsenbord (nooit het iPad-toetsenbord). Werkt ook met een echt toetsenbord. */
export function Keypad({ value, onChange, onSubmit, maxLength = 4, disabled }: Props) {
  const press = (k: string) => {
    if (disabled) return;
    sfx.tap();
    if (k === 'wis') onChange(value.slice(0, -1));
    else if (k === 'ok') {
      if (value.length > 0) onSubmit();
    } else if (value.length < maxLength) onChange(value === '0' ? k : value + k);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('wis');
      else if (e.key === 'Enter') press('ok');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="keypad" role="group" aria-label="Cijfers">
      {KEYS.map((k) => (
        <button key={k} type="button" className="key" onClick={() => press(k)} disabled={disabled}>
          {k}
        </button>
      ))}
      <button type="button" className="key key-wis" onClick={() => press('wis')} disabled={disabled} aria-label="Wissen">
        <svg viewBox="0 0 32 24" width="34" height="26" aria-hidden>
          <path d="M10 2 H29 a2 2 0 0 1 2 2 V20 a2 2 0 0 1 -2 2 H10 L1 12 Z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M15 8 L23 16 M23 8 L15 16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </button>
      <button type="button" className="key" onClick={() => press('0')} disabled={disabled}>
        0
      </button>
      <button type="button" className="key key-ok" onClick={() => press('ok')} disabled={disabled || value.length === 0}>
        Klaar
      </button>
    </div>
  );
}
