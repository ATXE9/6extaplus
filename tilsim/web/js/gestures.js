// El noktalarından büyü hareketi tanıma. Ekrandan bağımsızdır; test edilebilir.
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const straight = (a, b, c) => { // 1: düz, -1: katlanmış
  const u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [c.x - b.x, c.y - b.y, c.z - b.z];
  return (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
};

// w: gerçek ölçekli 3B noktalar, p: ekran pikselindeki noktalar
export function fingers(w) {
  const palm = d3(w[0], w[9]);
  const ext = [5, 9, 13, 17].map(m =>
    straight(w[m], w[m + 1], w[m + 3]) > .6 && d3(w[m + 3], w[0]) > d3(w[m + 1], w[0]) * 1.08);
  const thumb = straight(w[2], w[3], w[4]) > .7 && d3(w[4], w[5]) > palm * .55 &&
    d3(w[4], w[17]) > d3(w[2], w[17]) * 1.1;
  const pinch = d3(w[4], w[8]) < palm * .36 && d3(w[8], w[0]) > palm * 1.12;
  return { f: [thumb, ...ext], pinch, palm };
}

export function classify(w, p) {
  const { f, pinch } = fingers(w);
  const [t, i, m, r, k] = f, n = f.slice(1).filter(Boolean).length;
  if (pinch) { if (m && r && k) return 'ok'; if (!m && !r && !k) return 'pinch'; }
  if (n === 4) return t ? 'open' : 'four';
  if (i && m && r) return 'three';
  if (i && m && !r && !k) return t ? 'three' : 'victory';
  if (i && !m && !r && k) return t ? 'ily' : 'rock';
  if (i && !m && !r && !k) return t ? 'gun' : 'point';
  if (!i && !m && !r && k) return t ? 'call' : 'pinky';
  if (n === 0) {
    if (t) {
      const dy = (p[4].y - p[2].y) / (d2(p[4], p[2]) || 1);
      if (dy < -.6) return 'up';
      if (dy > .6) return 'down';
    }
    return 'fist';
  }
  return null;
}

export function palmOf(p) {
  const ids = [0, 5, 9, 13, 17];
  return { x: ids.reduce((a, j) => a + p[j].x, 0) / 5, y: ids.reduce((a, j) => a + p[j].y, 0) / 5 };
}
// El çevrilince küçülmesin diye iki ölçünün büyüğü alınır.
const sizeOf = p => Math.max(d2(p[0], p[9]), d2(p[5], p[17]) * 1.45);

const HOLD = 3, LOSE = 5;
export class Tracker {
  constructor(emit) { this.emit = emit; this.hands = []; this.next = 1; this.pair = null; this.pairN = 0; this.pairMiss = 0; this.pairCand = null; this.near = null; }

  // list: [{w, p}], now: ms, W: ekran genişliği
  update(list, now, W) {
    const free = new Set(this.hands), out = [];
    for (const { w, p } of list) {
      const palm = palmOf(p), s = sizeOf(p);
      let best = null, bd = Math.max(s * 3, W * .3);
      for (const h of free) { const d = d2(h.palm, palm); if (d < bd) { bd = d; best = h; } }
      if (best) free.delete(best);
      const h = best || { id: this.next++, hist: [], trail: [], g: null, cand: null, n: 0, miss: 0, cool: {}, lastFist: -1e9 };
      Object.assign(h, { w, p, palm, s, seen: now, dir: Math.atan2(p[9].y - p[0].y, p[9].x - p[0].x) });
      out.push(h);
    }
    for (const h of free) { // kısa süreli kayıpları affet
      if (now - h.seen < 180) { h.ghost = true; out.push(h); }
      else if (h.g) this.emit('end', h.g, h);
    }
    for (const h of out) {
      if (h.seen !== now) continue;
      h.ghost = false;
      const raw = classify(h.w, h.p); h.raw = raw;
      if (raw === h.g) { h.miss = 0; h.cand = null; h.n = 0; }
      else {
        if (raw && raw === h.cand) h.n++; else { h.cand = raw; h.n = 1; }
        h.miss++;
        if (raw && h.n >= HOLD) this.set(h, raw, now);
        else if (h.miss >= LOSE && h.g) this.set(h, null, now);
      }
      this.motion(h, now, W);
    }
    this.hands = out;
    this.two(out.filter(h => !h.ghost), now);
  }

  set(h, g, now) {
    if (h.g) this.emit('end', h.g, h);
    if (h.g === 'fist') h.lastFist = now;
    h.g = g; h.n = 0; h.miss = 0; h.cand = null;
    if (g) this.emit('start', g, h);
    if (g === 'open' && now - h.lastFist < 500) this.fire(h, 'burst', now, 700);
  }
  fire(h, g, now, cool) {
    if (now - (h.cool[g] || -1e9) < cool) return;
    h.cool[g] = now; this.emit('once', g, h);
  }

  motion(h, now, W) {
    const H = h.hist;
    H.push({ x: h.palm.x, y: h.palm.y, s: h.s, t: now, open: h.raw === 'open' || h.raw === 'four' });
    while (H.length && now - H[0].t > 450) H.shift();
    const a = H[0], dt = now - a.t, dx = h.palm.x - a.x, dy = h.palm.y - a.y;
    const allOpen = H.length > 3 && H.filter(q => q.open).length >= H.length * .7;
    if (allOpen && Math.abs(dx) > Math.max(h.s * 1.9, W * .28) && Math.abs(dx) > Math.abs(dy) * 1.8) {
      h.sweep = Math.sign(dx); this.fire(h, 'swipe', now, 900); H.length = 0;
    } else if (allOpen && dt > 120 && h.s > a.s * 1.4 && Math.hypot(dx, dy) < h.s * .9) {
      this.fire(h, 'push', now, 1000); H.length = 0;
    }
    // Havada çember: yolun toplam dönüşü bir tura yaklaşınca
    const T = h.trail, tip = h.p[8];
    if (h.g !== 'point' && h.raw !== 'point') { T.length = 0; return; }
    if (!T.length || d2(T[T.length - 1], tip) > h.s * .1) T.push({ x: tip.x, y: tip.y, t: now });
    while (T.length && now - T[0].t > 2200) T.shift();
    if (T.length < 9) return;
    let turn = 0, i = T.length - 1;
    for (; i >= 2; i--) {
      const a1 = Math.atan2(T[i].y - T[i - 1].y, T[i].x - T[i - 1].x), a0 = Math.atan2(T[i - 1].y - T[i - 2].y, T[i - 1].x - T[i - 2].x);
      turn += Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      if (Math.abs(turn) > 5.3) break;
    }
    if (Math.abs(turn) <= 5.3) return;
    const seg = T.slice(Math.max(0, i - 2)), xs = seg.map(q => q.x), ys = seg.map(q => q.y);
    const w = Math.max(...xs) - Math.min(...xs), hh = Math.max(...ys) - Math.min(...ys);
    if (Math.min(w, hh) > h.s * .7 && Math.min(w, hh) / Math.max(w, hh) > .4 && d2(seg[0], tip) < Math.max(w, hh) * .7) {
      h.ring = { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, r: (w + hh) / 4, dir: Math.sign(turn) };
      this.fire(h, 'circle', now, 1200); T.length = 0;
    }
  }

  static pairOf(a, b) {
    const s = (a.s + b.s) / 2, d = d2(a.palm, b.palm);
    const spread = h => ['open', 'four'].includes(h.raw) || ['open', 'four'].includes(h.g);
    const it = d2(a.p[8], b.p[8]), tt = d2(a.p[4], b.p[4]);
    const midI = (a.p[8].y + b.p[8].y) / 2, midT = (a.p[4].y + b.p[4].y) / 2;
    if (it < s * .55 && tt < s * .55 && midT - midI > s * .4 && d > s * .8) return 'heart';
    if (spread(a) && spread(b)) return d < s * 1.05 ? 'prayer' : d > s * 1.5 ? 'bridge' : null;
    if (a.g === 'fist' && b.g === 'fist') return 'fists';
    if (a.g === 'gun' && b.g === 'gun') return 'frame';
    return null;
  }

  two(hs, now) {
    let g = null;
    if (hs.length === 2) {
      g = Tracker.pairOf(hs[0], hs[1]);
      this.near = d2(hs[0].palm, hs[1].palm) < (hs[0].s + hs[1].s) * .95 && hs.every(h => ['open', 'four'].includes(h.raw)) ? now : null;
    } else if (hs.length === 1 && this.near && ['open', 'four', null].includes(hs[0].raw)) {
      // Eller birleşince kamera çoğu zaman tek el görür: yakınlaşma sonrası tek el = birleşik avuç
      if (this.pair === 'prayer' || now - this.near < 500) g = 'prayer';
    } else if (hs.length === 1) this.near = null;
    const ab = hs.length === 2 ? hs : hs.length === 1 && g ? [hs[0], hs[0]] : null;
    if (g === this.pair) { this.pairMiss = 0; this.pairN = 0; if (g) this.pairHands = ab; return; }
    if (g && g === this.pairCand) this.pairN++; else { this.pairCand = g; this.pairN = 1; }
    this.pairMiss++;
    if ((g && this.pairN >= HOLD) || (!g && this.pairMiss >= LOSE)) {
      if (this.pair) this.emit('end', this.pair, null);
      this.pair = g; this.pairN = this.pairMiss = 0; this.pairHands = ab || this.pairHands;
      if (g) this.emit('start', g, null);
    }
  }
}
