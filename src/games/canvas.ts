import { useEffect, useRef } from 'react';

export interface Frame {
  ctx: CanvasRenderingContext2D;
  /** Breedte en hoogte in CSS-pixels. */
  w: number;
  h: number;
  /** Seconden sinds het vorige beeld (begrensd). */
  dt: number;
  /** Seconden sinds de start. */
  t: number;
}

export interface CanvasGameHandlers {
  /** Bij de start en bij elke formaatwijziging. */
  resize?(w: number, h: number): void;
  step(f: Frame): void;
  pointer?(type: 'down' | 'move' | 'up', x: number, y: number): void;
}

/**
 * Canvas-spellus: scherp op retina (devicePixelRatio), past zich aan de container aan,
 * stopt als de iPad op slot gaat en geeft aanwijzerposities in CSS-pixels.
 * De handlers staan in een ref, zodat de lus nooit opnieuw hoeft te starten.
 */
export function useCanvasGame(handlers: CanvasGameHandlers, paused = false) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const h = useRef(handlers);
  h.current = handlers;
  const p = useRef(paused);
  p.current = paused;

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let w = 0;
    let hh = 0;
    const fit = () => {
      const r = cv.parentElement!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(200, Math.floor(r.width));
      hh = Math.max(200, Math.floor(r.height));
      cv.width = Math.floor(w * dpr);
      cv.height = Math.floor(hh * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${hh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      h.current.resize?.(w, hh);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv.parentElement!);

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden && !p.current) {
        t += dt;
        h.current.step({ ctx, w, h: hh, dt, t });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const at = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      if (p.current) return;
      cv.setPointerCapture?.(e.pointerId);
      h.current.pointer?.('down', ...at(e));
    };
    const move = (e: PointerEvent) => h.current.pointer?.('move', ...at(e));
    const up = (e: PointerEvent) => h.current.pointer?.('up', ...at(e));
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      cv.removeEventListener('pointerdown', down);
      cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerup', up);
      cv.removeEventListener('pointercancel', up);
    };
  }, []);

  return canvas;
}
