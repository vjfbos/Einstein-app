/** Tekenhulpjes voor de canvas-spelletjes. Alles eigen vormen, in de huisstijl. */
export const C = {
  honing: '#F2B233',
  honingL: '#FCEFCF',
  honingD: '#C98A0C',
  inkt: '#1F2433',
  munt: '#2FA37A',
  glazuur: '#E86A8E',
  lucht: '#6FA8DC',
  paars: '#7B6CF0',
  abrikoos: '#E9894A',
  wit: '#FFFFFF',
  wesp: '#F7D23E',
};

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function hexPath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, flat = false) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + (flat ? 0 : -Math.PI / 2);
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** De bij: lijf met strepen, donker kopje, vleugels die klapperen. s = lijflengte. */
export function drawBee(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, opts: { angle?: number; flip?: boolean; body?: string; head?: string } = {}) {
  const body = opts.body ?? C.honing;
  const head = opts.head ?? C.inkt;
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.flip) ctx.scale(-1, 1);
  const k = s / 70;
  ctx.scale(k, k);
  // vleugels
  const flap = 0.75 + 0.25 * Math.sin(t * 40);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeStyle = 'rgba(31,36,51,0.25)';
  ctx.lineWidth = 1.5;
  ctx.save();
  ctx.scale(1, flap);
  ctx.beginPath();
  ctx.ellipse(-6, -24, 11, 17, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(9, -25, 9, 15, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // angel
  ctx.fillStyle = C.inkt;
  ctx.beginPath();
  ctx.moveTo(-34, -3);
  ctx.lineTo(-43, 0);
  ctx.lineTo(-34, 3);
  ctx.fill();
  // lijf
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = head;
  ctx.fillRect(-20, -30, 8, 60);
  ctx.fillRect(-5, -30, 8, 60);
  ctx.restore();
  // kopje
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.arc(34, -4, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(31, -7, 1.8, 0, Math.PI * 2);
  ctx.arc(40, -7, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(31, 1);
  ctx.quadraticCurveTo(35.5, 5, 40, 1);
  ctx.stroke();
  ctx.restore();
}

/** Een wesp: smaller, geel-zwart met een boze wenkbrauw. */
export function drawWasp(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const k = s / 70;
  ctx.scale(k, k);
  const flap = 0.7 + 0.3 * Math.sin(t * 46);
  ctx.save();
  ctx.scale(1, flap);
  ctx.fillStyle = 'rgba(220,235,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-2, -22, 9, 16, -0.3, 0, Math.PI * 2);
  ctx.ellipse(10, -22, 8, 14, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-4, 0, 30, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = C.wesp;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#111';
  for (let i = -28; i < 20; i += 12) ctx.fillRect(i, -20, 6, 40);
  ctx.restore();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.moveTo(-33, -3);
  ctx.lineTo(-46, 0);
  ctx.lineTo(-33, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30, -2, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(27, -8);
  ctx.lineTo(34, -5);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(32, -1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Honingdruppel. */
export function drawDrop(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color = C.honing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.5);
  ctx.bezierCurveTo(r * 0.9, -r * 0.4, r, 0, r, r * 0.2);
  ctx.arc(0, r * 0.2, r, 0, Math.PI);
  ctx.bezierCurveTo(-r, 0, -r * 0.9, -r * 0.4, 0, -r * 1.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.05, r * 0.18, r * 0.32, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFlower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, center = C.honing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = petal;
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.42, r * 0.3, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Kleine deeltjes bij een vangst of botsing. */
export interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; r: number }

export function burst(list: Particle[], x: number, y: number, color: string, n = 10, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.6 + Math.random() * 0.3, color, r: 2 + Math.random() * 3 });
  }
}

export function stepParticles(ctx: CanvasRenderingContext2D, list: Particle[], dt: number) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.vy += 300 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Zwevend tekstje ("+1"). */
export interface Floater { x: number; y: number; text: string; life: number; color: string }

export function stepFloaters(ctx: CanvasRenderingContext2D, list: Floater[], dt: number) {
  ctx.font = '700 22px "Figtree Variable", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let i = list.length - 1; i >= 0; i--) {
    const f = list[i];
    f.life -= dt;
    if (f.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    f.y -= 50 * dt;
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

/** Score en levens linksboven/rechtsboven in het speelveld. */
export function drawHud(ctx: CanvasRenderingContext2D, w: number, score: number, lives?: number, maxLives = 3, dark = false) {
  ctx.font = '800 30px "Figtree Variable", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = dark ? C.inkt : '#fff';
  ctx.fillText(String(score), 20, 44);
  if (lives !== undefined) {
    for (let i = 0; i < maxLives; i++) {
      hexPath(ctx, w - 28 - i * 30, 32, 11);
      ctx.fillStyle = i < lives ? C.honing : dark ? 'rgba(31,36,51,0.15)' : 'rgba(255,255,255,0.2)';
      ctx.fill();
    }
  }
}

/** Grote tekst midden in beeld ("Tik om te starten"). */
export function drawCenterText(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, sub?: string, dark = false) {
  ctx.textAlign = 'center';
  ctx.fillStyle = dark ? C.inkt : '#fff';
  ctx.font = '800 34px "Figtree Variable", system-ui, sans-serif';
  ctx.fillText(text, w / 2, h / 2);
  if (sub) {
    ctx.font = '500 19px "Figtree Variable", system-ui, sans-serif';
    ctx.globalAlpha = 0.8;
    ctx.fillText(sub, w / 2, h / 2 + 34);
    ctx.globalAlpha = 1;
  }
}

export function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
