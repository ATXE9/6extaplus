import test from 'node:test';
import assert from 'node:assert/strict';
import { poseHand, POSES as P } from '../web/js/hands.js';
import { classify, measure, Tracker } from '../web/js/gestures.js';

// Telefon koşulları: 8, 15 ve 30 kare/sn; noktalarda titreme
const S = 70, RATES = [8, 15, 30];
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
const jit = (h, n) => h.map(p => ({ x: p.x + rnd() * n, y: p.y + rnd() * n, z: p.z + rnd() * n * 2 }));
const at = (h, x, y, k = 1, n = .06) => { h = jit(h, n); return { w: h.map(p => ({ x: p.x * .09, y: p.y * .09, z: p.z * .09 })), p: h.map(p => ({ x: p.x * S * k + x, y: p.y * S * k + y })) }; };
const turn = (h, a, m) => h.map(p => { const x = p.x * (m ? -1 : 1); return { x: x * Math.cos(a) - p.y * Math.sin(a), y: x * Math.sin(a) + p.y * Math.cos(a), z: p.z }; });
const O = P.open[0], F = P.fist[0], I = P.point[0], V = P.two[0];
// sahne(t saniye) -> eller
function run(fps, sec, scene) {
  const ev = [], t = new Tracker((e, g) => ev.push(e + ':' + g));
  for (let i = 0; i <= sec * fps; i++) t.update(scene(i / fps), 1000 + i * 1000 / fps);
  return { ev, t, once: ev.filter(e => e.startsWith('once')).map(e => e.slice(5)) };
}
const go = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const each = (name, f) => { for (const fps of RATES) test(`${name} (${fps} kare/sn)`, () => { for (let k = 0; k < 8; k++) f(fps, k); }); };

for (const id of ['open', 'fist', 'point', 'two', 'three', 'horns', 'pinch']) test('poz: ' + id, () => {
  for (let k = 0; k < 10; k++) for (const m of [0, 1]) for (const a of [-.6, 0, .6]) assert.equal(classify(measure(at(turn(P[id][0], a, m), 0, 0).w)), id);
});
test('başparmağın yeri sonucu değiştirmez', () => {
  for (const [f, id] of [[[1, 1, 1], 'open'], [[1, 0, 0], 'point'], [[1, 1, 0], 'two']]) for (const t of [0, 1]) {
    const h = poseHand([t, f[0], f[1], f[2], f[2]]); assert.equal(classify(measure(h)), id);
  }
});
each('duran el hareket büyüsü yapmaz', fps => { for (const h of [O, F, I, V]) assert.deepEqual(run(fps, 4, t => [at(h, 200 + Math.sin(t * 2) * 12, 400)]).once, []); });
each('yavaş gezinen el hareket büyüsü yapmaz', fps => assert.deepEqual(run(fps, 4, t => [at(O, 110 + t * 45, 400)]).once, []));
each('nova', fps => assert.deepEqual(run(fps, 1.6, t => [at(t < .8 ? F : O, 200, 400)]).once, ['burst']));
each('yana savurma', (fps, k) => { const d = k % 2 ? 1 : -1; assert.deepEqual(run(fps, 1.8, t => [at(O, 200 + d * (go(t, .5, .95) - .5) * 210, 400)]).once, ['swipe']); });
each('savururken el kadrajdan çıkarsa da sayılır', fps => assert.deepEqual(run(fps, 1.8, t => t > .85 ? [] : [at(O, 100 + go(t, .4, .9) * 260, 400)]).once, ['swipe']));
each('yukarı ve aşağı', fps => { for (const [d, id] of [[-1, 'up'], [1, 'down']]) assert.deepEqual(run(fps, 1.8, t => [at(O, 200, 400 + d * (go(t, .5, .95) - .5) * 210)]).once, [id]); });
each('itme', fps => assert.deepEqual(run(fps, 1.6, t => [at(O, 200, 400 + go(t, .5, .9) * 30, 1 + go(t, .5, .9) * .6)]).once, ['push']));
each('bilek bükme', fps => assert.deepEqual(run(fps, 1.6, t => [at(turn(O, go(t, .5, .95) * 1.4 - .3), 200, 400)]).once, ['twist']));
each('avucu ters çevirme', fps => assert.deepEqual(run(fps, 1.6, t => [at(O.map(p => ({ ...p, x: p.x * Math.cos(go(t, .5, .95) * Math.PI), z: p.x * Math.sin(go(t, .5, .95) * Math.PI) })), 200, 400)]).once, ['twist']));
each('çember: parmak, iki parmak, açık el', (fps, k) => {
  const d = k % 2 ? 1 : -1; for (const h of [I, V, O]) for (const r of [60, 95]) for (const w of [4.2, 6.5]) {
    const { once } = run(fps, 7.6 / w, t => [at(h, 200 + Math.cos(d * t * w) * r, 400 + Math.sin(d * t * w) * r)]); assert.deepEqual(once, ['circle'], `yarıçap ${r} hız ${w}`);
  }
});
each('bir el ileride dururken öteki çember çizer', fps => assert.ok(run(fps, 1.6, t => [at(O, 90, 420), at(V, 280 + Math.cos(t * 5) * 65, 400 + Math.sin(t * 5) * 65)]).once.includes('circle')));
each('zikzak çember değildir', fps => assert.ok(!run(fps, 3, t => [at(I, 80 + t * 75, 400 + Math.abs(t * 2.5 % 2 - 1) * 90)]).once.includes('circle')));
for (const id of ['bridge', 'prayer', 'cross', 'fists']) each('iki el tutma: ' + id, fps => { const { t, once } = run(fps, 1.5, () => P[id].map(h => at(h, 200, 400, .8))); assert.equal(t.pair, id); assert.deepEqual(once, []); });
each('avuçlar birleşince tek el görünse de nilüfer', fps => { const { t } = run(fps, 2, t => { const x = 110 - go(t, .3, .9) * 85; return x < 35 ? [at(O, 200, 400)] : [at(O, 200 + x, 400), at(turn(O, 0, 1), 200 - x, 400)]; }); assert.equal(t.pair, 'prayer'); });
each('yarık: elleri iki yana açma', fps => { const { once } = run(fps, 1.8, t => { const x = 45 + go(t, .5, 1) * 100; return [at(O, 200 + x, 400), at(turn(O, 0, 1), 200 - x, 400)]; }); assert.deepEqual(once, ['tear']); });
each('deniz: iki eli kaldırma', fps => { const { once } = run(fps, 1.8, t => { const y = 500 - go(t, .5, 1) * 220; return [at(O, 300, y), at(turn(O, 0, 1), 100, y)]; }); assert.deepEqual(once, ['rise']); });
each('takımyıldız: iki eli döndürme', fps => { const { once } = run(fps, 1.8, t => { const a = go(t, .4, 1.3) * 1.7 - .5; return [at(O, 200 + Math.cos(a) * 100, 400 + Math.sin(a) * 100), at(turn(O, 0, 1), 200 - Math.cos(a) * 100, 400 - Math.sin(a) * 100)]; }); assert.equal(once[0], 'wheel'); assert.equal(once.length, 1); });
each('bir iki kare kayıp büyüyü bozmaz', fps => { let n = 0; const { ev } = run(fps, 3, () => ++n % 6 === 0 ? [] : [at(O, 200, 400)]); assert.deepEqual(ev, ['start:open']); });
each('el gidince her büyü biter', fps => { const { ev } = run(fps, 3, t => t < 1 ? P.bridge.map(h => at(h, 200, 400, .8)) : []); assert.equal(ev.filter(e => e.startsWith('start')).length, ev.filter(e => e.startsWith('end')).length); });
