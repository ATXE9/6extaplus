import { TAU, R, pick, dot, heartPath, bolt } from './fx.js';
// Sürekli büyüler: tick(c, h, t, dt, G, st). Anlık büyüler: once(h, G) ve G.waves içine eklenen çizimler.
// h: {p: 21 nokta, palm, s: avuç boyu, dir}, G: {P: parçacıklar, W, H, waves, now, video}
const TIPS = [4, 8, 12, 16, 20];
const ease = t => 1 - Math.pow(1 - Math.min(1, t), 3);
const emit = (dt, rate) => { const n = dt * rate; return (n | 0) + (Math.random() < n % 1 ? 1 : 0); };

export const SPELLS = {
  open: { n: 'Petek Kalkan', how: 'Avucunu aç, beş parmağını da ayır', c: '#7ef0c5', s: 'shield', tick(c, h, t, dt, G) {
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
  burst: { n: 'Nova', how: 'Yumruğunu sık, sonra birden aç', c: '#ffd25e', s: 'boom', once(h, G) {
    const { x, y } = h.palm, s = h.s;
    G.P.burst(130, x, y, () => ({ kind: Math.random() < .6 ? 'spark' : 'glow', v: s * R(2, 11), r: s * R(.03, .09), c: pick(['#ffd25e', '#ff7657', '#fff3d0', '#7ef0c5']), l: R(.6, 1.5), drag: 1.8 }));
    G.waves.push({ l: .8, d(c, u) { dot(c, x, y, s * (2 + u * 7), '#ffd25e', (1 - u)); ring(c, x, y, s * u * 8, '#fff3d0', s * .16 * (1 - u), 1 - u); } });
  } },
  point: { n: 'Işık Kalemi', how: 'Yalnız işaret parmağını kaldır ve havada çiz', c: '#7ef0c5', s: 'ink', tick(c, h, t, dt, G) {
    const p = h.p[8]; G.ink.push({ x: p.x, y: p.y, t: G.now, id: h.id, w: h.s * .11 });
    dot(c, p.x, p.y, h.s * .45, '#7ef0c5'); if (Math.random() < dt * 30) G.P.add(p.x, p.y, { v: h.s * .5, r: h.s * .04, c: '#ffd25e', l: .8, g: h.s });
  } },
  victory: { n: 'İkiz Şimşek', how: 'İşaret ve orta parmağınla zafer işareti yap', c: '#8fd0ff', s: 'zap', tick(c, h, t, dt, G) {
    for (const [b, e] of [[6, 8], [10, 12]]) {
      const a = h.p[b], p = h.p[e], q = Math.atan2(p.y - a.y, p.x - a.x), L = Math.max(G.W, G.H) * .75;
      bolt(c, p.x, p.y, p.x + Math.cos(q) * L, p.y + Math.sin(q) * L, '#8fd0ff', h.s * .05); dot(c, p.x, p.y, h.s * .5, '#8fd0ff');
      if (Math.random() < dt * 40) G.P.add(p.x, p.y, { kind: 'spark', v: h.s * 5, r: h.s * .03, c: '#d5efff', l: .35 });
    }
    bolt(c, h.p[8].x, h.p[8].y, h.p[12].x, h.p[12].y, '#ffd25e', h.s * .03, 0);
  } },
  up: { n: 'Yeşim Alevi', how: 'Başparmağını yukarı kaldır', c: '#9dff7a', s: 'fire', tick(c, h, t, dt, G) {
    const p = h.p[4], s = h.s;
    for (let i = emit(dt, 130); i--;) G.P.add(p.x + R(-.22, .22) * s, p.y + R(-.1, .2) * s, { vx: R(-.5, .5) * s, vy: -s * R(2, 4.8), r: s * R(.12, .32), c: pick(['#2fd67b', '#9dff7a', '#f2ffb0', '#1fae8a']), l: R(.4, .95), wob: s * 5 });
    dot(c, p.x, p.y, s * (1 + .15 * Math.sin(t * 20)), '#9dff7a', .7);
  } },
  down: { n: 'Fırtına Bulutu', how: 'Başparmağını aşağı çevir', c: '#8fb7d6', s: 'rain', tick(c, h, t, dt, G) {
    const k = ease(t / .7), W = G.W, u = Math.min(W, G.H) * .2, y = -u + k * u * 1.25;
    for (let i = 0; i < 9; i++) { const x = (i + .5) / 9 * W + Math.sin(t * .8 + i) * 12, r = u * (.75 + .35 * Math.sin(i * 2.3)); c.globalAlpha = .92 * k; c.fillStyle = i % 2 ? '#40565e' : '#2d4047'; c.beginPath(); c.arc(x, y - u * .4, r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    for (let i = emit(dt, 130); i--;) G.P.add(R(W), y, { kind: 'spark', vx: -60, vy: G.H * R(1, 1.5), r: 2.5, c: '#a9dcff', l: 1 });
    if (Math.random() < dt * 1.3) { const x = R(W); G.waves.push({ l: .22, d: (cc, q) => { cc.globalAlpha = .25 * (1 - q); cc.fillStyle = '#d5efff'; cc.fillRect(0, 0, W, G.H); bolt(cc, x, y, x + R(-90, 90), G.H * .85, '#8fd0ff', 5); } }); }
  } },
  rock: { n: 'Bas Dalgası', how: 'İşaret ve serçe parmağını kaldır, ötekileri kapat', c: '#ff7657', s: 'bass', tick(c, h, t, dt, G, st) {
    const { x, y } = h.palm, s = h.s, n = 40, beat = Math.pow(1 - t * 2.2 % 1, 2);
    c.lineCap = 'round'; c.lineWidth = s * .1;
    for (let i = 0; i < n; i++) { const q = i / n * TAU, v = s * (.25 + beat * .7 + .5 * Math.abs(Math.sin(i * 1.7 + t * 7))), r = s * 1.45; c.strokeStyle = i % 2 ? '#ff7657' : '#ffd25e'; c.beginPath(); c.moveTo(x + Math.cos(q) * r, y + Math.sin(q) * r); c.lineTo(x + Math.cos(q) * (r + v), y + Math.sin(q) * (r + v)); c.stroke(); }
    if (t * 2.2 % 1 < (st.b ?? 1)) G.waves.push({ l: .9, d: (cc, u) => ring(cc, x, y, s * (1.5 + u * 6), '#ff7657', s * .13 * (1 - u), 1 - u) });
    st.b = t * 2.2 % 1;
    for (let i = emit(dt, 7); i--;) G.P.add(h.p[pick([8, 20])].x, h.p[8].y, { kind: 'note', vx: R(-1.4, 1.4) * s, vy: -s * R(1, 2.4), r: s * R(.16, .3), c: pick(['#ffd25e', '#7ef0c5', '#fff3d0']), l: 1.8 });
  } },
  ily: { n: 'Kelebek Sürüsü', how: 'Başparmak, işaret ve serçe parmağını aç', c: '#ffb3c7', s: 'soft', tick(c, h, t, dt, G) {
    for (let i = emit(dt, 16); i--;) { const p = h.p[pick([4, 8, 20])]; G.P.add(p.x, p.y, { kind: 'fly', v: h.s * R(1, 2.6), vy: -h.s * .8, r: h.s * R(.14, .3), c: pick(['#ffb3c7', '#ffd25e', '#7ef0c5', '#8fd0ff', '#ff7657']), l: R(2, 3.6), wob: h.s * 6, drag: .4 }); }
    for (const i of [4, 8, 20]) dot(c, h.p[i].x, h.p[i].y, h.s * .35, '#ffb3c7');
  } },
  ok: { n: 'Balon Büyüsü', how: 'Başparmak ve işaret parmağınla halka yap, ötekileri aç', c: '#bfe9ff', s: 'pop', tick(c, h, t, dt, G) {
    const a = h.p[4], b = h.p[5], x = (a.x + b.x + h.p[8].x) / 3, y = (a.y + b.y + h.p[6].y) / 3, s = h.s;
    for (let i = emit(dt, 9); i--;) G.P.add(x, y, { kind: 'bubble', vx: R(-1.2, 1.2) * s, vy: -s * R(.5, 1.7), r: s * R(.12, .5), c: pick(['#bfe9ff', '#ffb3c7', '#7ef0c5', '#ffd25e']), l: R(2, 4), wob: s * 2 });
    ring(c, x, y, s * (.34 + .03 * Math.sin(t * 6)), '#bfe9ff', s * .06, .9);
  } },
  pinch: { n: 'Yıldız Tohumu', how: 'Başparmak ve işaret ucunu birleştir, ötekileri kapat. Tuttukça büyür, bırakınca patlar', c: '#fff3d0', s: 'star', tick(c, h, t, dt, G, st) {
    const x = (h.p[4].x + h.p[8].x) / 2, y = (h.p[4].y + h.p[8].y) / 2, k = Math.min(1, t / 3), r = h.s * (.12 + k * .75);
    Object.assign(st, { x, y, k, s: h.s });
    dot(c, x, y, r * 2.6, '#ffd25e', .8); c.save(); c.translate(x, y); c.rotate(t * 1.3); c.fillStyle = '#fffbe8'; c.beginPath();
    for (let i = 0; i < 10; i++) { const q = i / 10 * TAU, z = i % 2 ? r * .38 : r * (1 + .12 * Math.sin(t * 15 + i)); c.lineTo(Math.cos(q) * z, Math.sin(q) * z); } c.fill(); c.restore();
    for (let i = emit(dt, 25); i--;) { const q = R(TAU), d = r * 3; G.P.add(x + Math.cos(q) * d, y + Math.sin(q) * d, { r: h.s * .05, c: '#ffd25e', l: .8, to: { x, y, r: r * .4, f: h.s * 14 } }); }
  }, end(st, G) { if (st.k > .15) { G.P.burst(30 + st.k * 90 | 0, st.x, st.y, () => ({ v: st.s * R(1, 3 + st.k * 7), r: st.s * R(.04, .12), c: pick(['#ffd25e', '#fff3d0', '#ff7657']), l: R(.5, 1.4), drag: 1.5, g: st.s })); } } },
  three: { n: 'Buz Mızrakları', how: 'İşaret, orta ve yüzük parmağını kaldır', c: '#c5f3ff', s: 'ice', tick(c, h, t, dt, G) {
    const k = ease(t / .8);
    for (const f of (Math.hypot(h.p[16].x - h.p[13].x, h.p[16].y - h.p[13].y) > h.s * .5 ? [8, 12, 16] : [4, 8, 12])) {
      const p = h.p[f], b = h.p[f - 2], q = Math.atan2(p.y - b.y, p.x - b.x);
      c.save(); c.translate(p.x, p.y); c.rotate(q);
      for (const [o, L] of [[-.5, .8], [.5, .8], [-.22, 1.5], [.22, 1.5], [0, 2.3]]) {
        const l = L * h.s * k, w = h.s * .13; c.save(); c.rotate(o); c.fillStyle = '#7fd6f2cc'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(l * .7, -w); c.lineTo(l, 0); c.fill(); c.fillStyle = '#e6fbffdd'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(l * .7, w); c.lineTo(l, 0); c.fill(); c.restore();
      }
      c.restore();
      for (let i = emit(dt, 9); i--;) G.P.add(p.x + R(-1, 1) * h.s, p.y - R(2) * h.s, { kind: 'shard', vy: h.s * .6, vx: R(-.4, .4) * h.s, r: h.s * R(.04, .11), c: '#e6fbff', l: 1.7, va: 3 });
    }
  } },
  four: { n: 'Kuzey Işığı', how: 'Dört parmağını kaldır, başparmağını avucuna kapat', c: '#7ef0c5', s: 'soft', tick(c, h, t, dt, G) {
    const k = ease(t / 1), W = G.W, H = G.H; c.globalCompositeOperation = 'lighter';
    ['#2fd6a0', '#7ef0c5', '#ffb3c7', '#8fd0ff'].forEach((col, j) => {
      const tip = h.p[8 + j * 4], n = 26, step = W / n; const g = c.createLinearGradient(0, 0, 0, H * .62); g.addColorStop(0, col + '00'); g.addColorStop(.6, col + '88'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.globalAlpha = .34 * k;
      c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(i * step, H * (.06 + j * .05) + Math.sin(i * .5 + t * 1.3 + j * 1.8) * H * .05);
      for (let i = n; i >= 0; i--) { const pull = Math.exp(-Math.pow((i * step - tip.x) / (h.s * .8), 2)), base = H * (.38 + j * .05) + Math.sin(i * .42 - t * 1.7 + j) * H * .07; c.lineTo(i * step, base + (tip.y - base) * pull * k); }
      c.fill(); dot(c, tip.x, tip.y, h.s * .35, col);
    });
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  } },
  pinky: { n: 'Ateşböcekleri', how: 'Yalnız serçe parmağını kaldır', c: '#e4ff70', s: 'soft', tick(c, h, t, dt, G) {
    const p = h.p[20], s = h.s; c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const k = ease((t - i * .03) / .8); if (k <= 0) continue; const q = i * 2.4 + t * (.6 + i % 5 * .22), r = s * (.5 + i % 7 * .32) * k; dot(c, p.x + Math.cos(q) * r + Math.sin(t * 2 + i) * s * .2, p.y + Math.sin(q * 1.3) * r * .8, s * .19, i % 4 ? '#e4ff70' : '#ffd25e', .35 + .65 * Math.abs(Math.sin(t * 3 + i * 1.9))); }
    c.globalCompositeOperation = 'source-over'; dot(c, p.x, p.y, s * .4, '#e4ff70');
  } },
  call: { n: 'Deniz Çağrısı', how: 'Başparmak ve serçe parmağını aç, telefon işareti yap', c: '#4fc3d9', s: 'water', tick(c, h, t, dt, G) {
    const k = ease(t / 1.2), W = G.W, H = G.H;
    ['#13707f', '#239db0', '#6fdce6'].forEach((col, j) => {
      const base = H - H * (.36 - j * .09) * k, f = x => base + Math.sin(x / W * 9 + t * (2.2 + j * .5) + j * 2) * H * .025 + Math.sin(x / W * 21 - t * 3) * H * .008;
      c.fillStyle = col; c.globalAlpha = .72; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 30; i++) c.lineTo(i / 30 * W, f(i / 30 * W)); c.lineTo(W, H); c.fill();
      c.globalAlpha = .8; c.strokeStyle = '#e6fbff'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 30; i++) c.lineTo(i / 30 * W, f(i / 30 * W)); c.stroke();
    });
    c.globalAlpha = 1;
    for (const f of [4, 20]) for (let i = emit(dt, 22); i--;) G.P.add(h.p[f].x, h.p[f].y, { v: h.s * 2.4, vy: -h.s * 2, g: h.s * 7, r: h.s * R(.05, .13), c: pick(['#4fc3d9', '#bfe9ff']), l: 1.2 });
  } },
  gun: { n: 'Kuyruklu Yıldız', how: 'Başparmak ve işaret parmağınla L yap, nişan al', c: '#ffd25e', s: 'shot', tick(c, h, t, dt, G, st) {
    const p = h.p[8], a = h.p[5], q = Math.atan2(p.y - a.y, p.x - a.x), s = h.s; dot(c, p.x, p.y, s * .5, '#ffd25e');
    st.w = (st.w ?? 0) - dt; if (st.w > 0) return; st.w = .5; if (t > .1) G.play('shot');
    let x = p.x, y = p.y; const v = Math.max(G.W, G.H) * 1.1, col = pick(['#ffd25e', '#ff7657', '#7ef0c5']);
    G.waves.push({ l: 1.1, d(cc, u, dd) { x += Math.cos(q) * v * dd; y += Math.sin(q) * v * dd; dot(cc, x, y, s * .85, col); G.P.burst(3, x, y, () => ({ v: s * .7, r: s * R(.06, .18), c: col, l: R(.3, .8) })); } });
  } },
  swipe: { n: 'Yaprak Rüzgârı', how: 'Açık elini hızla sağa ya da sola savur', c: '#ffb05c', s: 'wind', once(h, G) {
    const d = h.sweep || 1, W = G.W;
    G.P.burst(95, 0, 0, () => ({ kind: 'leaf', vx: d * W * R(.7, 1.9), vy: R(-90, 60), r: R(9, 22), c: pick(['#ffb05c', '#ff7657', '#ffd25e', '#9ccf6a', '#c9573f']), l: R(1.2, 2.3), va: R(-9, 9), wob: 700 }));
    for (const p of G.P.a.slice(-95)) if (p.kind === 'leaf' && !p.t && !p.x) { p.x = d > 0 ? R(-W * .5, W * .2) : R(W * .8, W * 1.5); p.y = R(G.H); }
    const ys = Array.from({ length: 9 }, () => R(G.H));
    G.waves.push({ l: .8, d(c, u) { c.strokeStyle = '#fff3d0'; c.lineWidth = 3; c.globalAlpha = .6 * (1 - u); ys.forEach((y, i) => { const x = (d > 0 ? u : 1 - u) * W * 1.6 - W * .3 + i * 20; c.beginPath(); c.moveTo(x - d * W * .4, y); c.quadraticCurveTo(x - d * W * .2, y - 26, x, y); c.stroke(); }); c.globalAlpha = 1; } });
  } },
  circle: { n: 'Girdap', how: 'İşaret parmağınla havada bir çember çiz', c: '#4fc3d9', s: 'water', once(h, G) {
    const { x, y, r, dir } = h.ring;
    G.waves.push({ l: 4, d(c, u, dt) {
      const k = Math.min(1, u * 9, (1 - u) * 5), T = u * 4 * 3.2 * dir, S = Math.max(r * 1.5, h.s * 1.8) * k; c.save(); c.translate(x, y);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, S || 1); g.addColorStop(0, '#04191d'); g.addColorStop(.55, '#13707fdd'); g.addColorStop(1, '#4fc3d900'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, S, 0, TAU); c.fill(); c.lineCap = 'round';
      for (let a = 0; a < 6; a++) { c.strokeStyle = a % 2 ? '#e6fbff' : '#6fdce6'; c.beginPath(); for (let i = 0; i <= 26; i++) { const z = i / 26, q = a / 6 * TAU + T + dir * (1 - z) * 5; c.lineTo(Math.cos(q) * S * z, Math.sin(q) * S * z * .92); } c.lineWidth = S * .035; c.globalAlpha = .75; c.stroke(); }
      c.restore(); c.globalAlpha = 1;
      for (let i = emit(dt, 45); i--;) { const q = R(TAU); G.P.add(x + Math.cos(q) * S * 1.5, y + Math.sin(q) * S * 1.5, { r: S * .035, c: '#bfe9ff', l: 1.3, to: { x, y, r: S * .15, f: S * 9 }, drag: 1 }); }
    } });
  } },
  push: { n: 'Şok Dalgası', how: 'Açık avucunu hızla kameraya doğru it', c: '#fff3d0', s: 'boom', once(h, G) {
    const { x, y } = h.palm, M = Math.hypot(G.W, G.H); G.shake = .5;
    for (let j = 0; j < 4; j++) G.waves.push({ l: .8, w: j * .11, d: (c, u) => ring(c, x, y, M * u, j % 2 ? '#7ef0c5' : '#fff3d0', 34 * (1 - u), 1 - u) });
    G.P.burst(60, x, y, () => ({ kind: 'rock', v: M * R(.3, 1.2), r: R(4, 15), c: pick(['#a9b8a8', '#6d8078', '#f4e8cc']), l: R(.7, 1.3), va: R(-8, 8) }));
  } },
  heart: { n: 'Kalp Yağmuru', how: 'İki elinle kalp yap: işaret uçları üstte, başparmaklar altta', two: 1, c: '#ff6f91', s: 'soft', tick2(c, a, b, t, dt, G) {
    const x = (a.p[8].x + b.p[8].x + a.p[4].x + b.p[4].x) / 4, y = (a.p[8].y + b.p[8].y + a.p[4].y + b.p[4].y) / 4, s = (a.s + b.s) / 2, k = 1 + .13 * Math.pow(Math.max(0, Math.sin(t * 7)), 3);
    dot(c, x, y, s * 2.6 * k, '#ff6f91', .75); c.save(); c.translate(x, y); c.fillStyle = '#ff6f91'; heartPath(c, s * .62 * k * ease(t / .4)); c.fill(); c.restore();
    for (let i = emit(dt, 24); i--;) G.P.add(R(G.W), -20, { kind: 'heart', vy: G.H * R(.22, .5), vx: R(-30, 30), r: R(8, 22), a: R(-.4, .4), c: pick(['#ff6f91', '#ffb3c7', '#ff7657', '#ffd25e']), l: 3 });
    for (let i = emit(dt, 14); i--;) G.P.add(x, y, { kind: 'heart', v: s * R(1.5, 3.5), a: R(-.5, .5), r: s * R(.08, .18), c: '#ffb3c7', l: 1.2 });
  } },
  prayer: { n: 'Nilüfer', how: 'İki avucunu göğsünün önünde birleştir', two: 1, c: '#ffd9e4', s: 'shield', tick2(c, a, b, t, dt, G) {
    const x = (a.palm.x + b.palm.x) / 2, y = (a.palm.y + b.palm.y) / 2, s = (a.s + b.s) / 2; dot(c, x, y, s * 4, '#ffd25e', .45);
    for (const [n, L, col, d] of [[9, 2.9, '#ff9fba', .5], [7, 2.3, '#ffc4d4', .25], [5, 1.6, '#fff0f4', 0]]) {
      const k = ease((t - d) / 1.3); if (k <= 0) continue;
      for (let i = 0; i < n; i++) { const q = -Math.PI / 2 + (i - (n - 1) / 2) * (2.7 / n) * k, l = s * L * k; c.save(); c.translate(x, y + s * .9); c.rotate(q); c.globalAlpha = .5; c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .55, -l * .24, l, 0); c.quadraticCurveTo(l * .55, l * .24, 0, 0); c.fill(); c.globalAlpha = .8; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); c.restore(); }
    }
    c.globalAlpha = 1;
    for (let i = emit(dt, 22); i--;) G.P.add(x + R(-2.6, 2.6) * s, y + s, { vy: -s * R(.6, 1.6), r: s * R(.04, .09), c: pick(['#ffd25e', '#ffd9e4']), l: 2, wob: s });
  } },
  bridge: { n: 'Enerji Köprüsü', how: 'İki avucunu da aç, ellerini ayır', two: 1, c: '#7ef0c5', s: 'star', tick2(c, a, b, t, dt, G) {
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
  frame: { n: 'Ayna Kapısı', how: 'İki elinle birer L yapıp çerçeve kur', two: 1, c: '#ffd25e', s: 'shield', tick2(c, a, b, t, dt, G) {
    const P = [a.p[4], a.p[8], b.p[4], b.p[8], a.p[2], b.p[2]], x0 = Math.min(...P.map(p => p.x)), x1 = Math.max(...P.map(p => p.x)), y0 = Math.min(...P.map(p => p.y)), y1 = Math.max(...P.map(p => p.y)), w = x1 - x0, h = y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    if (w < 20 || h < 20) return; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); const r = Math.hypot(w, h) / 2, n = 10;
    if (G.video) for (let i = 0; i < n; i++) { c.save(); c.translate(x, y); c.rotate(i / n * TAU + t * .25); if (i % 2) c.scale(1, -1); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -TAU / n / 2 - .01, TAU / n / 2 + .01); c.closePath(); c.clip(); c.rotate(-t * .4); G.drawVideo(c, -x, -y); c.restore(); }
    c.globalAlpha = .18; c.fillStyle = `hsl(${t * 50 % 360} 80% 60%)`; c.fillRect(x0, y0, w, h); c.restore(); c.globalAlpha = 1;
    c.strokeStyle = '#ffd25e'; c.lineWidth = 7; c.strokeRect(x0, y0, w, h); c.strokeStyle = '#fff3d0'; c.lineWidth = 2; c.strokeRect(x0 - 9, y0 - 9, w + 18, h + 18);
    for (const [px, py] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) dot(c, px, py, 44, '#ffd25e'); if (Math.random() < dt * 25) G.P.add(R(x0, x1), pick([y0, y1]), { v: 70, r: 5, c: '#ffd25e', l: 1 });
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
