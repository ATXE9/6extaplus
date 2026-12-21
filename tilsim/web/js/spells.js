import { TAU, R, pick, dot, bolt } from './fx.js';
// Sürekli büyüler: tick(c, h, t, dt, G, st). Anlık büyüler: once(h, G) ve G.waves içine eklenen çizimler.
// h: {p: 21 nokta, palm, s: avuç boyu, dir}, G: {P: parçacıklar, W, H, waves, now, video}
// two: iki elle tutulan, duo: iki elle yapılan anlık büyü
const TIPS = [4, 8, 12, 16, 20];
const ease = t => 1 - Math.pow(1 - Math.min(1, t), 3);
const emit = (dt, rate) => { const n = dt * rate; return (n | 0) + (Math.random() < n % 1 ? 1 : 0); };

export const SPELLS = {
  open: { n: 'Petek Kalkan', how: 'Avucunu kameraya aç ve tut', c: '#7ef0c5', s: 'shield', tick(c, h, t, dt, G) {
    const k = ease(t / .45), u = h.s * .46, { x, y } = h.palm;
    c.save(); c.translate(x, y - h.s * .3); c.rotate(h.dir + Math.PI / 2); c.lineWidth = Math.max(2, h.s * .025);
    for (let q = -3; q <= 3; q++) for (let r = Math.max(-3, -q - 3); r <= Math.min(3, -q + 3); r++) {
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)), a = Math.min(1, Math.max(0, k * 4.5 - ring));
      if (!a) continue;
      const px = u * 1.732 * (q + r / 2), py = u * 1.5 * r, pulse = .5 + .5 * Math.sin(t * 4 - ring * 1.4 + q);
      c.beginPath(); for (let i = 0; i < 6; i++) { const w = i / 6 * TAU + Math.PI / 6; c.lineTo(px + Math.cos(w) * u * .9 * a, py + Math.sin(w) * u * .9 * a); } c.closePath();
      c.globalAlpha = a * (.08 + .22 * pulse) * (ring ? 1 : .3); c.fillStyle = '#7ef0c5'; c.fill();
      c.globalAlpha = a * (.4 + .5 * pulse); c.strokeStyle = ring === 3 ? '#ffd25e' : '#b9ffe6'; c.stroke();
    }
    c.restore(); c.globalAlpha = 1;
  } },
  fist: { n: 'Kara Çekirdek', how: 'Elini yumruk yap', c: '#ff7657', s: 'dark', tick(c, h, t, dt, G) {
    const { x, y } = h.palm, r = h.s * (.55 + .06 * Math.sin(t * 9)) * ease(t / .5);
    for (let i = emit(dt, 90); i--;) { const q = R(TAU), d = h.s * R(2, 3.6); G.P.add(x + Math.cos(q) * d, y + Math.sin(q) * d, { r: h.s * R(.03, .09), c: pick(['#ff7657', '#ffd25e', '#7ef0c5']), l: 1.6, to: { x, y, r, f: h.s * 16 }, drag: 1.2 }); }
    dot(c, x, y, r * 2.6, '#ff7657', .8); c.fillStyle = '#050a0a'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = '#ffe3b0'; c.lineWidth = h.s * .05; c.beginPath(); c.ellipse(x, y, r * 1.9, r * .4, .4 + Math.sin(t) * .15, -.35, Math.PI + .35); c.stroke();
  } },
  point: { n: 'Işık Kalemi', how: 'İşaret parmağını uzat, havaya çiz', c: '#7ef0c5', s: 'ink', tick(c, h, t, dt, G) {
    const p = h.p[8]; G.ink.push({ x: p.x, y: p.y, t: G.now, id: h.id, w: h.s * .11 });
    dot(c, p.x, p.y, h.s * .45, '#7ef0c5'); if (Math.random() < dt * 30) G.P.add(p.x, p.y, { v: h.s * .5, r: h.s * .04, c: '#ffd25e', l: .8, g: h.s });
  } },
  two: { n: 'İkiz Şimşek', how: 'İşaret ve orta parmağını uzat, ötekileri kapat', c: '#8fd0ff', s: 'zap', tick(c, h, t, dt, G) {
    for (const [b, e] of [[6, 8], [10, 12]]) {
      const a = h.p[b], p = h.p[e], q = Math.atan2(p.y - a.y, p.x - a.x), L = Math.max(G.W, G.H) * .75;
      bolt(c, p.x, p.y, p.x + Math.cos(q) * L, p.y + Math.sin(q) * L, '#8fd0ff', h.s * .05); dot(c, p.x, p.y, h.s * .5, '#8fd0ff');
      if (Math.random() < dt * 40) G.P.add(p.x, p.y, { kind: 'spark', v: h.s * 5, r: h.s * .03, c: '#d5efff', l: .35 });
    }
    bolt(c, h.p[8].x, h.p[8].y, h.p[12].x, h.p[12].y, '#ffd25e', h.s * .03, 0);
  } },
  horns: { n: 'Işık Kamçısı', how: 'İşaret ve serçe parmağını uzat, ortadakileri kapat. Elini sallayınca kamçılar savrulur', c: '#ffb3c7', s: 'zap', tick(c, h, t, dt, G, st) {
    c.lineCap = c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter'; st.r ||= {};
    for (const [f, col] of [[8, '#ff7657'], [20, '#ffb3c7']]) {
      const p = h.p[f], b = h.p[f - 3], q = Math.atan2(p.y - b.y, p.x - b.x), n = 22, L = h.s * .3 * ease(t / .4), r = st.r[f] ||= Array.from({ length: n }, () => ({ x: p.x, y: p.y }));
      r[0] = { x: p.x, y: p.y };
      for (let i = 1; i < n; i++) { const a = r[i], z = r[i - 1], w = q + Math.sin(t * 7 - i * .45 + f) * .55; a.x += Math.cos(w) * h.s * 5 * dt; a.y += Math.sin(w) * h.s * 5 * dt; const dx = a.x - z.x, dy = a.y - z.y, d = Math.hypot(dx, dy) || 1; a.x = z.x + dx / d * L; a.y = z.y + dy / d * L; }
      for (const [w, cc, al] of [[.24, col, .35], [.06, '#fff', 1]]) { c.strokeStyle = cc; c.globalAlpha = al; for (let i = 1; i < n; i++) { c.lineWidth = h.s * w * (1.15 - i / n); c.beginPath(); c.moveTo(r[i - 1].x, r[i - 1].y); c.lineTo(r[i].x, r[i].y); c.stroke(); } }
      dot(c, p.x, p.y, h.s * .4, col); dot(c, r[n - 1].x, r[n - 1].y, h.s * .5, col); if (Math.random() < dt * 40) G.P.add(r[n - 1].x, r[n - 1].y, { kind: 'spark', v: h.s * 4, r: 3, c: col, l: .4 });
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  } },
  three: { n: 'Buz Mızrakları', how: 'İşaret, orta ve yüzük parmağını kaldır', c: '#c5f3ff', s: 'ice', tick(c, h, t, dt, G) {
    const k = ease(t / .8);
    for (const f of [8, 12, 16]) {
      const p = h.p[f], b = h.p[f - 2], q = Math.atan2(p.y - b.y, p.x - b.x);
      c.save(); c.translate(p.x, p.y); c.rotate(q);
      for (const [o, L] of [[-.5, .8], [.5, .8], [-.22, 1.5], [.22, 1.5], [0, 2.3]]) {
        const l = L * h.s * k, w = h.s * .13; c.save(); c.rotate(o); c.fillStyle = '#7fd6f2cc'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(l * .7, -w); c.lineTo(l, 0); c.fill(); c.fillStyle = '#e6fbffdd'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(l * .7, w); c.lineTo(l, 0); c.fill(); c.restore();
      }
      c.restore();
      for (let i = emit(dt, 9); i--;) G.P.add(p.x + R(-1, 1) * h.s, p.y - R(2) * h.s, { kind: 'shard', vy: h.s * .6, vx: R(-.4, .4) * h.s, r: h.s * R(.04, .11), c: '#e6fbff', l: 1.7, va: 3 });
    }
  } },
  pinch: { n: 'Yıldız Tohumu', how: 'Başparmak ve işaret ucunu birleştir, tut. Bırakınca patlar', c: '#fff3d0', s: 'star', tick(c, h, t, dt, G, st) {
    const x = (h.p[4].x + h.p[8].x) / 2, y = (h.p[4].y + h.p[8].y) / 2, k = Math.min(1, t / 3), r = h.s * (.12 + k * .75);
    Object.assign(st, { x, y, k, s: h.s });
    dot(c, x, y, r * 2.6, '#ffd25e', .8); c.save(); c.translate(x, y); c.rotate(t * 1.3); c.fillStyle = '#fffbe8'; c.beginPath();
    for (let i = 0; i < 10; i++) { const q = i / 10 * TAU, z = i % 2 ? r * .38 : r * (1 + .12 * Math.sin(t * 15 + i)); c.lineTo(Math.cos(q) * z, Math.sin(q) * z); } c.fill(); c.restore();
    for (let i = emit(dt, 25); i--;) { const q = R(TAU), d = r * 3; G.P.add(x + Math.cos(q) * d, y + Math.sin(q) * d, { r: h.s * .05, c: '#ffd25e', l: .8, to: { x, y, r: r * .4, f: h.s * 14 } }); }
  }, end(st, G) { if (st.k > .15) { G.P.burst(30 + st.k * 90 | 0, st.x, st.y, () => ({ v: st.s * R(1, 3 + st.k * 7), r: st.s * R(.04, .12), c: pick(['#ffd25e', '#fff3d0', '#ff7657']), l: R(.5, 1.4), drag: 1.5, g: st.s })); } } },
  circle: { n: 'Girdap Geçidi', how: 'Elinle ya da iki parmağınla havada bir çember çevir. Öteki elini ileri uzatabilirsin', c: '#4fc3d9', s: 'water', once(h, G) {
    const { x, y, r, dir } = h.ring;
    G.waves.push({ l: 4, d(c, u, dt) {
      const k = Math.min(1, u * 9, (1 - u) * 5), T = u * 4 * 3.2 * dir, S = Math.min(Math.max(r * 1.4, h.s * 1.7), Math.min(G.W, G.H) * .46) * k; c.save(); c.translate(x, y);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, S || 1); g.addColorStop(0, '#04191d'); g.addColorStop(.55, '#13707fdd'); g.addColorStop(1, '#4fc3d900'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, S, 0, TAU); c.fill(); c.lineCap = 'round';
      for (let a = 0; a < 6; a++) { c.strokeStyle = a % 2 ? '#e6fbff' : '#6fdce6'; c.beginPath(); for (let i = 0; i <= 26; i++) { const z = i / 26, q = a / 6 * TAU + T + dir * (1 - z) * 5; c.lineTo(Math.cos(q) * S * z, Math.sin(q) * S * z * .92); } c.lineWidth = S * .035; c.globalAlpha = .75; c.stroke(); }
      c.restore(); c.globalAlpha = 1;
      for (let i = emit(dt, 45); i--;) { const q = R(TAU); G.P.add(x + Math.cos(q) * S * 1.5, y + Math.sin(q) * S * 1.5, { r: S * .035, c: '#bfe9ff', l: 1.3, to: { x, y, r: S * .15, f: S * 9 }, drag: 1 }); }
    } });
  } },
  burst: { n: 'Nova', how: 'Yumruğunu sık, sonra birden aç', c: '#ffd25e', s: 'boom', once(h, G) {
    const { x, y } = h.palm, s = h.s;
    G.P.burst(130, x, y, () => ({ kind: Math.random() < .6 ? 'spark' : 'glow', v: s * R(2, 11), r: s * R(.03, .09), c: pick(['#ffd25e', '#ff7657', '#fff3d0', '#7ef0c5']), l: R(.6, 1.5), drag: 1.8 }));
    G.waves.push({ l: .8, d(c, u) { dot(c, x, y, s * (2 + u * 7), '#ffd25e', (1 - u)); ring(c, x, y, s * u * 8, '#fff3d0', s * .16 * (1 - u), 1 - u); } });
  } },
  push: { n: 'Şok Dalgası', how: 'Açık avucunu hızla kameraya doğru it', c: '#fff3d0', s: 'boom', once(h, G) {
    const { x, y } = h.palm, M = Math.hypot(G.W, G.H); G.shake = .5;
    for (let j = 0; j < 4; j++) G.waves.push({ l: .8, w: j * .11, d: (c, u) => ring(c, x, y, M * u, j % 2 ? '#7ef0c5' : '#fff3d0', 34 * (1 - u), 1 - u) });
    G.P.burst(60, x, y, () => ({ kind: 'rock', v: M * R(.3, 1.2), r: R(4, 15), c: pick(['#a9b8a8', '#6d8078', '#f4e8cc']), l: R(.7, 1.3), va: R(-8, 8) }));
  } },
  twist: { n: 'Gerçeklik Bükümü', how: 'Açık elini bileğinden hızla çevir', c: '#ffd25e', s: 'dark', once(h, G) { const { x, y } = h.palm, R0 = Math.max(h.s * 3, Math.min(G.W, G.H) * .42); timed(G, 4, (c, t, dt, k) => {
    const r = R0 * k, n = 12, hex = q => { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i / 6 * TAU) * q, Math.sin(i / 6 * TAU) * q); c.closePath(); }; if (r < 4) return;
    c.save(); c.translate(x, y); c.rotate(t * .5); hex(r); c.clip(); c.fillStyle = '#19312f'; c.fillRect(-r, -r, r * 2, r * 2);
    if (G.video) for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * TAU); if (i % 2) c.scale(1, -1); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -TAU / n / 2 - .01, TAU / n / 2 + .01); c.closePath(); c.clip(); c.rotate(t * .8); G.drawVideo(c, -x, -y); c.restore(); }
    c.lineWidth = 2; c.strokeStyle = '#fff3d0'; for (let j = 1; j < 5; j++) { c.globalAlpha = .2 + .15 * j; c.save(); c.rotate(t * (j % 2 ? .6 : -.6)); hex(r * j / 4.6); c.stroke(); c.restore(); }
    c.restore(); c.save(); c.globalAlpha = 1; c.translate(x, y); c.rotate(t * .5); hex(r); c.lineWidth = 6; c.strokeStyle = '#ffd25e'; c.stroke(); for (let i = 0; i < 6; i++) dot(c, Math.cos(i / 6 * TAU) * r, Math.sin(i / 6 * TAU) * r, 26, '#ffd25e'); c.restore();
  }); } },
  swipe: { n: 'Yaprak Rüzgârı', how: 'Açık elini hızla yana savur', c: '#ffb05c', s: 'wind', once(h, G) {
    const d = h.sweep || 1, W = G.W;
    G.P.burst(95, 0, 0, () => ({ kind: 'leaf', vx: d * W * R(.7, 1.9), vy: R(-90, 60), r: R(9, 22), c: pick(['#ffb05c', '#ff7657', '#ffd25e', '#9ccf6a', '#c9573f']), l: R(1.2, 2.3), va: R(-9, 9), wob: 700 }));
    for (const p of G.P.a.slice(-95)) if (p.kind === 'leaf' && !p.t && !p.x) { p.x = d > 0 ? R(-W * .5, W * .2) : R(W * .8, W * 1.5); p.y = R(G.H); }
    const ys = Array.from({ length: 9 }, () => R(G.H));
    G.waves.push({ l: .8, d(c, u) { c.strokeStyle = '#fff3d0'; c.lineWidth = 3; c.globalAlpha = .6 * (1 - u); ys.forEach((y, i) => { const x = (d > 0 ? u : 1 - u) * W * 1.6 - W * .3 + i * 20; c.beginPath(); c.moveTo(x - d * W * .4, y); c.quadraticCurveTo(x - d * W * .2, y - 26, x, y); c.stroke(); }); c.globalAlpha = 1; } });
  } },
  up: { n: 'Alev Duvarı', how: 'Açık elini hızla yukarı kaldır', c: '#9dff7a', s: 'fire', once(h, G) { timed(G, 3, (c, t, dt, k) => {
    const g = c.createLinearGradient(0, G.H, 0, G.H * .45); g.addColorStop(0, '#2fd67baa'); g.addColorStop(1, '#2fd67b00'); c.globalAlpha = k; c.fillStyle = g; c.fillRect(0, 0, G.W, G.H); c.globalAlpha = 1;
    const u = G.W * .1; for (let i = emit(dt, 115 * k); i--;) G.P.add(R(G.W), G.H + 10, { vx: R(-40, 40), vy: -G.H * R(.25, .85), r: u * R(.3, .85), c: pick(['#1fae8a', '#2fd67b', '#9dff7a', '#f2ffb0']), l: R(.4, .85), wob: u * 9 });
  }); } },
  down: { n: 'Fırtına Bulutu', how: 'Açık elini hızla aşağı indir', c: '#8fb7d6', s: 'rain', once(h, G) { timed(G, 4.5, (c, t, dt, fade) => {
    const k = fade, W = G.W, u = Math.min(W, G.H) * .2, y = -u + k * u * 1.25;
    for (let i = 0; i < 9; i++) { const x = (i + .5) / 9 * W + Math.sin(t * .8 + i) * 12, r = u * (.75 + .35 * Math.sin(i * 2.3)); c.globalAlpha = .92 * k; c.fillStyle = i % 2 ? '#40565e' : '#2d4047'; c.beginPath(); c.arc(x, y - u * .4, r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    for (let i = emit(dt, 130); i--;) G.P.add(R(W), y, { kind: 'spark', vx: -60, vy: G.H * R(1, 1.5), r: 2.5, c: '#a9dcff', l: 1 });
    if (Math.random() < dt * 1.3) { const x = R(W); G.waves.push({ l: .22, d: (cc, q) => { cc.globalAlpha = .25 * (1 - q); cc.fillStyle = '#d5efff'; cc.fillRect(0, 0, W, G.H); bolt(cc, x, y, x + R(-90, 90), G.H * .85, '#8fd0ff', 5); } }); }
  }); } },
  bridge: { n: 'Enerji Köprüsü', how: 'İki avucunu aç, aralarında boşluk bırak', two: 1, c: '#7ef0c5', s: 'star', tick2(c, a, b, t, dt, G) {
    const s = (a.s + b.s) / 2; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    TIPS.forEach((f, j) => {
      const p = a.p[f], q = b.p[f], col = ['#ffd25e', '#7ef0c5', '#8fd0ff', '#ffb3c7', '#ff7657'][j], n = 24;
      for (const [w, al, cc] of [[.16, .3, col], [.035, 1, '#ffffff']]) { c.lineWidth = s * w; c.globalAlpha = al; c.strokeStyle = cc; c.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, m = Math.sin(u * Math.PI); c.lineTo(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u + Math.sin(u * 11 + t * 8 + j * 1.3) * s * .28 * m); } c.stroke(); }
      const u = (t * .9 + j * .2) % 1; dot(c, p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u, s * .4, col);
      dot(c, p.x, p.y, s * .28, col); dot(c, q.x, q.y, s * .28, col);
    });
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const x = (a.palm.x + b.palm.x) / 2, y = (a.palm.y + b.palm.y) / 2; for (let i = emit(dt, 35); i--;) G.P.add(x, y, { v: s * R(1, 3), r: s * .06, c: '#7ef0c5', l: .9, drag: 1 });
  } },
  prayer: { n: 'Nilüfer', how: 'İki avucunu birbirine yaklaştırıp birleştir', two: 1, c: '#ffd9e4', s: 'shield', tick2(c, a, b, t, dt, G) {
    const x = (a.palm.x + b.palm.x) / 2, y = (a.palm.y + b.palm.y) / 2, s = (a.s + b.s) / 2; dot(c, x, y, s * 4, '#ffd25e', .45);
    for (const [n, L, col, d] of [[9, 2.9, '#ff9fba', .5], [7, 2.3, '#ffc4d4', .25], [5, 1.6, '#fff0f4', 0]]) {
      const k = ease((t - d) / 1.3); if (k <= 0) continue;
      for (let i = 0; i < n; i++) { const q = -Math.PI / 2 + (i - (n - 1) / 2) * (2.7 / n) * k, l = s * L * k; c.save(); c.translate(x, y + s * .9); c.rotate(q); c.globalAlpha = .5; c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .55, -l * .24, l, 0); c.quadraticCurveTo(l * .55, l * .24, 0, 0); c.fill(); c.globalAlpha = .8; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); c.restore(); }
    }
    c.globalAlpha = 1;
    for (let i = emit(dt, 22); i--;) G.P.add(x + R(-2.6, 2.6) * s, y + s, { vy: -s * R(.6, 1.6), r: s * R(.04, .09), c: pick(['#ffd25e', '#ffd9e4']), l: 2, wob: s });
  } },
  cross: { n: 'Çapraz Mühür', how: 'Ellerini bileklerinden çapraz yapıp X oluştur', two: 1, c: '#7ef0c5', s: 'shield', tick2(c, a, b, t, dt, G) {
    const x = (a.palm.x + b.palm.x) / 2, y = (a.palm.y + b.palm.y) / 2, s = (a.s + b.s) / 2, k = ease(t / .5), w = s * 2.7 * k; dot(c, x, y, s * 4.5 * k, '#7ef0c5', .4);
    c.save(); c.translate(x, y); c.lineJoin = 'round';
    for (let j = 3; j >= 0; j--) { const q = w * (1 - j * .2), up = Math.sin(t * 5 - j) * s * .06; c.beginPath(); c.moveTo(0, -q * 1.1 + up); c.lineTo(q * .9, -q * .62 + up); c.lineTo(q * .72, q * .5); c.lineTo(0, q * 1.25); c.lineTo(-q * .72, q * .5); c.lineTo(-q * .9, -q * .62 + up); c.closePath(); c.globalAlpha = .13; c.fillStyle = '#7ef0c5'; c.fill(); c.globalAlpha = .9 - j * .15; c.lineWidth = s * (j ? .03 : .09); c.strokeStyle = j % 2 ? '#ffd25e' : '#b9ffe6'; c.stroke(); }
    c.globalAlpha = .9; c.lineCap = 'round'; c.strokeStyle = '#ff7657'; c.lineWidth = s * .1; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(-w * .55 * m, -w * .5); c.lineTo(w * .4 * m, w * .5); c.stroke(); }
    c.restore(); c.globalAlpha = 1; for (let i = emit(dt, 30); i--;) { const q = R(TAU); G.P.add(x + Math.cos(q) * w, y + Math.sin(q) * w, { kind: 'spark', q, v: s * 3, r: 3, c: '#b9ffe6', l: .5 }); }
  } },
  fists: { n: 'Meteor Yağmuru', how: 'İki elini de yumruk yap', two: 1, c: '#ff7657', s: 'boom', tick2(c, a, b, t, dt, G, st) {
    const g = c.createLinearGradient(0, G.H, 0, G.H * .4); g.addColorStop(0, '#ff765788'); g.addColorStop(1, '#ff765700'); c.fillStyle = g; c.fillRect(0, 0, G.W, G.H);
    for (const h of [a, b]) dot(c, h.palm.x, h.palm.y, h.s * (1.6 + .2 * Math.sin(t * 14)), '#ff7657', .8);
    st.w = (st.w ?? 0) - dt; if (st.w > 0) return; st.w = R(.12, .3);
    let x = R(G.W * .1, G.W * 1.2), y = -40, dead = false; const r = R(12, 34), v = G.H * R(.9, 1.4), floor = G.H * R(.75, .97);
    G.waves.push({ l: 1.4, d(cc, u, dd) {
      if (dead) return; y += v * dd; x -= v * .35 * dd; dot(cc, x, y, r * 2.8, '#ff7657'); cc.fillStyle = '#3a221c'; cc.beginPath(); cc.arc(x, y, r * .75, 0, TAU); cc.fill();
      G.P.burst(2, x, y, () => ({ vx: v * .2, vy: -v * .4, r: r * R(.3, .7), c: pick(['#ff7657', '#ffd25e']), l: R(.2, .5) }));
      if (y > floor) { dead = true; G.shake = Math.max(G.shake, .22); G.P.burst(14, x, y, () => ({ kind: 'rock', v: R(120, 460), vy: -260, g: 900, r: R(3, 9), c: pick(['#ff7657', '#ffd25e', '#6b4438']), l: .9, va: 6 })); }
    } });
  } },
  tear: { n: 'Gökyüzü Yarığı', how: 'Ellerini yan yana getir, sonra perdeyi aralar gibi iki yana aç', duo: 1, c: '#8fd0ff', s: 'boom', once(h, G) {
    const { a, b, s } = h, stars = Array.from({ length: 90 }, () => [R(-1, 1), R(-1, 1), R(1, 3.2), R(9)]);
    timed(G, 5, (c, t, dt, k) => {
      const ok = G.now - a.seen < 300 && G.now - b.seen < 300, x = h.palm.x, y = h.palm.y, want = ok ? Math.max(s * 1.4, Math.hypot(a.palm.x - b.palm.x, a.palm.y - b.palm.y) * .45) : h.w || s * 1.6; h.w = (h.w || 0) + (want - (h.w || 0)) * Math.min(1, dt * 9);
      if (ok) { h.palm = { x: (a.palm.x + b.palm.x) / 2, y: (a.palm.y + b.palm.y) / 2 }; }
      const w = h.w * k, H = Math.min(G.H * .42, s * 4.5) * k, n = 12; c.save(); c.translate(x, y); c.beginPath();
      for (let i = 0; i <= n * 2; i++) { const v = i <= n ? i / n : 2 - i / n, m = i <= n ? 1 : -1, e = Math.pow(Math.sin(v * Math.PI), .8), j = i % n ? Math.sin(i * 12.9) * .16 + Math.sin(t * 6 + i) * .03 : 0; c.lineTo(m * w * e * (1 + j), (v * 2 - 1) * H); }
      c.closePath(); c.save(); c.clip(); const g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#0b1436'); g.addColorStop(.55, '#244a86'); g.addColorStop(1, '#ff9a76'); c.fillStyle = g; c.fillRect(-w * 1.3, -H, w * 2.6, H * 2);
      c.fillStyle = '#fff'; for (const [sx, sy, r, f] of stars) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * 2 + f)); c.beginPath(); c.arc(((sx + t * .04 * r + 1) % 2 - 1) * w * 1.2, sy * H, r, 0, TAU); c.fill(); }
      c.globalAlpha = 1; dot(c, w * .3, -H * .3, s * .9, '#fff3d0'); c.restore(); c.lineJoin = 'round'; c.globalAlpha = .4; c.strokeStyle = '#8fd0ff'; c.lineWidth = s * .28; c.stroke(); c.globalAlpha = 1; c.strokeStyle = '#eefaff'; c.lineWidth = s * .06; c.stroke(); c.restore();
      for (let i = emit(dt, 30); i--;) G.P.add(x + R(-w, w), y + R(-H, H), { v: s, r: s * .06, c: '#8fd0ff', l: 1 });
    });
  } },
  rise: { n: 'Yükselen Deniz', how: 'İki elini birlikte hızla yukarı kaldır', c: '#4fc3d9', s: 'water', duo: 1, once(h, G) { timed(G, 5, (c, t, dt, fade) => {
    const k = fade, W = G.W, H = G.H;
    ['#13707f', '#239db0', '#6fdce6'].forEach((col, j) => {
      const base = H - H * (.36 - j * .09) * k, f = x => base + Math.sin(x / W * 9 + t * (2.2 + j * .5) + j * 2) * H * .025 + Math.sin(x / W * 21 - t * 3) * H * .008;
      c.fillStyle = col; c.globalAlpha = .72; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 30; i++) c.lineTo(i / 30 * W, f(i / 30 * W)); c.lineTo(W, H); c.fill();
      c.globalAlpha = .8; c.strokeStyle = '#e6fbff'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 30; i++) c.lineTo(i / 30 * W, f(i / 30 * W)); c.stroke();
    });
    c.globalAlpha = 1;
    for (let i = emit(dt, 40); i--;) G.P.add(R(W), H - H * .3 * k, { vx: R(-80, 80), vy: -H * R(.2, .5), g: H * .8, r: R(5, 13), c: pick(['#4fc3d9', '#bfe9ff']), l: 1.2 });
  }); } },
  wheel: { n: 'Takımyıldız', how: 'İki açık elini direksiyon çevirir gibi birlikte döndür', duo: 1, c: '#ffd25e', s: 'star', once(h, G) {
    const { x, y } = h.palm, S = Math.max(h.s * 3.4, Math.min(G.W, G.H) * .45), pts = Array.from({ length: 34 }, (_, i) => { const z = 1 - 2 * (i + .5) / 34, q = i * 2.4, r = Math.sqrt(1 - z * z); return [Math.cos(q) * r, z, Math.sin(q) * r]; });
    timed(G, 5, (c, t, dt, k) => {
      const q = t * 1.1 * (h.spin || 1), P = pts.map(([a, b, d]) => { const X = a * Math.cos(q) - d * Math.sin(q), Z = a * Math.sin(q) + d * Math.cos(q); return [x + X * S * k, y + (b * .94 + Z * .3) * S * k, Z, a, b, d]; });
      c.strokeStyle = '#fff3d0'; c.lineWidth = 1.6; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.hypot(P[i][3] - P[j][3], P[i][4] - P[j][4], P[i][5] - P[j][5]) < .74) { c.globalAlpha = .15 + .3 * (P[i][2] + 1) * k; c.beginPath(); c.moveTo(P[i][0], P[i][1]); c.lineTo(P[j][0], P[j][1]); c.stroke(); }
      P.forEach((p, i) => dot(c, p[0], p[1], S * (.05 + .045 * (p[2] + 1)), ['#ffd25e', '#7ef0c5', '#ff7657'][i % 3], (.35 + .32 * (p[2] + 1)) * k));
    });
  } },
};
function ring(c, x, y, r, color, w, a) {
  if (r <= 0 || w <= 0) return; c.strokeStyle = color; c.globalAlpha = a * .35; c.lineWidth = w * 2.6; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.globalAlpha = a; c.lineWidth = w; c.stroke(); c.globalAlpha = 1;
}
export function drawInk(c, G) {
  const ink = G.ink; while (ink.length && G.now - ink[0].t > 2600) ink.shift(); c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
  const last = {};
  for (const q of ink) { const p = last[q.id]; last[q.id] = q; if (!p || q.t - p.t > 160) continue; const a = 1 - (G.now - q.t) / 2600; for (const [w, col, k] of [[2.6, '#2fd6a0', .28], [.6, '#eafff6', 1]]) { c.globalAlpha = a * k; c.strokeStyle = col; c.lineWidth = q.w * w * (.4 + .6 * a); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); } }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

// Süreli büyü: f(c, geçen saniye, dt, 0..1 giriş/çıkış)
function timed(G, sec, f) { G.waves.push({ l: sec, d: (c, u, dt) => f(c, u * sec, dt, ease(Math.min(u * sec, (1 - u) * sec) / .6)) }); }
