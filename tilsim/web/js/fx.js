// Parçacık motoru ve çizim yardımcıları
export const TAU = Math.PI * 2;
export const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
const glows = new Map();
export function glow(color) {
  let s = glows.get(color); if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 64;
  const c = s.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(.18, color); g.addColorStop(.5, color + '44'); g.addColorStop(1, color + '00');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64); glows.set(color, s); return s;
}
export function dot(c, x, y, r, color, a = 1) { c.globalAlpha = a; c.drawImage(glow(color), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
export function heartPath(c, s) { c.beginPath(); c.moveTo(0, s * .9); c.bezierCurveTo(-s * 1.5, -s * .1, -s * .75, -s * 1.15, 0, -s * .4); c.bezierCurveTo(s * .75, -s * 1.15, s * 1.5, -s * .1, 0, s * .9); }

const SHAPE = {
  spark(c, p, a) { c.strokeStyle = p.c; c.lineWidth = p.r; c.beginPath(); c.moveTo(0, 0); c.lineTo(-p.vx * .045, -p.vy * .045); c.stroke(); },
  heart(c, p) { c.rotate(p.a); c.fillStyle = p.c; heartPath(c, p.r); c.fill(); },
  leaf(c, p) { c.rotate(p.a); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.r, 0); c.quadraticCurveTo(0, -p.r * .9, p.r, 0); c.quadraticCurveTo(0, p.r * .9, -p.r, 0); c.fill(); },
  shard(c, p) { c.rotate(p.a); c.fillStyle = p.c; c.beginPath(); c.moveTo(0, -p.r * 1.5); c.lineTo(p.r * .55, 0); c.lineTo(0, p.r); c.lineTo(-p.r * .55, 0); c.fill(); },
  rock(c, p) { c.rotate(p.a); c.fillStyle = p.c; c.beginPath(); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU, r = p.r * (.75 + .3 * Math.sin(i * 2.7 + p.k)); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.fill(); },
  bubble(c, p) {
    c.strokeStyle = p.c; c.lineWidth = Math.max(1.5, p.r * .07); c.beginPath(); c.arc(0, 0, p.r, 0, TAU); c.stroke();
    c.globalAlpha *= .16; c.fillStyle = p.c; c.fill(); c.globalAlpha *= 5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, p.r * .72, 3.5, 4.4); c.stroke();
  },
  fly(c, p) { // kelebek
    c.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 2); const w = .25 + .75 * Math.abs(Math.sin(p.t * 13 + p.k)); c.fillStyle = p.c;
    for (const m of [-1, 1]) { c.beginPath(); c.ellipse(m * p.r * .6 * w, -p.r * .3, p.r * .62 * w, p.r * .75, m * .5, 0, TAU); c.ellipse(m * p.r * .45 * w, p.r * .5, p.r * .42 * w, p.r * .5, -m * .4, 0, TAU); c.fill(); }
    c.fillStyle = '#10201f'; c.fillRect(-p.r * .07, -p.r * .6, p.r * .14, p.r * 1.3);
  },
  note(c, p) { c.rotate(Math.sin(p.t * 4 + p.k) * .3); c.fillStyle = c.strokeStyle = p.c; c.lineWidth = p.r * .2; c.beginPath(); c.ellipse(0, 0, p.r * .5, p.r * .36, -.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(p.r * .42, 0); c.lineTo(p.r * .42, -p.r * 1.6); c.lineTo(p.r * 1.05, -p.r * 1.2); c.stroke(); },
};

export class Particles {
  constructor() { this.a = []; this.max = 700; }
  add(x, y, o) {
    if (this.a.length >= this.max) return;
    const v = o.v ?? 0, q = o.q ?? R(TAU);
    this.a.push({ x, y, vx: Math.cos(q) * v + (o.vx || 0), vy: Math.sin(q) * v + (o.vy || 0), r: o.r || 6, c: o.c || '#ffffff', l: o.l || 1, t: 0, g: o.g || 0, drag: o.drag || 0, a: o.a ?? R(TAU), va: o.va || 0, k: R(9), kind: o.kind || 'glow', to: o.to, wob: o.wob || 0, back: o.back });
  }
  burst(n, x, y, f) { for (let i = 0; i < n; i++) this.add(x, y, f(i)); }
  step(dt) {
    let n = 0;
    for (const p of this.a) {
      p.t += dt; if (p.t >= p.l) continue;
      if (p.to) { // hedefe çekilme, hafif dönerek
        const dx = p.to.x - p.x, dy = p.to.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < p.to.r) continue;
        const f = p.to.f; p.vx += (dx / d * f - dy / d * f * .45) * dt; p.vy += (dy / d * f + dx / d * f * .45) * dt;
      }
      p.vy += p.g * dt; const k = Math.max(0, 1 - p.drag * dt); p.vx *= k; p.vy *= k;
      if (p.wob) { p.vx += Math.sin(p.t * 5 + p.k) * p.wob * dt; p.vy += Math.cos(p.t * 4 + p.k * 2) * p.wob * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; this.a[n++] = p;
    }
    this.a.length = n;
  }
  draw(c) {
    for (const p of this.a) {
      const u = p.t / p.l, al = Math.min(1, u * 8, (1 - u) * 2.2);
      if (p.kind === 'glow') { c.globalCompositeOperation = 'lighter'; dot(c, p.x, p.y, p.r * (1 - u * .5) * 2, p.c, al); continue; }
      c.globalCompositeOperation = p.kind === 'spark' ? 'lighter' : 'source-over';
      c.save(); c.translate(p.x, p.y); c.globalAlpha = al; SHAPE[p.kind](c, p); c.restore();
    }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
}

// Kırıklı şimşek çizgisi
export function bolt(c, x0, y0, x1, y1, color, w, fork = .35) {
  const n = 11, L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, pts = [[x0, y0]];
  for (let i = 1; i < n; i++) { const k = i / n, j = R(-.09, .09) * L; pts.push([x0 + (x1 - x0) * k + nx * j, y0 + (y1 - y0) * k + ny * j]); }
  pts.push([x1, y1]);
  c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
  for (const [lw, col, a] of [[w * 4, color, .3], [w, '#ffffff', 1]]) {
    c.lineWidth = lw; c.strokeStyle = col; c.globalAlpha = a; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke();
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (fork && Math.random() < .8) { const p = pts[3 + (R(5) | 0)], q = Math.atan2(y1 - y0, x1 - x0) + R(-.9, .9); bolt(c, p[0], p[1], p[0] + Math.cos(q) * L * fork, p[1] + Math.sin(q) * L * fork, color, w * .5, 0); }
}
