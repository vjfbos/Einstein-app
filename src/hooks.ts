import { useEffect, useMemo, useState } from 'react';
import { useApp } from './store/app';
import { computeProgress } from './engine/progress';
import { themeForDate } from './themes';

export function useProgress() {
  const events = useApp((s) => s.events);
  const offset = useApp((s) => s.settings.levelOffset);
  return useMemo(() => computeProgress(events, offset), [events, offset]);
}

export function useTheme() {
  const pinned = useApp((s) => s.settings.pinnedTheme);
  return useMemo(() => themeForDate(new Date(), pinned), [pinned]);
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}
