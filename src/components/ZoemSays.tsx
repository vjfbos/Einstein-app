import type { ReactNode } from 'react';
import { Bee, type Mood } from './art/Bee';
import { useTheme } from '../hooks';

/** Zoem met een tekstballon. */
export function ZoemSays({ mood = 'blij', children, size = 88, side = 'left' }: { mood?: Mood; children: ReactNode; size?: number; side?: 'left' | 'right' }) {
  const theme = useTheme();
  return (
    <div className={`zoem-says zoem-${side}`}>
      <Bee size={size} mood={mood} outfit={theme.beeOutfit} className="zoem-bob" />
      <div className="bubble">{children}</div>
    </div>
  );
}
