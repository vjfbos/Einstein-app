/** Kleine symbolen voor de spelletjes (eigen SVG). */
import { Bee } from '../components/art/Bee';
import { Donut } from '../components/art/Donut';

export type SymbolId = 'bij' | 'donut' | 'bloem' | 'ster' | 'hart' | 'blad' | 'maan' | 'druppel' | 'kroon' | 'sneeuw';

export function GameSymbol({ id, size = 56 }: { id: SymbolId; size?: number }) {
  switch (id) {
    case 'bij':
      return <Bee size={size * 1.1} flap={false} />;
    case 'donut':
      return <Donut size={size} glaze="#E86A8E" toppings={['spikkels']} seed={7} />;
    case 'bloem':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          {Array.from({ length: 6 }, (_, i) => {
            const a = (Math.PI / 3) * i;
            return <ellipse key={i} cx={30 + Math.cos(a) * 13} cy={30 + Math.sin(a) * 13} rx="10" ry="7" transform={`rotate(${(a * 180) / Math.PI} ${30 + Math.cos(a) * 13} ${30 + Math.sin(a) * 13})`} fill="#B9A6F0" />;
          })}
          <circle cx="30" cy="30" r="8" fill="#F2B233" />
        </svg>
      );
    case 'ster':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          <path d="M30 6 L36.5 22 L54 23 L40.5 34 L45 51 L30 41.5 L15 51 L19.5 34 L6 23 L23.5 22 Z" fill="#F2B233" stroke="#C98A0C" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'hart':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          <path d="M30 51 C12 38 6 28 10 18 C14 9 26 9 30 19 C34 9 46 9 50 18 C54 28 48 38 30 51 Z" fill="#E86A8E" />
        </svg>
      );
    case 'blad':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          <path d="M12 48 C10 24 26 10 50 10 C50 34 36 50 12 48 Z" fill="#2FA37A" />
          <path d="M14 46 C24 34 34 24 46 14" stroke="#1D6E51" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'maan':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          <path d="M38 8 A22 22 0 1 0 52 40 A17 17 0 1 1 38 8 Z" fill="#4F5BD5" />
        </svg>
      );
    case 'druppel':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          <path d="M30 6 C38 20 46 28 46 38 A16 16 0 0 1 14 38 C14 28 22 20 30 6 Z" fill="#6FA8DC" />
          <ellipse cx="24" cy="38" rx="3.5" ry="6" fill="#fff" opacity="0.6" />
        </svg>
      );
    case 'kroon':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          <path d="M10 44 L14 18 L24 30 L30 14 L36 30 L46 18 L50 44 Z" fill="#E9894A" stroke="#B8622A" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'sneeuw':
      return (
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden>
          <g stroke="#3B8FD0" strokeWidth="3.5" strokeLinecap="round">
            {[0, 60, 120].map((r) => (
              <g key={r} transform={`rotate(${r} 30 30)`}>
                <path d="M30 8 V52" />
                <path d="M30 16 L24 11 M30 16 L36 11 M30 44 L24 49 M30 44 L36 49" />
              </g>
            ))}
          </g>
        </svg>
      );
  }
}
