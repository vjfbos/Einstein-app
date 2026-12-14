import { memo, useMemo } from 'react';
import type { Theme } from '../../themes/types';
import { createRng } from '../../lib/rng';

/** Seizoensachtergrond: rustig verloop, zachte heuvels, wat lichtjes en een paar dwarrelende deeltjes. */
export const Background = memo(function Background({ theme }: { theme: Theme }) {
  const particles = useMemo(() => {
    const rng = createRng(theme.id.length * 97);
    const n = theme.particles?.amount ?? 0;
    return Array.from({ length: n }, (_, i) => ({
      left: rng.next() * 100,
      delay: -rng.next() * 22,
      dur: 16 + rng.next() * 14,
      size: 4 + rng.next() * 6,
      drift: (rng.next() - 0.5) * 70,
      color: theme.particles!.colors[i % theme.particles!.colors.length],
      rot: rng.int(0, 360),
    }));
  }, [theme]);

  return (
    <div className="bg" aria-hidden>
      <svg className="bg-hills" viewBox="0 0 1200 240" preserveAspectRatio="none">
        <path d="M0 120 Q220 60 460 110 T900 90 T1200 100 L1200 240 L0 240 Z" fill={theme.hills[0]} />
        <path d="M0 170 Q300 120 620 165 T1200 150 L1200 240 L0 240 Z" fill={theme.hills[1]} />
        {theme.ground === 'sneeuw' && (
          <path d="M0 170 Q300 120 620 165 T1200 150" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" />
        )}
      </svg>
      {theme.lights && <Lights colors={theme.lights} />}
      <div className="particles">
        {particles.map((p, i) => (
          <span
            key={i}
            className={`particle particle-${theme.particles!.kind}`}
            style={
              {
                left: `${p.left}%`,
                width: p.size,
                height: p.size,
                color: p.color,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.dur}s`,
                '--drift': `${p.drift}px`,
                '--rot': `${p.rot}deg`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
});

function Lights({ colors }: { colors: string[] }) {
  const n = 22;
  return (
    <svg className="bg-lights" viewBox="0 0 1200 40" preserveAspectRatio="none">
      <path d="M0 6 Q75 26 150 8 T300 8 T450 8 T600 8 T750 8 T900 8 T1050 8 T1200 6" stroke="#fff" strokeOpacity="0.25" strokeWidth="1.2" fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const x = 20 + i * (1160 / (n - 1));
        const seg = (x % 150) / 150;
        const y = 8 + Math.sin(seg * Math.PI) * 14;
        return (
          <circle key={i} className="light-bulb" style={{ animationDelay: `${(i % 5) * 0.7}s` }} cx={x} cy={y + 4} r="3" fill={colors[i % colors.length]} />
        );
      })}
    </svg>
  );
}
