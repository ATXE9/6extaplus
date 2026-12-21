// Hazır el pozları: büyü kitabındaki çizimler ve testler için 21 noktalı el üretir.
const MCP = [[-.27, -.93], [-.03, -1], [.19, -.94], [.38, -.8]];
const FAN = [-.16, -.02, .12, .28];

// f = [başparmak, işaret, orta, yüzük, serçe] (1 açık, 0 kapalı)
export function poseHand(f, o = {}) {
  const p = [[0, 0, 0]];
  if (o.pinch) p.push([-.25, -.2, -.05], [-.45, -.5, -.15], [-.5, -.82, -.25], [-.45, -1.1, -.32]);
  else if (f[0]) p.push([-.28, -.2, 0], [-.52, -.45, 0], [-.76, -.66, 0], [-.98, -.84, 0]);
  else p.push([-.25, -.2, 0], [-.4, -.48, -.1], [-.25, -.66, -.28], [-.02, -.7, -.36]);
  for (let i = 0; i < 4; i++) {
    const [x, y] = MCP[i];
    if (i === 0 && o.pinch) {
      p.push([x, y, 0], [-.36, -1.32, -.15], [-.42, -1.28, -.3], [-.45, -1.12, -.36]);
    } else if (f[i + 1]) {
      const a = FAN[i] * (o.spread ?? 1), L = [.95, 1.05, .97, .76][i];
      p.push([x, y, 0]);
      for (const k of [.45, .74, 1]) p.push([x + Math.sin(a) * L * k, y - Math.cos(a) * L * k, 0]);
    } else p.push([x, y, 0], [x, y - .12, -.38], [x, y + .12, -.48], [x, y + .28, -.3]);
  }
  const r = o.rot || 0, c = Math.cos(r), s = Math.sin(r), m = o.mirror ? -1 : 1, k = o.scale || 1;
  return p.map(([x, y, z]) => { x *= m; return { x: (x * c - y * s) * k + (o.x || 0), y: (x * s + y * c) * k + (o.y || 0), z: z * k }; });
}

const O = [1, 1, 1, 1, 1], F = [0, 0, 0, 0, 0];
const two = (f, a, b) => [poseHand(f, { ...a }), poseHand(f, { mirror: true, ...b })];
const TWO = [0, 1, 1, 0, 0];
export const POSES = {
  open: [poseHand(O)], fist: [poseHand(F)], point: [poseHand([0, 1, 0, 0, 0])], two: [poseHand(TWO, { spread: .5 })],
  three: [poseHand([0, 1, 1, 1, 0])], horns: [poseHand([1, 1, 0, 0, 1])], pinch: [poseHand(F, { pinch: true })],
  circle: [poseHand(TWO, { spread: .5 })], burst: [poseHand(O, { spread: 1.7 })], push: [poseHand(O)], twist: [poseHand(O, { rot: .7 })],
  swipe: [poseHand(O)], up: [poseHand(O)], down: [poseHand(O)],
  bridge: two(O, { x: 1.5 }, { x: -1.5 }), fists: two(F, { x: 1 }, { x: -1 }),
  prayer: two(O, { x: .22, rot: -.05, spread: .2 }, { x: -.22, rot: .05, spread: .2 }),
  tear: two(O, { x: 1.2, rot: .25 }, { x: -1.2, rot: -.25 }), rise: two(O, { x: 1.2 }, { x: -1.2 }),
  wheel: two(O, { x: .9, y: .7, rot: .3 }, { x: -.9, y: -.7, rot: -.3 }),
};
// Bilekler çapraz: eller dışa bakar, önkollar altta kesişir
POSES.cross = [poseHand(O, { x: .45, rot: .6, spread: .6 }), poseHand(O, { mirror: true, x: -.45, rot: -.6, spread: .6 })];

const MOTION = { swipe: '↔', circle: '↻', push: '⊙', burst: '✦', twist: '↷', up: '↑', down: '↓', tear: '↔', rise: '↑', wheel: '↻' };
export function drawPose(cv, id, color) {
  const c = cv.getContext('2d'), hands = POSES[id], W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  const all = hands.flat(), xs = all.map(p => p.x), ys = all.map(p => p.y);
  const x0 = Math.min(...xs) - .3, x1 = Math.max(...xs) + .3, y0 = Math.min(...ys) - .25, y1 = Math.max(...ys) + (id === 'cross' ? 1.1 : .25);
  const k = Math.min(W / (x1 - x0), H / (y1 - y0), H / 2.3);
  const X = p => (p.x - (x0 + x1) / 2) * k + W / 2, Y = p => (p.y - (y0 + y1) / 2) * k + H / 2;
  c.lineCap = c.lineJoin = 'round';
  for (const h of hands) {
    const path = ids => { c.beginPath(); ids.forEach((i, n) => n ? c.lineTo(X(h[i]), Y(h[i])) : c.moveTo(X(h[i]), Y(h[i]))); };
    const both = (ids, w, fill) => {
      path(ids); if (fill) c.closePath();
      c.strokeStyle = '#10201f'; c.lineWidth = (w + .1) * k; c.stroke();
      c.strokeStyle = c.fillStyle = color; c.lineWidth = w * k; c.stroke(); if (fill) c.fill();
    };
    const bent = f => h[f + 1].z < -.3;
    for (const f of [5, 9, 13, 17]) if (!bent(f)) both([f, f + 1, f + 2, f + 3], .2);
    if (id === 'cross') { const [a, b] = [h[0], h[9]]; h[21] = { x: a.x * 2.15 - b.x * 1.15, y: a.y * 2.15 - b.y * 1.15 }; both([0, 21], .42); h.length = 21; }
    both([0, 1, 5, 9, 13, 17], .16, true);
    for (const f of [17, 13, 9, 5]) if (bent(f)) both([f + 1, f + 3], .2);
    both([1, 2, 3, 4], .2);
  }
  if (MOTION[id]) {
    c.font = `bold ${H * .4}px sans-serif`; c.textAlign = 'right'; c.textBaseline = 'top';
    c.strokeStyle = '#10201f'; c.lineWidth = H * .08; c.strokeText(MOTION[id], W - 4, 2);
    c.fillStyle = '#ffd25e'; c.fillText(MOTION[id], W - 4, 2);
  }
}
