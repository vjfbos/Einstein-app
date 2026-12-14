import { useRef } from 'react';
import { createRng } from '../lib/rng';
import { sfx } from '../audio/sound';
import type { GameProps } from './types';
import { useCanvasGame } from './canvas';
import {
  C, burst, clamp, drawBee, drawCenterText, drawDrop, drawFlower, drawHud, drawWasp, hexPath, roundRect,
  stepFloaters, stepParticles, type Floater, type Particle,
} from './draw';

export function sky(ctx: CanvasRenderingContext2D, w: number, h: number, top: string, bottom: string) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/* ───────────── Honingvangst: vang druppels, ontwijk wespen ───────────── */

interface Faller { x: number; y: number; vy: number; kind: 'drop' | 'goud' | 'wesp'; wob: number }

export function Honingvangst({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', x: 0, tx: 0, w: 0, h: 0,
    items: [] as Faller[], spawn: 0, time: 0, score: 0, lives: 3, parts: [] as Particle[], floats: [] as Floater[], overT: 0, hurt: 0,
  });
  const ref = useCanvasGame({
    resize(w, h) {
      const s = S.current;
      s.w = w;
      s.h = h;
      if (!s.x) s.x = s.tx = w / 2;
    },
    pointer(type, x) {
      const s = S.current;
      onActivity();
      if (type === 'down' && s.phase === 'ready') s.phase = 'play';
      if (type !== 'up') s.tx = x;
    },
    step({ ctx, w, h, dt, t }) {
      const s = S.current;
      sky(ctx, w, h, '#BFE0F5', '#EAF4E6');
      // heuvel
      ctx.fillStyle = '#9CCB8A';
      ctx.beginPath();
      ctx.ellipse(w / 2, h + 40, w * 0.8, 110, 0, 0, Math.PI * 2);
      ctx.fill();
      const potY = h - 70;
      s.x += (s.tx - s.x) * Math.min(1, dt * 14);
      s.x = clamp(s.x, 50, w - 50);

      if (s.phase === 'play') {
        s.time += dt;
        const rate = 0.85 - Math.min(0.55, s.time / 110);
        s.spawn -= dt;
        if (s.spawn <= 0) {
          s.spawn = rate * (0.6 + s.rng.next() * 0.8);
          const r = s.rng.next();
          const waspChance = Math.min(0.32, 0.12 + s.time / 300);
          const kind: Faller['kind'] = r < waspChance ? 'wesp' : r > 0.94 ? 'goud' : 'drop';
          s.items.push({ x: 40 + s.rng.next() * (w - 80), y: -30, vy: 150 + s.time * 3.2 + s.rng.next() * 60, kind, wob: s.rng.next() * 6 });
        }
      }
      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        it.y += it.vy * dt;
        const ix = it.x + (it.kind === 'wesp' ? Math.sin(t * 3 + it.wob) * 30 : 0);
        if (it.kind === 'wesp') drawWasp(ctx, ix, it.y, 54, t, Math.sin(t * 3 + it.wob + 1.5) < 0);
        else drawDrop(ctx, ix, it.y, it.kind === 'goud' ? 15 : 12, it.kind === 'goud' ? '#FFCF3F' : C.honing);
        if (it.kind === 'goud') {
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ix, it.y, 24 + Math.sin(t * 8) * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (s.phase === 'play' && it.y > potY - 30 && it.y < potY + 10 && Math.abs(ix - s.x) < 52) {
          s.items.splice(i, 1);
          if (it.kind === 'wesp') {
            s.lives--;
            s.hurt = 0.5;
            sfx.bump();
            burst(s.parts, ix, it.y, '#222', 12);
            if (s.lives <= 0) {
              s.phase = 'over';
              s.overT = 0;
            }
          } else {
            const pts = it.kind === 'goud' ? 5 : 1;
            s.score += pts;
            onScore(s.score);
            if (pts > 1) sfx.bonus();
            else sfx.point();
            burst(s.parts, ix, potY - 20, C.honing, 8, 120);
            s.floats.push({ x: ix, y: potY - 40, text: `+${pts}`, life: 0.8, color: C.inkt });
          }
          continue;
        }
        if (it.y > h + 40) s.items.splice(i, 1);
      }
      // honingpot
      ctx.save();
      ctx.translate(s.x, potY);
      if (s.hurt > 0) {
        s.hurt -= dt;
        ctx.translate(Math.sin(t * 60) * 5, 0);
      }
      ctx.fillStyle = '#FBF3E2';
      ctx.strokeStyle = 'rgba(31,36,51,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-44, -26);
      ctx.quadraticCurveTo(-56, 10, -36, 40);
      ctx.lineTo(36, 40);
      ctx.quadraticCurveTo(56, 10, 44, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const fill = Math.min(1, s.score / 80);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = C.honing;
      ctx.fillRect(-60, 40 - 64 * (0.15 + fill * 0.85), 120, 80);
      ctx.restore();
      ctx.fillStyle = C.inkt;
      roundRect(ctx, -48, -36, 96, 13, 5);
      ctx.fill();
      ctx.restore();

      stepParticles(ctx, s.parts, dt);
      stepFloaters(ctx, s.floats, dt);
      drawHud(ctx, w, s.score, s.lives, 3, true);
      if (s.phase === 'ready') drawCenterText(ctx, w, h * 0.8, 'Tik om te starten', 'Schuif de pot heen en weer', true);
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 0.9 && s.overT - dt <= 0.9) onOver({ score: s.score, text: `Je ving ${s.score} honingdruppels.` });
      }
    },
  }, paused);
  return <div className="game-canvas"><canvas ref={ref} /></div>;
}

/* ───────────── Fladderbij: tik om te fladderen door de bloemstelen ───────────── */

interface Gate { x: number; gap: number; size: number; passed: boolean; color: string }

export function Fladderbij({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', y: 0, vy: 0, gates: [] as Gate[], score: 0, dist: 0,
    w: 0, h: 0, parts: [] as Particle[], overT: 0, clouds: [] as { x: number; y: number; s: number }[],
  });
  const flap = () => {
    const s = S.current;
    onActivity();
    if (s.phase === 'over') return;
    if (s.phase === 'ready') s.phase = 'play';
    s.vy = -Math.max(330, s.h * 0.55);
    sfx.jump();
  };
  const ref = useCanvasGame({
    resize(w, h) {
      const s = S.current;
      s.w = w;
      s.h = h;
      if (!s.y) s.y = h * 0.45;
      if (!s.clouds.length) for (let i = 0; i < 5; i++) s.clouds.push({ x: s.rng.next() * w, y: 40 + s.rng.next() * h * 0.4, s: 0.6 + s.rng.next() * 0.8 });
    },
    pointer(type) {
      if (type === 'down') flap();
    },
    step({ ctx, w, h, dt, t }) {
      const s = S.current;
      sky(ctx, w, h, '#FFD9A8', '#FDF1E3');
      const speed = 190 + Math.min(110, s.score * 4);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (const c of s.clouds) {
        if (s.phase !== 'over') c.x -= speed * 0.2 * dt * c.s;
        if (c.x < -120) c.x = w + 60;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 50 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + 30 * c.s, c.y - 10 * c.s, 30 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const ground = h - 40;
      const bx = w * 0.28;
      if (s.phase === 'play') {
        s.vy += h * 1.55 * dt;
        s.y += s.vy * dt;
        s.dist += speed * dt;
        const spacing = Math.max(260, w * 0.36);
        const last = s.gates[s.gates.length - 1];
        if (!last || last.x < w - spacing) {
          const size = Math.max(150, h * (0.34 - Math.min(0.08, s.score * 0.004)));
          const colors = [C.glazuur, C.lucht, C.paars, C.abrikoos, '#fff'];
          s.gates.push({ x: w + 40, gap: 80 + size / 2 + s.rng.next() * (ground - 160 - size), size, passed: false, color: s.rng.pick(colors) });
        }
      } else if (s.phase === 'ready') {
        s.y = h * 0.45 + Math.sin(t * 3) * 10;
      } else {
        s.vy += h * 1.8 * dt;
        s.y = Math.min(ground - 20, s.y + s.vy * dt);
      }
      for (let i = s.gates.length - 1; i >= 0; i--) {
        const g = s.gates[i];
        if (s.phase === 'play') g.x -= speed * dt;
        if (g.x < -80) {
          s.gates.splice(i, 1);
          continue;
        }
        const top = g.gap - g.size / 2;
        const bot = g.gap + g.size / 2;
        ctx.fillStyle = '#5E9E5A';
        roundRect(ctx, g.x - 9, -20, 18, top + 20, 9);
        ctx.fill();
        roundRect(ctx, g.x - 9, bot, 18, ground - bot + 10, 9);
        ctx.fill();
        // blaadjes
        ctx.fillStyle = '#7DBB6E';
        ctx.beginPath();
        ctx.ellipse(g.x + 16, bot + 60, 14, 7, 0.5, 0, Math.PI * 2);
        ctx.ellipse(g.x - 16, top - 70, 14, 7, -0.5, 0, Math.PI * 2);
        ctx.fill();
        drawFlower(ctx, g.x, top - 4, 30, g.color);
        drawFlower(ctx, g.x, bot + 4, 30, g.color);
        if (s.phase === 'play') {
          const inX = Math.abs(g.x - bx) < 9 + 24;
          if (inX && (s.y - 18 < top || s.y + 18 > bot)) {
            s.phase = 'over';
            s.vy = -100;
            sfx.bump();
            burst(s.parts, bx, s.y, C.honing, 12);
          }
          if (!g.passed && g.x < bx) {
            g.passed = true;
            s.score++;
            onScore(s.score);
            sfx.point();
          }
        }
      }
      if (s.phase === 'play' && (s.y > ground - 18 || s.y < -40)) {
        s.phase = 'over';
        sfx.bump();
        burst(s.parts, bx, s.y, C.honing, 12);
      }
      // grond
      ctx.fillStyle = '#9CCB8A';
      ctx.fillRect(0, ground, w, h - ground);
      ctx.fillStyle = '#86B874';
      for (let x = -((s.dist * 1) % 40); x < w; x += 40) ctx.fillRect(x, ground, 20, 6);
      const ang = s.phase === 'ready' ? 0 : clamp(s.vy / 900, -0.5, 1.1);
      drawBee(ctx, bx, s.y, 56, t, { angle: ang });
      stepParticles(ctx, s.parts, dt);
      drawHud(ctx, w, s.score, undefined, 3, true);
      if (s.phase === 'ready') drawCenterText(ctx, w, h * 0.72, 'Tik om te fladderen', 'Vlieg tussen de bloemen door', true);
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 1 && s.overT - dt <= 1) onOver({ score: s.score, text: `Je vloog door ${s.score} ${s.score === 1 ? 'poortje' : 'poortjes'}.` });
      }
    },
  }, paused);
  return <div className="game-canvas"><canvas ref={ref} /></div>;
}

/* ───────────── Raatbreker: kaats de honingbal tegen de raat ───────────── */

interface Brick { x: number; y: number; r: number; hp: number; color: string }

export function Raatbreker({ seed, paused, onScore, onOver, onActivity }: GameProps) {
  const S = useRef({
    rng: createRng(seed), phase: 'ready' as 'ready' | 'play' | 'over', px: 0, tx: 0, bx: 0, by: 0, vx: 0, vy: 0,
    bricks: [] as Brick[], score: 0, lives: 3, wave: 0, w: 0, h: 0, parts: [] as Particle[], overT: 0, stuck: true,
  });
  const build = () => {
    const s = S.current;
    s.wave++;
    s.bricks = [];
    const r = Math.max(22, Math.min(34, s.w / 26));
    const dx = r * Math.sqrt(3);
    const cols = Math.floor((s.w - 40) / dx);
    const rows = Math.min(6, 3 + s.wave);
    const off = (s.w - (cols - 1) * dx) / 2;
    const colors = [C.glazuur, C.abrikoos, C.honing, C.munt, C.lucht, C.paars];
    for (let row = 0; row < rows; row++)
      for (let c = 0; c < cols - (row % 2); c++)
        s.bricks.push({ x: off + c * dx + (row % 2 ? dx / 2 : 0), y: 90 + row * r * 1.5, r: r - 2, hp: row === 0 && s.wave > 1 ? 2 : 1, color: colors[row % colors.length] });
  };
  const ref = useCanvasGame({
    resize(w, h) {
      const s = S.current;
      const first = !s.w;
      s.w = w;
      s.h = h;
      if (first) {
        s.px = s.tx = w / 2;
        build();
      }
    },
    pointer(type, x) {
      const s = S.current;
      onActivity();
      if (type !== 'up') s.tx = x;
      if (type === 'down') {
        if (s.phase === 'ready') s.phase = 'play';
        if (s.stuck && s.phase === 'play') {
          s.stuck = false;
          const sp = Math.max(380, s.h * 0.62) + s.wave * 25;
          s.vx = sp * 0.45 * (s.rng.next() < 0.5 ? -1 : 1);
          s.vy = -sp * 0.9;
        }
      }
    },
    step({ ctx, w, h, dt, t }) {
      const s = S.current;
      sky(ctx, w, h, '#232B4A', '#3A4470');
      const py = h - 50;
      const pw = Math.max(110, w * 0.14);
      s.px += (s.tx - s.px) * Math.min(1, dt * 18);
      s.px = clamp(s.px, pw / 2 + 6, w - pw / 2 - 6);
      if (s.stuck) {
        s.bx = s.px;
        s.by = py - 18;
      } else if (s.phase === 'play') {
        const steps = 3;
        for (let k = 0; k < steps; k++) {
          s.bx += (s.vx * dt) / steps;
          s.by += (s.vy * dt) / steps;
          if (s.bx < 12) { s.bx = 12; s.vx = Math.abs(s.vx); }
          if (s.bx > w - 12) { s.bx = w - 12; s.vx = -Math.abs(s.vx); }
          if (s.by < 12) { s.by = 12; s.vy = Math.abs(s.vy); }
          if (s.vy > 0 && s.by > py - 22 && s.by < py + 6 && Math.abs(s.bx - s.px) < pw / 2 + 10) {
            const rel = (s.bx - s.px) / (pw / 2);
            const sp = Math.hypot(s.vx, s.vy) * 1.01;
            const ang = rel * 1.05;
            s.vx = Math.sin(ang) * sp;
            s.vy = -Math.cos(ang) * sp;
            s.by = py - 22;
            sfx.tap();
          }
          for (let i = s.bricks.length - 1; i >= 0; i--) {
            const b = s.bricks[i];
            const dx = s.bx - b.x;
            const dy = s.by - b.y;
            if (dx * dx + dy * dy < (b.r + 11) ** 2) {
              const d = Math.hypot(dx, dy) || 1;
              const nx = dx / d;
              const ny = dy / d;
              const dot = s.vx * nx + s.vy * ny;
              if (dot < 0) {
                s.vx -= 2 * dot * nx;
                s.vy -= 2 * dot * ny;
              }
              b.hp--;
              if (b.hp <= 0) {
                s.bricks.splice(i, 1);
                s.score += 1;
                onScore(s.score);
                burst(s.parts, b.x, b.y, b.color, 10);
                sfx.point();
              } else sfx.tap();
              break;
            }
          }
        }
        if (s.by > h + 20) {
          s.lives--;
          sfx.bump();
          if (s.lives <= 0) {
            s.phase = 'over';
          } else s.stuck = true;
        }
        if (s.bricks.length === 0) {
          s.score += 10;
          onScore(s.score);
          sfx.fanfare();
          build();
          s.stuck = true;
        }
      }
      for (const b of s.bricks) {
        hexPath(ctx, b.x, b.y, b.r);
        ctx.fillStyle = b.color;
        ctx.fill();
        if (b.hp > 1) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        hexPath(ctx, b.x - b.r * 0.15, b.y - b.r * 0.2, b.r * 0.45);
        ctx.fill();
      }
      // peddel: een staaf honingraat
      ctx.fillStyle = C.honing;
      roundRect(ctx, s.px - pw / 2, py, pw, 16, 8);
      ctx.fill();
      ctx.fillStyle = C.honingD;
      for (let x = s.px - pw / 2 + 12; x < s.px + pw / 2 - 6; x += 16) {
        hexPath(ctx, x, py + 8, 4);
        ctx.fill();
      }
      // bal
      if (s.phase !== 'over') {
        ctx.fillStyle = '#FFE08A';
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(s.bx - 3, s.by - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      stepParticles(ctx, s.parts, dt);
      drawHud(ctx, w, s.score, s.lives);
      if (s.phase === 'ready' || (s.stuck && s.phase === 'play')) drawCenterText(ctx, w, h * 0.62, s.phase === 'ready' ? 'Tik om te starten' : 'Tik om te kaatsen', 'Schuif de raat onder de bal');
      if (s.phase === 'over') {
        s.overT += dt;
        if (s.overT > 0.6 && s.overT - dt <= 0.6) onOver({ score: s.score, text: `Je haalde ${s.score} ${s.score === 1 ? "punt" : "punten"}.` });
      }
      void t;
    },
  }, paused);
  return <div className="game-canvas"><canvas ref={ref} /></div>;
}
