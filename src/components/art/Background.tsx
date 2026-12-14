import { memo, useMemo } from 'react';
import type { Theme } from '../../themes/types';
import { createRng } from '../../lib/rng';

/** Seizoensachtergrond: lucht, heuvels, lichtjes en dwarrelende deeltjes. */
export const Background = memo(function Background({ theme }: { theme: Theme }) {
  const particles = useMemo(() => {
    const rng = createRng(theme.id.length * 97);
    const n = theme.particles?.amount ?? 0;
    return Array.from({ length: n }, (_, i) => ({
      left: rng.next() * 100,
      delay: -rng.next() * 18,
      dur: 12 + rng.next() * 12,
      size: 6 + rng.next() * 10,
      drift: (rng.next() - 0.5) * 80,
      color: theme.particles!.colors[i % theme.particles!.colors.length],
      rot: rng.int(0, 360),
    }));
  }, [theme]);

  return (
    <div className="bg" aria-hidden>
      <svg className="bg-hills" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path d="M0 140 Q180 40 380 120 T780 100 T1200 120 L1200 300 L0 300 Z" fill={theme.hills[0]} />
        <path d="M0 210 Q240 130 520 200 T1000 180 T1200 190 L1200 300 L0 300 Z" fill={theme.hills[1]} />
        {theme.ground === 'sneeuw' && (
          <g fill="#fff" opacity="0.9">
            <ellipse cx="160" cy="226" rx="60" ry="8" />
            <ellipse cx="860" cy="212" rx="80" ry="9" />
          </g>
        )}
        {theme.ground === 'heuvels' && (
          <g>
            {[120, 300, 640, 900, 1080].map((x, i) => (
              <g key={x} transform={`translate(${x} ${205 + (i % 2) * 18})`}>
                <circle r="6" fill={['#FF8FB3', '#fff', '#F5B731', '#B79CFF', '#FF9F5A'][i]} />
                <circle r="2.5" fill="#F5B731" />
              </g>
            ))}
          </g>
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
                background: theme.particles!.kind === 'lichtje' ? p.color : undefined,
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
  const n = 18;
  return (
    <svg className="bg-lights" viewBox="0 0 1200 70" preserveAspectRatio="none">
      <path d="M0 10 Q100 50 200 14 T400 14 T600 14 T800 14 T1000 14 T1200 10" stroke="#3B2F5E" strokeWidth="2" fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const x = 30 + i * (1140 / (n - 1));
        const seg = (x % 200) / 200;
        const y = 14 + Math.sin(seg * Math.PI) * 24;
        return (
          <g key={i}>
            <rect x={x - 3} y={y - 2} width="6" height="6" fill="#3B2F5E" />
            <ellipse className="light-bulb" style={{ animationDelay: `${(i % 4) * 0.6}s` }} cx={x} cy={y + 11} rx="6" ry="9" fill={colors[i % colors.length]} />
          </g>
        );
      })}
    </svg>
  );
}
