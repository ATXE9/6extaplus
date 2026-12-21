// El noktalarından büyü hareketi tanıma. Bütün süreler milisaniyedir; kare hızına bağlı değildir.
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const bendOf = (a, b, c) => { // 1: düz, -1: katlanmış
  const u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [c.x - b.x, c.y - b.y, c.z - b.z];
  return (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
};

// Her parmağın açıklığı 0..1. Başparmağa bilerek bakılmaz: en çok yanıltan parmak odur.
export function measure(w) {
  const palm = d3(w[0], w[9]) || 1;
  const open = [5, 9, 13, 17].map(m => {
    const bend = clamp((bendOf(w[m], w[m + 1], w[m + 3]) + .1) / .9);
    const reach = clamp((d3(w[m + 3], w[0]) / (d3(w[m + 1], w[0]) || 1) - .88) / .34);
    return (bend + reach) / 2;
  });
  return { open, gap: d3(w[4], w[8]) / palm, reach: d3(w[8], w[0]) / palm };
}

const SHAPES = { open: [1, 1, 1, 1], fist: [0, 0, 0, 0], point: [1, 0, 0, 0], two: [1, 1, 0, 0], three: [1, 1, 1, 0], horns: [1, 0, 0, 1] };
// cur: şu anki poz; sınırda titremesin diye ona küçük bir öncelik verilir.
export function classify(m, cur = null) {
  const pinched = m.gap < (cur === 'pinch' ? .52 : .38) && m.reach > 1.08 && m.open[0] < .97;
  if (pinched) return 'pinch';
  let best = null, bd = 9, second = 9;
  for (const [id, t] of Object.entries(SHAPES)) {
    let d = 0; for (let i = 0; i < 4; i++) d += Math.abs(m.open[i] - t[i]);
    if (id === cur) d -= .3;
    if (d < bd) { second = bd; bd = d; best = id; } else if (d < second) second = d;
  }
  return bd < 1.35 && second - bd > .12 ? best : null;
}

export function palmOf(p) {
  const ids = [0, 5, 9, 13, 17];
  return { x: ids.reduce((a, j) => a + p[j].x, 0) / 5, y: ids.reduce((a, j) => a + p[j].y, 0) / 5 };
}
const sizeOf = p => Math.max(d2(p[0], p[9]), d2(p[5], p[17]) * 1.45) || 1;
// Avuç içi / el sırtı: işaret değişirse el dönmüştür.
const faceOf = (p, s) => ((p[5].x - p[0].x) * (p[17].y - p[0].y) - (p[5].y - p[0].y) * (p[17].x - p[0].x)) / (s * s);

const T = { hold: 90, lose: 260, ghost: 420, pairHold: 110, pairLose: 380 };
const FLAT = ['open', 'three', 'two'];

export class Tracker {
  constructor(emit) { this.emit = emit; this.reset(); }
  reset() { this.hands = []; this.next = 1; this.pair = null; this.pairHands = null; this.pairCand = null; this.pairAt = 0; this.pairSeen = 0; this.near = null; this.link = []; this.queue = []; this.quiet = 0; this.cool = {}; }

  update(list, now) {
    const old = this.hands, out = [], used = new Set(), taken = new Set();
    const obs = list.map(({ w, p }) => ({ w, p, palm: palmOf(p), s: sizeOf(p) }));
    // Aynı el iki kez görülürse birini at
    const uniq = obs.filter((o, i) => !obs.slice(0, i).some(q => d2(q.palm, o.palm) < Math.min(q.s, o.s) * .25));
    // Elin gideceği yeri tahmin ederek en yakın eşleştirme
    const cost = [];
    uniq.forEach((o, i) => old.forEach((h, j) => {
      const dt = Math.min(200, now - h.seen), px = { x: h.palm.x + h.vx * dt, y: h.palm.y + h.vy * dt };
      cost.push([Math.min(d2(px, o.palm), d2(h.palm, o.palm)), i, j]);
    }));
    cost.sort((a, b) => a[0] - b[0]);
    const match = [];
    for (const [d, i, j] of cost) if (!used.has(i) && !taken.has(j) && d < Math.max(uniq[i].s, old[j].s) * 4.5) { match[i] = old[j]; used.add(i); taken.add(j); }
    uniq.forEach((o, i) => {
      const h = match[i] || { id: this.next++, hist: [], trail: [], open: null, g: null, cand: null, candAt: now, ok: now, vx: 0, vy: 0, seen: now, lastFist: -1e9, born: now };
      const dt = now - h.seen;
      if (h.palm && dt > 0) { h.vx = (o.palm.x - h.palm.x) / dt; h.vy = (o.palm.y - h.palm.y) / dt; }
      Object.assign(h, o, { seen: now, ghost: false, dir: Math.atan2(o.p[9].y - o.p[0].y, o.p[9].x - o.p[0].x), face: faceOf(o.p, o.s) });
      this.shape(h, dt, now); out.push(h);
    });
    old.forEach((h, j) => {
      if (taken.has(j)) return;
      if (now - h.seen < T.ghost) { h.ghost = true; out.push(h); this.settle(h, now, true); }
      else if (h.g) this.emit('end', h.g, h);
    });
    this.hands = out;
    const vis = out.filter(h => !h.ghost);
    for (const h of vis) this.motion(h, now);
    this.two(vis, now); this.flush(now);
  }

  shape(h, dt, now) {
    const m = measure(h.w), k = h.open ? 1 - Math.exp(-dt / 45) : 1; // hafif yumuşatma
    h.open = m.open.map((v, i) => h.open ? h.open[i] + (v - h.open[i]) * k : v);
    h.gap = h.gap === undefined ? m.gap : h.gap + (m.gap - h.gap) * k;
    const raw = classify({ open: h.open, gap: h.gap, reach: m.reach }, h.g); h.raw = raw;
    if (raw === 'fist') h.lastFist = now;
    if (raw === h.g) { h.ok = now; h.cand = null; return; }
    if (raw !== h.cand) { h.cand = raw; h.candAt = now; }
    if (raw && now - h.candAt >= T.hold) this.set(h, raw, now);
    else if (now - h.ok > T.lose && h.g && !raw) this.set(h, null, now);
  }
  set(h, g, now) {
    if (h.g) this.emit('end', h.g, h);
    h.g = g; h.ok = now; h.cand = null; h.since = now;
    if (g) this.emit('start', g, h);
    if (g === 'open' && now - h.lastFist < 650 && now - h.born > 250) this.fire('burst', h, now);
  }
  // Hareket büyüsü: kısa süre içinde tek bir tanesi çalışır.
  fire(g, h, now, extra) {
    if (now < this.quiet || now - (this.cool[g] ?? -1e9) < 1100) return false;
    this.cool[g] = now; this.quiet = now + 650; this.queue.length = 0;
    for (const q of this.hands) { q.hist.length = q.trail.length = 0; q.stroke = null; }
    this.link.length = 0; if (h && extra) Object.assign(h, extra);
    this.emit('once', g, h); return true;
  }

  motion(h, now) {
    const H = h.hist, s = h.s;
    H.push({ x: h.palm.x, y: h.palm.y, s, t: now, dir: h.dir, face: h.face });
    while (H.length && now - H[0].t > 850) H.shift();
    this.circle(h, now);
    if (H.length < 3 || h.raw === 'fist' || h.g === 'fist') { h.stroke = null; return; }
    const flat = FLAT.includes(h.raw) || FLAT.includes(h.g);
    // İtme: el yerinde kalırken hızla büyür
    const small = H.reduce((a, q) => q.s < a.s ? q : a);
    if (flat && h.g !== 'two' && s > small.s * 1.32 && now - small.t > 90 && d2(h.palm, small) < s * .95) return void this.fire('push', h, now);
    // Bilek bükme: el yana yatar ya da avuç içi dışına döner
    if (flat) for (const q of H) {
      if (d2(h.palm, q) > s * 1.25) continue;
      const roll = Math.abs(wrap(h.dir - q.dir)) > .95, flip = q.face * h.face < 0 && Math.abs(q.face) > .24 && Math.abs(h.face) > .24;
      if (roll || flip) return void this.fire('twist', h, now);
    }
    this.stroke(h, now);
  }

  // Savurma: düz ve hızlı yol; el yavaşlayınca ya da kadrajdan çıkınca kesinleşir (çemberle karışmasın)
  stroke(h, now) {
    const H = h.hist.filter(q => now - q.t < 520), a = H[0], s = h.s;
    if (h.stroke) return this.settle(h, now, false);
    if (h.raw === 'point' || h.g === 'point' || h.raw === 'pinch' || H.length < 3) return;
    let len = 0; for (let i = 1; i < H.length; i++) len += d2(H[i], H[i - 1]);
    const dx = h.palm.x - a.x, dy = h.palm.y - a.y, net = Math.hypot(dx, dy);
    if (net < s * 1.45 || net / len < .93) return;
    const g = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'swipe' : Math.abs(dy) > Math.abs(dx) * 1.5 ? (dy < 0 ? 'up' : 'down') : null;
    if (g) h.stroke = { g, ux: dx / net, uy: dy / net, peak: Math.hypot(h.vx, h.vy), t: now };
  }
  settle(h, now, lost) {
    const k = h.stroke; if (!k) return;
    const v = Math.hypot(h.vx, h.vy); k.peak = Math.max(k.peak, v);
    if (!lost && v > k.peak * .5) {
      if ((h.vx * k.ux + h.vy * k.uy) / (v || 1) < .75 || now - k.t > 700) h.stroke = null;
      return;
    }
    h.stroke = null; h.sweep = Math.sign(k.ux) || 1;
    this.queue.push({ g: k.g, h, sx: k.ux, t: now });
  }
  // İki el birlikte hareket ediyorsa tek el savurması sayma
  flush(now) {
    const both = this.hands.filter(h => now - h.seen < 300).length > 1;
    const ups = this.queue.filter(q => q.g === 'up');
    if (ups.length > 1 && ups[0].h !== ups[1].h) return void this.fire('rise', ups[0].h, now);
    for (const q of this.queue) if (now - q.t >= (both ? 260 : 0)) { this.queue.length = 0; this.fire(q.g, q.h, now); return; }
  }

  // Çember: parmak ucunun yolu aynı yöne doğru bir tura yakın dönerse. Yumruk dışında her pozla olur.
  circle(h, now) {
    const Q = h.trail, tip = { x: (h.p[8].x + h.p[12].x) / 2, y: (h.p[8].y + h.p[12].y) / 2 }, src = h.raw === 'point' || h.g === 'point' ? h.p[8] : tip;
    if (h.raw === 'fist' || h.g === 'fist') { Q.length = 0; return; }
    // Poz değişince nokta sıçramasın: yolu avuca göre kaymayla birlikte sürdür
    const mode = src === tip ? 1 : 0;
    if (Q.length && h.mode !== mode) { const l = Q[Q.length - 1], ox = src.x - l.x, oy = src.y - l.y; for (const q of Q) { q.x += ox; q.y += oy; } }
    h.mode = mode;
    if (!Q.length || d2(Q[Q.length - 1], src) > h.s * .3) Q.push({ x: src.x, y: src.y, t: now });
    while (Q.length && now - Q[0].t > 2800) Q.shift();
    if (Q.length < 7) return;
    let sum = 0, abs = 0, i = Q.length - 1;
    for (; i >= 2; i--) {
      const a = wrap(Math.atan2(Q[i].y - Q[i - 1].y, Q[i].x - Q[i - 1].x) - Math.atan2(Q[i - 1].y - Q[i - 2].y, Q[i - 1].x - Q[i - 2].x));
      sum += a; abs += Math.abs(a); if (Math.abs(sum) > 4.9) break;
    }
    if (Math.abs(sum) <= 4.9 || Math.abs(sum) < abs * .72) return;
    const seg = Q.slice(i - 2 < 0 ? 0 : i - 2), xs = seg.map(q => q.x), ys = seg.map(q => q.y);
    const w = Math.max(...xs) - Math.min(...xs), hh = Math.max(...ys) - Math.min(...ys), lo = Math.min(w, hh), hi = Math.max(w, hh);
    if (lo > h.s * .6 && lo / hi > .35 && d2(seg[0], src) < hi * .85) this.fire('circle', h, now, { ring: { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, r: (w + hh) / 4, dir: Math.sign(sum) } });
  }

  static pairOf(a, b) {
    const s = (a.s + b.s) / 2, d = d2(a.palm, b.palm), fist = h => h.g === 'fist' || h.raw === 'fist', flat = h => FLAT.includes(h.raw) || FLAT.includes(h.g);
    // Çapraz: önkol+el doğruları X yapar
    const line = h => [{ x: h.p[0].x * 2.6 - h.p[9].x * 1.6, y: h.p[0].y * 2.6 - h.p[9].y * 1.6 }, h.p[9]];
    const [a0, a1] = line(a), [b0, b1] = line(b), side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    if (d < s * 2.6 && Math.abs(wrap(a.dir - b.dir)) > .7 && side(a0, a1, b0) * side(a0, a1, b1) < 0 && side(b0, b1, a0) * side(b0, b1, a1) < 0) return 'cross';
    if (fist(a) && fist(b)) return 'fists';
    if (flat(a) && flat(b)) return d < s * 1.1 ? 'prayer' : d > s * 1.7 ? 'bridge' : null;
    return null;
  }

  two(hs, now) {
    let g = null, ab = null; const L = this.link;
    if (hs.length === 2) {
      const [a, b] = hs.slice().sort((x, y) => x.id - y.id); ab = [a, b]; g = Tracker.pairOf(a, b);
      const s = (a.s + b.s) / 2, d = d2(a.palm, b.palm) / s, ang = Math.atan2(b.palm.y - a.palm.y, b.palm.x - a.palm.x), last = L[L.length - 1];
      const key = a.id + ':' + b.id; if (last && last.key !== key && last.d > 1.6) L.length = 0;
      const closing = L.some(q => q.key === key && now - q.t < 350 && q.d - d > .35);
      if ((d < 1.3 || (d < 2.1 && closing)) && Math.max(a.born, b.born) < now - 230 && a.raw !== 'fist' && b.raw !== 'fist') this.near = now;
      L.push({ t: now, d, key, pa: a.palm, pb: b.palm, ang: last && last.key === key ? last.ang + wrap(ang - last.ang) : ang });
      while (L.length && now - L[0].t > 1500) L.shift();
      const cur = L[L.length - 1], recent = L.filter(q => now - q.t < 1000), min = recent.reduce((m, q) => q.d < m.d ? q : m, cur);
      const free = a.raw !== 'fist' && b.raw !== 'fist';
      const start = this.near && now - this.near < 900 ? Math.min(min.d, 1.3) : min.d;
      // Bir el dururken öteki geziniyorsa bu, iki el hareketi değildir
      const moved = (q, n) => q.key !== key || Math.min(d2(q.pa, a.palm), d2(q.pb, b.palm)) > s * n;
      if (free && moved(min, .35) && start < 2 && d > 2.7 && d - start > 1.2) this.fire('tear', { a, b, palm: { x: (a.palm.x + b.palm.x) / 2, y: (a.palm.y + b.palm.y) / 2 }, s }, now);
      else if (free && L.length > 3) {
        const same = L.filter(q => q.key === key && q.d > 1.25);
        if (same.length > 3 && Math.abs(cur.ang - same[0].ang) > 1.05 && moved(same[0], .6)) this.fire('wheel', { a, b, palm: { x: (a.palm.x + b.palm.x) / 2, y: (a.palm.y + b.palm.y) / 2 }, s, spin: Math.sign(cur.ang - same[0].ang) }, now);
      }
    } else if (hs.length === 1 && this.near && hs[0].raw !== 'fist') {
      // Avuçlar birleşince kamera çoğu zaman tek el görür
      if (this.pair === 'prayer' || now - this.near < 600) { g = 'prayer'; ab = [hs[0], hs[0]]; }
    }
    if (g !== 'prayer' && this.near && now - this.near > 1200) this.near = null;
    if (g && g === this.pair) { this.pairSeen = now; this.pairHands = ab; this.pairCand = null; return; }
    if (g !== this.pairCand) { this.pairCand = g; this.pairAt = now; }
    if (g ? now - this.pairAt >= T.pairHold : this.pair && now - this.pairSeen > T.pairLose) {
      if (this.pair) this.emit('end', this.pair, null);
      this.pair = g; this.pairSeen = now; this.pairHands = ab;
      if (g) this.emit('start', g, null);
    }
  }
}
