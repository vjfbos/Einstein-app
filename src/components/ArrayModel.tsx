interface Props {
  rows: number;
  cols: number;
  split?: number;
  /** Labels per deel ("5 × 8 = 40"). */
  labels?: boolean;
  cell?: number;
  animate?: boolean;
  highlightRows?: number;
}

/**
 * Rechthoekmodel van honingdruppels: rows groepjes van cols.
 * Met split wordt het model in twee kleuren gesplitst (bijv. 5 × 8 en 2 × 8).
 */
export function ArrayModel({ rows, cols, split, labels = true, cell = 26, animate = true, highlightRows }: Props) {
  const gap = 4;
  const splitGap = split && split < rows ? 14 : 0;
  const w = cols * (cell + gap) - gap;
  const h = rows * (cell + gap) - gap + splitGap;
  const labelW = labels ? 130 : 0;
  const rowY = (r: number) => r * (cell + gap) + (split && r >= split ? splitGap : 0);
  return (
    <svg
      className={`array-model ${animate ? 'array-anim' : ''}`}
      viewBox={`-4 -4 ${w + labelW + 8} ${h + 8}`}
      width={Math.min(560, w + labelW + 8)}
      role="img"
      aria-label={`${rows} rijen van ${cols}`}
    >
      {Array.from({ length: rows }, (_, r) => {
        const second = split !== undefined && r >= split;
        const dim = highlightRows !== undefined && r >= highlightRows;
        return (
          <g key={r} className="array-row" style={{ animationDelay: `${r * 70}ms`, opacity: dim ? 0.25 : 1 }}>
            {Array.from({ length: cols }, (_, c) => (
              <rect
                key={c}
                x={c * (cell + gap)}
                y={rowY(r)}
                width={cell}
                height={cell}
                rx={cell / 2.6}
                fill={second ? 'var(--glazuur)' : 'var(--honing)'}
                stroke="rgba(45,35,70,.15)"
                strokeWidth="1.5"
              />
            ))}
          </g>
        );
      })}
      {labels && split !== undefined && split < rows ? (
        <>
          <text x={w + 12} y={rowY(0) + (split * (cell + gap)) / 2 + 6} className="array-label">
            {split} × {cols} = {split * cols}
          </text>
          <text x={w + 12} y={rowY(split) + ((rows - split) * (cell + gap)) / 2 + 6} className="array-label array-label-2">
            {rows - split} × {cols} = {(rows - split) * cols}
          </text>
        </>
      ) : labels ? (
        <text x={w + 12} y={h / 2 + 6} className="array-label">
          {rows} × {cols} = {rows * cols}
        </text>
      ) : null}
    </svg>
  );
}
