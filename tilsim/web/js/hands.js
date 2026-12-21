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
export const POSES = {
  open: [poseHand(O)], fist: [poseHand(F)], burst: [poseHand(O, { spread: 1.7 })],
  point: [poseHand([0, 1, 0, 0, 0])], victory: [poseHand([0, 1, 1, 0, 0], { spread: 1.6 })],
  up: [poseHand([1, 0, 0, 0, 0], { rot: .87 })], down: [poseHand([1, 0, 0, 0, 0], { rot: -2.27 })],
  rock: [poseHand([0, 1, 0, 0, 1])], ily: [poseHand([1, 1, 0, 0, 1])],
  ok: [poseHand([0, 0, 1, 1, 1], { pinch: true })], pinch: [poseHand(F, { pinch: true })],
  three: [poseHand([0, 1, 1, 1, 0])], four: [poseHand([0, 1, 1, 1, 1])],
  pinky: [poseHand([0, 0, 0, 0, 1])], call: [poseHand([1, 0, 0, 0, 1])], gun: [poseHand([1, 1, 0, 0, 0])],
  swipe: [poseHand(O, { rot: .5 })], circle: [poseHand([0, 1, 0, 0, 0])], push: [poseHand(O)],
  bridge: two(O, { x: 1.5 }, { x: -1.5 }), fists: two(F, { x: 1 }, { x: -1 }),
  prayer: two(O, { x: .22, rot: -.05, spread: .2 }, { x: -.22, rot: .05, spread: .2 }),
  frame: [poseHand([1, 1, 0, 0, 0], { x: 1.5, y: .3 }), poseHand([1, 1, 0, 0, 0], { x: -1.5, y: -1.6, rot: Math.PI })],
  heart: null,
};
// Kalp: iki elin işaret ve başparmak uçları birleşir.
{
  const h = poseHand([1, 1, 1, 1, 1], { x: 1.05 });
  h[6] = { x: .6, y: -1.32, z: 0 }; h[7] = { x: .25, y: -1.38, z: 0 }; h[8] = { x: .04, y: -1.15, z: 0 };
  h[2] = { x: .55, y: -.42, z: 0 }; h[3] = { x: .28, y: -.3, z: 0 }; h[4] = { x: .04, y: -.12, z: 0 };
  for (let f = 1; f < 4; f++) for (let j = 1; j < 4; j++) {
    const b = h[5 + f * 4]; h[5 + f * 4 + j] = { x: b.x - [0, .3, .62, .85][j], y: b.y - [0, .36, .42, .25][j], z: .1 };
  }
  POSES.heart = [h, h.map(p => ({ x: -p.x, y: p.y, z: p.z }))];
}

const MOTION = { swipe: '↔', circle: '↻', push: '⊙', burst: '✦' };
export function drawPose(cv, id, color) {
  const c = cv.getContext('2d'), hands = POSES[id], W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  const all = hands.flat(), xs = all.map(p => p.x), ys = all.map(p => p.y);
  const x0 = Math.min(...xs) - .3, x1 = Math.max(...xs) + .3, y0 = Math.min(...ys) - .25, y1 = Math.max(...ys) + .25;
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
