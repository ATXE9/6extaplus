import test from 'node:test';
import assert from 'node:assert/strict';
import { poseHand, POSES } from '../web/js/hands.js';
import { classify, Tracker } from '../web/js/gestures.js';

const S = 90, W = 400;
const at = (h, x, y, k = 1) => ({ w: h.map(p => ({ x: p.x * .09, y: p.y * .09, z: p.z * .09 })), p: h.map(p => ({ x: p.x * S * k + x, y: p.y * S * k + y })) });
const one = ['open', 'fist', 'point', 'victory', 'up', 'down', 'rock', 'ily', 'ok', 'pinch', 'three', 'four', 'pinky', 'call', 'gun'];
const turn = (h, a, m) => h.map(p => { const x = p.x * (m ? -1 : 1); return { x: x * Math.cos(a) - p.y * Math.sin(a), y: x * Math.sin(a) + p.y * Math.cos(a), z: p.z }; });
for (const id of one) test('poz: ' + id, () => {
  for (const m of [0, 1]) for (const a of [-.35, 0, .35]) { const h = at(turn(POSES[id][0], a, m), 200, 400); assert.equal(classify(h.w, h.p), id, `açı ${a} ayna ${m}`); }
});

function run(frames) { const ev = []; const t = new Tracker((e, g) => ev.push(e + ':' + g)); frames.forEach((f, i) => t.update(f, 1000 + i * 33, W)); return { ev, t }; }
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const P = POSES, openH = P.open[0], fist = P.fist[0], pt = P.point[0];

test('tek karelik yanılma büyü başlatmaz', () => assert.deepEqual(run([...rep(8, () => [at(fist, 200, 400)]), [at(pt, 200, 400)], ...rep(5, () => [at(fist, 200, 400)])]).ev, ['start:fist']));
test('nova', () => assert.ok(run([...rep(6, () => [at(fist, 200, 400)]), ...rep(6, () => [at(openH, 200, 400)])]).ev.includes('once:burst')));
test('savurma iki yöne', () => { for (const d of [1, -1]) assert.ok(run(rep(14, i => [at(openH, 200 + d * (i - 7) * 24, 400)])).ev.includes('once:swipe')); });
test('duran ve yavaş kayan el savurma değildir', () => { const { ev } = run(rep(60, i => [at(openH, 100 + i * 3, 400 + Math.sin(i) * 3)])); assert.deepEqual(ev, ['start:open']); });
test('itme', () => assert.ok(run([...rep(6, () => [at(openH, 200, 400)]), ...rep(10, i => [at(openH, 200, 400 + i * 4, 1 + i * .09)])]).ev.includes('once:push')));
test('çember iki yöne', () => { for (const d of [1, -1]) { const { ev } = run(rep(45, i => [at(pt, 200 + Math.cos(d * i * .2) * 80, 400 + Math.sin(d * i * .2) * 80)])); assert.ok(ev.includes('once:circle')); } });
test('düz çizgi ve zikzak çember değildir', () => { assert.ok(!run(rep(40, i => [at(pt, 60 + i * 7, 400)])).ev.includes('once:circle')); assert.ok(!run(rep(60, i => [at(pt, 60 + i * 5, 400 + (i % 12 < 6 ? i % 12 : 12 - i % 12) * 15)])).ev.includes('once:circle')); });
for (const id of ['heart', 'prayer', 'bridge', 'fists', 'frame']) test('iki el: ' + id, () => { const { t } = run(rep(8, () => P[id].map(h => at(h, 200, 400, .6)))); assert.equal(t.pair, id); });
test('avuçlar birleşince tek el kalsa da nilüfer sürer', () => {
  const { t, ev } = run([...rep(8, i => [at(openH, 320 - i * 11, 400, .8), at(openH, 80 + i * 11, 400, .8)]), ...rep(15, () => [at(openH, 200, 400, .8)])]);
  assert.equal(t.pair, 'prayer', ev.join());
});
test('el kaybolunca bütün büyüler biter', () => { const { ev } = run([...rep(8, () => P.bridge.map(h => at(h, 200, 400, .6))), ...rep(20, () => [])]); for (const s of ev.filter(e => e.startsWith('start'))) assert.equal(ev.filter(e => e === s).length, ev.filter(e => e === s.replace('start', 'end')).length, s); });
