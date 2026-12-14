import { useRef } from 'react';
import { createRng } from '../lib/rng';
import { sfx } from '../audio/sound';
import type { GameProps } from './types';
import { useCanvasGame } from './canvas';
import { sky } from './action1';
import {
  C, burst, clamp, drawBee, drawCenterText, drawDrop, drawFlower, drawHud, drawStar, drawWasp, hexPath, roundRect,
  stepFloaters, stepParticles, type Floater, type Particle,
} from './draw';

/* ───────────── Bijensprint: spring over de distels ───────────── */

interface Obstacle { x: number; kind: 'distel' | 'wesp' | 'druppel'; y: number; done: boolean }

export function Bijensprint({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', y: 0, vy: 0, jumps: 0, obs: [] as Obstacle[],
    dist: 0, bonus: 0, next: 1.2, w: 0, h: 0, parts: [] as Particle[], floats: [] as Floater[], overT: 0, hills: 0,
  });
  const score = () => Math.floor(S.current.dist / 60) + S.current.bonus;
  const jump = () => {
    const s = S.current;
    onActivity();
    if (s.phase === 'over') return;
    if (s.phase === 'ready') s.phase = 'play';
    if (s.jumps < 2) {
      s.vy = -Math.max(520, s.h * 0.95) * (s.jumps === 0 ? 1 : 0.85);
      s.jumps++;
      sfx.jump();
    }
  };
  const ref = useCanvasGame({
    resize(w, h) {
      S.current.w = w;
      S.current.h = h;
    },
    pointer(type) {
      if (type === 'down') jump();
    },
    step({ ctx, w, h, dt, t }) {
      const s = S.current;
      sky(ctx, w, h, '#A9D8F0', '#F3F7EC');
      const ground = h - 70;
      const speed = s.phase === 'play' ? 300 + Math.min(260, s.dist / 40) : 0;
      // heuvels op de achtergrond (parallax)
      s.hills += speed * 0.25 * dt;
      ctx.fillStyle = '#C7E3B5';
      for (let i = -1; i < 4; i++) {
        const x = i * 420 - (s.hills % 420);
        ctx.beginPath();
        ctx.ellipse(x + 200, ground + 20, 260, 120, 0, Math.PI, 0);
        ctx.fill();
      }
      if (s.phase === 'play') {
        s.dist += speed * dt;
        s.next -= dt;
        if (s.next <= 0) {
          const r = s.rng.next();
          const kind: Obstacle['kind'] = r < 0.55 ? 'distel' : r < 0.78 ? 'wesp' : 'druppel';
          const y = kind === 'distel' ? ground : kind === 'wesp' ? ground - 120 - s.rng.next() * 40 : ground - 60 - s.rng.next() * 140;
          s.obs.push({ x: w + 50, kind, y, done: false });
          s.next = 0.75 + s.rng.next() * 0.9 - Math.min(0.3, s.dist / 20000);
        }
        s.vy += h * 2.6 * dt;
        s.y += s.vy * dt;
        if (s.y >= 0) {
          s.y = 0;
          s.vy = 0;
          s.jumps = 0;
        }
        onScore(score());
      }
      const bx = w * 0.22;
      const by = ground - 34 + s.y + (s.phase === 'ready' ? Math.sin(t * 4) * 4 : 0);
      for (let i = s.obs.length - 1; i >= 0; i--) {
        const o = s.obs[i];
        o.x -= speed * dt;
        if (o.x < -60) {
          s.obs.splice(i, 1);
          continue;
        }
        if (o.kind === 'distel') {
          ctx.fillStyle = '#5E9E5A';
          roundRect(ctx, o.x - 5, o.y - 44, 10, 44, 4);
          ctx.fill();
          ctx.fillStyle = '#9A7BD9';
          ctx.beginPath();
          ctx.arc(o.x, o.y - 50, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#7D5FC2';
          ctx.lineWidth = 3;
          for (let k = 0; k < 7; k++) {
            const a = -Math.PI + (Math.PI / 6) * k;
            ctx.beginPath();
            ctx.moveTo(o.x + Math.cos(a) * 12, o.y - 50 + Math.sin(a) * 12);
            ctx.lineTo(o.x + Math.cos(a) * 24, o.y - 50 + Math.sin(a) * 24);
            ctx.stroke();
          }
        } else if (o.kind === 'wesp') drawWasp(ctx, o.x, o.y + Math.sin(t * 5 + o.x) * 6, 50, t, true);
        else if (!o.done) drawDrop(ctx, o.x, o.y, 12);
        if (s.phase === 'play' && !o.done) {
          const hitY = o.kind === 'distel' ? o.y - 40 : o.y;
          const rx = o.kind === 'druppel' ? 34 : 30;
          const ry = o.kind === 'distel' ? 32 : 26;
          if (Math.abs(o.x - bx) < rx && Math.abs(hitY - by) < ry) {
            o.done = true;
            if (o.kind === 'druppel') {
              s.bonus += 5;
              sfx.bonus();
              s.floats.push({ x: o.x, y: o.y - 20, text: '+5', life: 0.8, color: C.inkt });
              burst(s.parts, o.x, o.y, C.honing, 8);
            } else {
              s.phase = 'over';
              sfx.bump();
              burst(s.parts, bx, by, C.honing, 14);
            }
          }
        }
      }
      ctx.fillStyle = '#9CCB8A';
      ctx.fillRect(0, ground, w, h - ground);
      ctx.fillStyle = '#86B874';
      for (let x = -(s.dist % 48); x < w; x += 48) ctx.fillRect(x, ground, 24, 6);
      drawBee(ctx, bx, by, 60, t, { angle: s.phase === 'play' ? clamp(s.vy / 1600, -0.35, 0.35) : 0 });
      stepParticles(ctx, s.parts, dt);
      stepFloaters(ctx, s.floats, dt);
      drawHud(ctx, w, score(), undefined, 3, true);
      if (s.phase === 'ready') drawCenterText(ctx, w, h * 0.4, 'Tik om te springen', 'Twee keer tikken = dubbele sprong', true);
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 0.8 && s.overT - dt <= 0.8) onOver({ score: score(), text: `Je rende ${score()} meter.` });
      }
    },
  }, paused);
  return <div className="game-canvas"><canvas ref={ref} /></div>;
}

/* ───────────── Raattoren: stapel de raten zo hoog mogelijk ───────────── */

interface Slab { x: number; w: number; color: string }

export function Raattoren({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', stack: [] as Slab[], cur: { x: 0, w: 0, color: '' } as Slab, dir: 1,
    speed: 220, cam: 0, w: 0, h: 0, parts: [] as Particle[], floats: [] as Floater[], overT: 0, falling: null as null | { x: number; y: number; w: number; vy: number; color: string },
    perfect: 0, cool: 0,
  });
  const H = 34;
  const colors = [C.honing, '#F5C55A', C.abrikoos, C.glazuur, C.paars, C.lucht, C.munt];
  const ref = useCanvasGame({
    resize(w, h) {
      const s = S.current;
      if (!s.w) {
        const bw = Math.min(260, w * 0.42);
        s.stack = [{ x: (w - bw) / 2, w: bw, color: C.honingD }];
        s.cur = { x: 0, w: bw, color: colors[0] };
      }
      s.w = w;
      s.h = h;
    },
    pointer(type) {
      const s = S.current;
      if (type !== 'down') return;
      onActivity();
      if (s.phase === 'ready') {
        s.phase = 'play';
        s.cur.x = 0;
        s.dir = 1;
        s.cool = 0.45;
        return;
      }
      if (s.phase !== 'play' || s.cool > 0) return;
      s.cool = 0.25;
      const top = s.stack[s.stack.length - 1];
      const left = Math.max(top.x, s.cur.x);
      const right = Math.min(top.x + top.w, s.cur.x + s.cur.w);
      const yTop = s.h - 60 - s.stack.length * H + s.cam;
      if (right - left <= 0) {
        s.falling = { x: s.cur.x, y: yTop, w: s.cur.w, vy: 0, color: s.cur.color };
        s.phase = 'over';
        sfx.bump();
        return;
      }
      let nx = left;
      let nw = right - left;
      if (Math.abs(s.cur.x - top.x) < 6) {
        nx = top.x;
        nw = top.w;
        s.perfect++;
        sfx.bonus();
        burst(s.parts, nx + nw / 2, yTop, '#fff', 14, 200);
        s.floats.push({ x: nx + nw / 2, y: yTop - 10, text: 'Precies!', life: 0.9, color: C.inkt });
      } else {
        sfx.point();
        const cutX = s.cur.x < top.x ? s.cur.x : right;
        s.falling = { x: cutX, y: yTop, w: s.cur.w - nw, vy: 0, color: s.cur.color };
        s.perfect = 0;
      }
      s.stack.push({ x: nx, w: nw, color: s.cur.color });
      onScore(s.stack.length - 1);
      s.speed = Math.min(520, s.speed + 12);
      s.dir = s.rng.next() < 0.5 ? 1 : -1;
      s.cur = { x: s.dir > 0 ? 0 : s.w - nw, w: nw, color: colors[(s.stack.length - 1) % colors.length] };
    },
    step({ ctx, w, h, dt }) {
      const s = S.current;
      const height = s.stack.length;
      sky(ctx, w, h, height > 15 ? '#1F2A4D' : '#9CC9EB', height > 15 ? '#4A5A8C' : '#F2F0E8');
      const want = Math.max(0, height * H - h * 0.55);
      s.cam += (want - s.cam) * Math.min(1, dt * 4);
      const y0 = h - 60 + s.cam;
      ctx.fillStyle = '#9CCB8A';
      ctx.fillRect(0, y0, w, 200);
      s.stack.forEach((b, i) => slab(ctx, b.x, y0 - (i + 1) * H, b.w, H, b.color));
      if (s.phase === 'play') {
        s.cool = Math.max(0, s.cool - dt);
        s.cur.x += s.dir * s.speed * dt;
        if (s.cur.x + s.cur.w > w + 40) s.dir = -1;
        if (s.cur.x < -40) s.dir = 1;
        slab(ctx, s.cur.x, y0 - (height + 1) * H, s.cur.w, H, s.cur.color);
      }
      if (s.falling) {
        s.falling.vy += 1400 * dt;
        s.falling.y += s.falling.vy * dt;
        slab(ctx, s.falling.x, s.falling.y - H + s.cam * 0, s.falling.w, H, s.falling.color);
        if (s.falling.y > h + 200) s.falling = null;
      }
      stepParticles(ctx, s.parts, dt);
      stepFloaters(ctx, s.floats, dt);
      drawHud(ctx, w, height - 1, undefined, 3, height <= 15);
      if (s.phase === 'ready') drawCenterText(ctx, w, h * 0.3, 'Tik om te beginnen', 'Tik daarna om elke raat te laten vallen. Precies erop = hij blijft heel', true);
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 1 && s.overT - dt <= 1) onOver({ score: height - 1, text: `Je toren is ${height - 1} ${height - 1 === 1 ? 'raat' : 'raten'} hoog.` });
      }
    },
  }, paused);
  return <div className="game-canvas"><canvas ref={ref} /></div>;
}

function slab(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  if (w <= 0) return;
  ctx.fillStyle = color;
  roundRect(ctx, x, y + 1, w, h - 2, 6);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let cx = x + 10; cx < x + w; cx += 18) {
    hexPath(ctx, cx, y + h / 2, 6);
    ctx.fill();
  }
  ctx.restore();
}

/* ───────────── Zwermslang: de zwerm groeit met elke bloem ───────────── */

export function Zwermslang({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const COLS = 16;
  const ROWS = 11;
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', body: [{ x: 4, y: 5 }, { x: 3, y: 5 }, { x: 2, y: 5 }],
    dir: { x: 1, y: 0 }, queue: [] as { x: number; y: number }[], food: { x: 10, y: 5 }, acc: 0, score: 0, w: 0, h: 0,
    parts: [] as Particle[], overT: 0, start: null as null | { x: number; y: number }, petal: C.glazuur,
  });
  const turn = (dx: number, dy: number) => {
    const s = S.current;
    onActivity();
    if (s.phase === 'ready') s.phase = 'play';
    const last = s.queue[s.queue.length - 1] ?? s.dir;
    if (last.x === -dx && last.y === -dy) return;
    if (last.x === dx && last.y === dy) return;
    if (s.queue.length < 3) s.queue.push({ x: dx, y: dy });
  };
  const placeFood = () => {
    const s = S.current;
    for (let k = 0; k < 200; k++) {
      const f = { x: s.rng.int(0, COLS - 1), y: s.rng.int(0, ROWS - 1) };
      if (!s.body.some((b) => b.x === f.x && b.y === f.y)) {
        s.food = f;
        s.petal = s.rng.pick([C.glazuur, C.lucht, C.paars, C.abrikoos, '#fff']);
        return;
      }
    }
  };
  const ref = useCanvasGame({
    resize(w, h) {
      S.current.w = w;
      S.current.h = h;
    },
    pointer(type, x, y) {
      const s = S.current;
      if (type === 'down') s.start = { x, y };
      if (type === 'up' && s.start && s.phase === 'ready' && Math.hypot(x - s.start.x, y - s.start.y) <= 24) {
        s.phase = 'play';
        onActivity();
        s.start = null;
        return;
      }
      if (type === 'up' && s.start) {
        const dx = x - s.start.x;
        const dy = y - s.start.y;
        if (Math.hypot(dx, dy) > 24) {
          if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0);
          else turn(0, Math.sign(dy));
        } else {
          // tikken: draai naar de kant waar je tikt (t.o.v. de kop)
          const cell = Math.min(s.w / COLS, (s.h - 20) / ROWS);
          const ox = (s.w - cell * COLS) / 2;
          const oy = (s.h - cell * ROWS) / 2;
          const head = s.body[0];
          const hx = ox + (head.x + 0.5) * cell;
          const hy = oy + (head.y + 0.5) * cell;
          const ddx = x - hx;
          const ddy = y - hy;
          if (S.current.dir.x !== 0) turn(0, Math.sign(ddy) || 1);
          else turn(Math.sign(ddx) || 1, 0);
          void ddx;
        }
        s.start = null;
      }
    },
    step({ ctx, w, h, dt, t }) {
      const s = S.current;
      sky(ctx, w, h, '#DCEFD3', '#F4F1E6');
      const cell = Math.floor(Math.min(w / COLS, (h - 20) / ROWS));
      const ox = (w - cell * COLS) / 2;
      const oy = (h - cell * ROWS) / 2;
      // raster: zachte honingraat
      ctx.fillStyle = 'rgba(31,36,51,0.04)';
      for (let x = 0; x < COLS; x++)
        for (let y = 0; y < ROWS; y++)
          if ((x + y) % 2 === 0) ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      ctx.strokeStyle = 'rgba(31,36,51,0.15)';
      ctx.lineWidth = 2;
      roundRect(ctx, ox - 2, oy - 2, cell * COLS + 4, cell * ROWS + 4, 10);
      ctx.stroke();

      if (s.phase === 'play') {
        s.acc += dt;
        const tick = Math.max(0.085, 0.17 - s.score * 0.004);
        while (s.acc >= tick && s.phase === 'play') {
          s.acc -= tick;
          if (s.queue.length) s.dir = s.queue.shift()!;
          const head = { x: s.body[0].x + s.dir.x, y: s.body[0].y + s.dir.y };
          const hitSelf = s.body.slice(0, -1).some((b) => b.x === head.x && b.y === head.y);
          if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS || hitSelf) {
            s.phase = 'over';
            sfx.bump();
            burst(s.parts, ox + (s.body[0].x + 0.5) * cell, oy + (s.body[0].y + 0.5) * cell, C.honing, 14);
            break;
          }
          s.body.unshift(head);
          if (head.x === s.food.x && head.y === s.food.y) {
            s.score++;
            onScore(s.score);
            sfx.point();
            burst(s.parts, ox + (head.x + 0.5) * cell, oy + (head.y + 0.5) * cell, s.petal, 10);
            placeFood();
          } else s.body.pop();
        }
      }
      drawFlower(ctx, ox + (s.food.x + 0.5) * cell, oy + (s.food.y + 0.5) * cell, cell * 0.42 + Math.sin(t * 5) * 1.5, s.petal);
      for (let i = s.body.length - 1; i >= 0; i--) {
        const b = s.body[i];
        const px = ox + (b.x + 0.5) * cell;
        const py = oy + (b.y + 0.5) * cell;
        const d = i === 0 ? s.dir : { x: s.body[i - 1].x - b.x, y: s.body[i - 1].y - b.y };
        const ang = Math.atan2(d.y, d.x);
        const flip = Math.abs(ang) > Math.PI / 2;
        drawBee(ctx, px, py, cell * (i === 0 ? 0.95 : 0.78), t + i * 0.1, { angle: flip ? ang + Math.PI : ang, flip, body: i === 0 ? C.honing : '#F5C55A' });
      }
      stepParticles(ctx, s.parts, dt);
      drawHud(ctx, w, s.score, undefined, 3, true);
      if (s.phase === 'ready') drawCenterText(ctx, w, h * 0.3, 'Veeg om te sturen', 'Of tik naast de kop van de zwerm', true);
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 0.8 && s.overT - dt <= 0.8) onOver({ score: s.score, text: `Je zwerm groeide met ${s.score} ${s.score === 1 ? 'bij' : 'bijen'}.` });
      }
    },
  }, paused);
  return (
    <div className="game-canvas">
      <canvas ref={ref} />
      <div className="dpad" aria-label="Richting">
        <button type="button" aria-label="Omhoog" onPointerDown={() => turn(0, -1)}>▲</button>
        <button type="button" aria-label="Links" onPointerDown={() => turn(-1, 0)}>◀</button>
        <button type="button" aria-label="Rechts" onPointerDown={() => turn(1, 0)}>▶</button>
        <button type="button" aria-label="Omlaag" onPointerDown={() => turn(0, 1)}>▼</button>
      </div>
    </div>
  );
}

/* ───────────── Bellenblazer: prik de bellen met bijen, niet die met wespen ───────────── */

interface Bubble { x: number; y: number; r: number; vy: number; kind: 'bij' | 'goud' | 'wesp'; wob: number; popped: number }

export function Bellenblazer({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const ROUND = 45;
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', bubbles: [] as Bubble[], spawn: 0, time: 0, score: 0, combo: 0,
    w: 0, h: 0, parts: [] as Particle[], floats: [] as Floater[], overT: 0,
  });
  const ref = useCanvasGame({
    resize(w, h) {
      S.current.w = w;
      S.current.h = h;
    },
    pointer(type, x, y) {
      const s = S.current;
      if (type !== 'down') return;
      onActivity();
      if (s.phase === 'ready') {
        s.phase = 'play';
        return;
      }
      if (s.phase !== 'play') return;
      for (let i = s.bubbles.length - 1; i >= 0; i--) {
        const b = s.bubbles[i];
        if (b.popped) continue;
        const bx = b.x + Math.sin(s.time * 2 + b.wob) * 14;
        if (Math.hypot(x - bx, y - b.y) < b.r + 10) {
          b.popped = 0.25;
          if (b.kind === 'wesp') {
            s.score = Math.max(0, s.score - 3);
            s.combo = 0;
            sfx.bump();
            s.floats.push({ x: bx, y: b.y, text: '−3', life: 0.9, color: '#B0352A' });
          } else {
            s.combo++;
            const pts = (b.kind === 'goud' ? 3 : 1) + (s.combo >= 5 ? 1 : 0);
            s.score += pts;
            if (b.kind === 'goud') sfx.bonus();
            else sfx.plop();
            s.floats.push({ x: bx, y: b.y, text: `+${pts}`, life: 0.8, color: C.inkt });
            burst(s.parts, bx, b.y, '#fff', 10, 140);
          }
          onScore(s.score);
          return;
        }
      }
      s.combo = 0;
    },
    step({ ctx, w, h, dt, t }) {
      const s = S.current;
      sky(ctx, w, h, '#C8E6F7', '#F7EFF6');
      if (s.phase === 'play') {
        s.time += dt;
        s.spawn -= dt;
        if (s.spawn <= 0) {
          s.spawn = Math.max(0.28, 0.75 - s.time / 70);
          const r = s.rng.next();
          const kind: Bubble['kind'] = r < 0.22 ? 'wesp' : r > 0.93 ? 'goud' : 'bij';
          s.bubbles.push({ x: 50 + s.rng.next() * (w - 100), y: h + 50, r: 34 + s.rng.next() * 12, vy: 90 + s.rng.next() * 60 + s.time * 2.2, kind, wob: s.rng.next() * 6, popped: 0 });
        }
        if (s.time >= ROUND) {
          s.phase = 'over';
          s.overT = 0;
        }
      }
      for (let i = s.bubbles.length - 1; i >= 0; i--) {
        const b = s.bubbles[i];
        if (s.phase === 'play') b.y -= b.vy * dt;
        const bx = b.x + Math.sin(s.time * 2 + b.wob) * 14;
        if (b.popped) {
          b.popped -= dt;
          ctx.strokeStyle = `rgba(255,255,255,${b.popped * 4})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bx, b.y, b.r * (1.6 - b.popped * 2.4), 0, Math.PI * 2);
          ctx.stroke();
          if (b.popped <= 0) s.bubbles.splice(i, 1);
          continue;
        }
        if (b.y < -60) {
          s.bubbles.splice(i, 1);
          continue;
        }
        if (b.kind === 'wesp') drawWasp(ctx, bx, b.y, b.r * 1.3, t);
        else if (b.kind === 'goud') drawStar(ctx, bx, b.y, b.r * 0.6, '#FFC93C');
        else drawBee(ctx, bx, b.y, b.r * 1.3, t);
        const g = ctx.createRadialGradient(bx - b.r * 0.4, b.y - b.r * 0.4, b.r * 0.1, bx, b.y, b.r);
        g.addColorStop(0, 'rgba(255,255,255,0.55)');
        g.addColorStop(0.7, 'rgba(255,255,255,0.08)');
        g.addColorStop(1, 'rgba(160,200,255,0.35)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      stepParticles(ctx, s.parts, dt);
      stepFloaters(ctx, s.floats, dt);
      drawHud(ctx, w, s.score, undefined, 3, true);
      // tijdbalk
      const left = Math.max(0, 1 - s.time / ROUND);
      ctx.fillStyle = 'rgba(31,36,51,0.12)';
      roundRect(ctx, w / 2 - 120, 24, 240, 10, 5);
      ctx.fill();
      ctx.fillStyle = C.honing;
      roundRect(ctx, w / 2 - 120, 24, 240 * left, 10, 5);
      ctx.fill();
      if (s.combo >= 5) {
        ctx.font = '700 18px "Figtree Variable", system-ui';
        ctx.textAlign = 'right';
        ctx.fillStyle = C.inkt;
        ctx.fillText(`Reeks ${s.combo}`, w - 20, 40);
      }
      if (s.phase === 'ready') drawCenterText(ctx, w, h * 0.45, 'Tik om te beginnen', 'Prik de bellen met een bij of ster. Laat de wespen zweven!', true);
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 0.4 && s.overT - dt <= 0.4) onOver({ score: s.score, text: `Je prikte ${s.score} punten bij elkaar.` });
      }
    },
  }, paused);
  return <div className="game-canvas"><canvas ref={ref} /></div>;
}

/* ───────────── Wespenwals: verzamel stuifmeel, ontwijk de wespen ───────────── */

interface Wasp { x: number; y: number; vx: number; vy: number }

export function Wespenwals({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', x: 0, y: 0, tx: 0, ty: 0, wasps: [] as Wasp[], pollen: { x: 0, y: 0 },
    spawn: 2, time: 0, score: 0, w: 0, h: 0, parts: [] as Particle[], floats: [] as Floater[], overT: 0, flip: false,
  });
  const placePollen = () => {
    const s = S.current;
    for (let k = 0; k < 20; k++) {
      const p = { x: 60 + s.rng.next() * (s.w - 120), y: 80 + s.rng.next() * (s.h - 140) };
      if (Math.hypot(p.x - s.x, p.y - s.y) > 160) {
        s.pollen = p;
        return;
      }
    }
  };
  const ref = useCanvasGame({
    resize(w, h) {
      const s = S.current;
      if (!s.w) {
        s.x = s.tx = w / 2;
        s.y = s.ty = h / 2;
        s.w = w;
        s.h = h;
        placePollen();
      }
      s.w = w;
      s.h = h;
    },
    pointer(type, x, y) {
      const s = S.current;
      onActivity();
      if (type === 'down' && s.phase === 'ready') s.phase = 'play';
      if (type !== 'up') {
        s.tx = x;
        s.ty = y - 50; // bij boven je vinger, zodat je hem ziet
      }
    },
    step({ ctx, w, h, dt, t }) {
      const s = S.current;
      sky(ctx, w, h, '#FCE7C8', '#F3EBDD');
      ctx.fillStyle = 'rgba(31,36,51,0.04)';
      for (let x = 30; x < w; x += 60) for (let y = 30; y < h; y += 52) {
        hexPath(ctx, x + ((y / 52) % 2 ? 30 : 0), y, 24);
        ctx.fill();
      }
      const px = s.x;
      s.x += (clamp(s.tx, 30, w - 30) - s.x) * Math.min(1, dt * 10);
      s.y += (clamp(s.ty, 30, h - 30) - s.y) * Math.min(1, dt * 10);
      if (Math.abs(s.x - px) > 0.5) s.flip = s.x < px;
      if (s.phase === 'play') {
        s.time += dt;
        s.spawn -= dt;
        if (s.spawn <= 0) {
          s.spawn = Math.max(0.7, 2.2 - s.time / 25);
          const side = s.rng.int(0, 3);
          const sp = 120 + s.time * 3 + s.rng.next() * 60;
          const start = side === 0 ? { x: -40, y: s.rng.next() * h } : side === 1 ? { x: w + 40, y: s.rng.next() * h } : side === 2 ? { x: s.rng.next() * w, y: -40 } : { x: s.rng.next() * w, y: h + 40 };
          const a = Math.atan2(s.y - start.y, s.x - start.x) + (s.rng.next() - 0.5) * 0.5;
          s.wasps.push({ ...start, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
        }
        if (Math.hypot(s.x - s.pollen.x, s.y - s.pollen.y) < 40) {
          s.score++;
          onScore(s.score);
          sfx.point();
          burst(s.parts, s.pollen.x, s.pollen.y, C.honing, 10);
          s.floats.push({ x: s.pollen.x, y: s.pollen.y - 20, text: '+1', life: 0.7, color: C.inkt });
          placePollen();
        }
      }
      drawFlower(ctx, s.pollen.x, s.pollen.y, 22 + Math.sin(t * 4) * 2, C.glazuur);
      for (let i = s.wasps.length - 1; i >= 0; i--) {
        const wp = s.wasps[i];
        if (s.phase === 'play') {
          wp.x += wp.vx * dt;
          wp.y += wp.vy * dt;
        }
        if (wp.x < -80 || wp.x > w + 80 || wp.y < -80 || wp.y > h + 80) {
          s.wasps.splice(i, 1);
          continue;
        }
        drawWasp(ctx, wp.x, wp.y, 46, t, wp.vx < 0);
        if (s.phase === 'play' && Math.hypot(wp.x - s.x, wp.y - s.y) < 34) {
          s.phase = 'over';
          sfx.bump();
          burst(s.parts, s.x, s.y, C.honing, 16);
        }
      }
      if (s.phase !== 'over' || s.overT < 0.15) drawBee(ctx, s.x, s.y, 54, t, { flip: s.flip });
      stepParticles(ctx, s.parts, dt);
      stepFloaters(ctx, s.floats, dt);
      drawHud(ctx, w, s.score, undefined, 3, true);
      if (s.phase === 'ready') drawCenterText(ctx, w, h * 0.3, 'Sleep de bij met je vinger', 'Pak de bloemen, ontwijk de wespen', true);
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 0.9 && s.overT - dt <= 0.9) onOver({ score: s.score, text: `Je verzamelde ${s.score} ${s.score === 1 ? 'bloem' : 'bloemen'}.` });
      }
    },
  }, paused);
  return <div className="game-canvas"><canvas ref={ref} /></div>;
}
