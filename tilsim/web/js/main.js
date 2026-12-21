import { FilesetResolver, HandLandmarker } from '../lib/vision_bundle.mjs';
import { Tracker } from './gestures.js';
import { SPELLS, drawInk } from './spells.js';
import { Particles } from './fx.js';
import { POSES, drawPose } from './hands.js';
import { play, unlock, suspend, sound } from './sound.js';

const $ = id => document.getElementById(id), cam = $('cam'), cv = $('fx'), c = cv.getContext('2d');
const IDS = Object.keys(SPELLS);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* kayıt kapalı */ } } };
const found = new Set(store.get('found', []).filter(i => SPELLS[i]));
const G = { P: new Particles(), W: 0, H: 0, waves: [], ink: [], now: 0, shake: 0, video: false, play };
let facing = 'user', stream = null, detector = null, running = false, wanted = false, busy = null, task = null, lastVid = -1, lastDetect = 0, dpr = 1, nameT = 0;
let still = 0, unseen = 0;
const live = new Map(); // etkin sürekli büyüler

function resize() {
  G.W = innerWidth; G.H = innerHeight; cv.width = G.W * dpr; cv.height = G.H * dpr;
}
dpr = Math.min(devicePixelRatio || 1, 1.75); addEventListener('resize', resize); resize();

// Video ekranı "cover" ile kaplar; el noktalarını aynı yere taşı.
function view() {
  const vw = cam.videoWidth || 640, vh = cam.videoHeight || 480, k = Math.max(G.W / vw, G.H / vh);
  return { w: vw * k, h: vh * k, x: (G.W - vw * k) / 2, y: (G.H - vh * k) / 2 };
}
function toScreen(lm, v, r) {
  const m = facing === 'user';
  return lm.map(p => { const x = r.x + p.x * r.w, y = r.y + p.y * r.h; return { x: v.x + (m ? 1 - x : x) * v.w, y: v.y + y * v.h }; });
}
// Algılayıcıya giden kare: ekranda görünen bölüm (el daha büyük görünür) ve karanlıkta parlatılmış hâli
const feed = document.createElement('canvas'), fx = feed.getContext('2d'), probe = document.createElement('canvas'), px = probe.getContext('2d', { willReadFrequently: true });
probe.width = probe.height = 16;
let gain = 1, gainAt = 0;
function grab(ts, v) {
  const vw = cam.videoWidth, vh = cam.videoHeight, pad = .08, x0 = Math.max(0, -v.x / v.w - pad), x1 = Math.min(1, (G.W - v.x) / v.w + pad), y0 = Math.max(0, -v.y / v.h - pad), y1 = Math.min(1, (G.H - v.y) / v.h + pad);
  const r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, k = Math.min(1, 640 / Math.max(r.w * vw, r.h * vh)), w = Math.round(r.w * vw * k), h = Math.round(r.h * vh * k);
  if (feed.width !== w || feed.height !== h) { feed.width = w; feed.height = h; }
  if (ts - gainAt > 400) {
    gainAt = ts; px.drawImage(cam, r.x * vw, r.y * vh, r.w * vw, r.h * vh, 0, 0, 16, 16);
    const d = px.getImageData(0, 0, 16, 16).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    const want = Math.max(1, Math.min(4, 105 / (sum / 256 + 1))); gain += (want - gain) * .6; if (gain < 1.12) gain = 1;
  }
  fx.filter = gain > 1 ? `brightness(${gain.toFixed(2)})` : 'none';
  fx.drawImage(cam, r.x * vw, r.y * vh, r.w * vw, r.h * vh, 0, 0, w, h);
  return r;
}
G.drawVideo = (x, dx, dy) => { const v = view(); x.save(); x.translate(dx, dy); if (facing === 'user') { x.translate(G.W, 0); x.scale(-1, 1); } x.drawImage(cam, v.x, v.y, v.w, v.h); x.restore(); };

const tracker = new Tracker((ev, id, h) => {
  const S = SPELLS[id]; if (!S) return;
  window.__log?.push(`${ev}:${id}`);
  const key = S.two ? id : id + (h ? h.id : '');
  if (ev === 'once') { still = .7; cast(id); S.once(h, G); }
  else if (ev === 'start') { live.set(key, { id, h, t: 0, st: {}, cast: false }); }
  else { const L = live.get(key); if (L) { if (L.cast) S.end?.(L.st, G); live.delete(key); } }
});

function cast(id) {
  const S = SPELLS[id]; play(S.s);
  $('name').textContent = S.n; $('name').style.color = S.c; $('name').classList.add('on'); nameT = 1.6;
  if (!found.has(id)) { found.add(id); store.set('found', [...found]); count(); }
  if (task && task.id === id) { task.combo++; task.score += 100 + Math.min(task.combo - 1, 10) * 20; setTimeout(() => play('good'), 120); nextTarget(); }
}
const count = () => { $('count').textContent = `${found.size}/${IDS.length} büyü`; };

// Algılama yavaşsa GPU/CPU'nun hızlı olanını bir kez dene ve seç
const speed = { n: 0, sum: 0, gpu: 0, done: false };
function pace(ms) {
  if (speed.done || ++speed.n <= 4) return; // ilk kareler ısınma
  speed.sum += ms; if (speed.n < 14) return;
  const avg = speed.sum / 10, was = detector; speed.n = speed.sum = 0;
  const to = was.gpu && !speed.gpu && avg > 70 ? 'CPU' : !was.gpu && speed.gpu && avg > speed.gpu ? 'GPU' : null;
  if (was.gpu) speed.gpu = avg;
  if (!to) { speed.done = true; return; }
  if (to === 'GPU') speed.done = true;
  makeDetector(to).then(() => setTimeout(() => was.close(), 0)).catch(e => { console.warn(e); detector = was; speed.done = true; });
}

function frame(ts) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ts - G.now) / 1000 || .016); G.now = ts;
  if (detector && cam.readyState >= 2 && cam.currentTime !== lastVid && ts - lastDetect > 24) {
    lastVid = cam.currentTime; lastDetect = ts;
    try {
      const v = view(), area = grab(ts, v), t0 = performance.now(), r = detector.detectForVideo(feed, ts); pace(performance.now() - t0);
      G.video = true;
      tracker.update(r.landmarks.map((l, i) => ({ p: toScreen(l, v, area), w: r.worldLandmarks[i] })), ts);
    } catch (e) { console.error(e); if (detector.gpu) { detector = null; makeDetector('CPU').catch(fail); } else fail(e); }
  }
  draw(dt); hint(dt); quality(dt); tickTask(dt);
  if (nameT > 0 && !live.size) { nameT -= dt; if (nameT <= 0) $('name').classList.remove('on'); }
}

function draw(dt) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, G.W, G.H);
  if (G.shake > 0) { G.shake -= dt; const k = G.shake * 26; c.translate((Math.random() - .5) * k, (Math.random() - .5) * k); }
  const pair = tracker.pair;
  if (still > 0) still -= dt;
  drawHands(c); drawInk(c, G);
  for (const L of live.values()) {
    const S = SPELLS[L.id];
    if (pair && !S.two) continue; // iki el büyüsü tek el büyülerini bastırır
    // Savurma sürerken poz büyüsü araya girmesin
    if (!L.cast && !S.two && (still > 0 || (L.id !== 'point' && Math.hypot(L.h.vx, L.h.vy) * 1000 > L.h.s * 3))) continue;
    if (!L.cast && S.two && still > 0) continue;
    L.t += dt;
    // Tek el büyüsü, iki el büyüsüne geçişte yanlışlıkla sayılmasın diye biraz bekler.
    if (!L.cast) { if (!S.two && L.t < (tracker.hands.length > 1 ? .3 : L.id === 'point' ? 0 : .12)) continue; L.cast = true; cast(L.id); }
    c.save();
    if (S.two) { const [a, b] = tracker.pairHands; if (a && b) S.tick2(c, a, b, L.t, dt, G, L.st); } else S.tick(c, L.h, L.t, dt, G, L.st);
    c.restore();
  }
  let n = 0;
  for (const w of G.waves) { if (w.w > 0) { w.w -= dt; G.waves[n++] = w; continue; } w.t = (w.t || 0) + dt; if (w.t >= w.l) continue; c.save(); w.d(c, w.t / w.l, dt); c.restore(); G.waves[n++] = w; }
  // Çizim sırasında eklenen dalgaları koru
  G.waves.length = n;
  G.P.step(dt); G.P.draw(c);
}

// Oyuncu elinin görüldüğünü anlasın: eklemlerde küçük ışıklar ve gerektiğinde ipucu
const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
function drawHands(c) {
  c.strokeStyle = '#fff3d0'; c.fillStyle = '#fff3d0'; c.lineWidth = 1.5;
  for (const h of tracker.hands) {
    if (h.ghost) continue;
    c.globalAlpha = .35; for (const b of BONES) { c.beginPath(); for (const i of b) c.lineTo(h.p[i].x, h.p[i].y); c.stroke(); }
    c.globalAlpha = .9; for (const i of [4, 8, 12, 16, 20]) { c.beginPath(); c.arc(h.p[i].x, h.p[i].y, 3, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
}
function hint(dt) {
  const hs = tracker.hands, big = hs.some(h => h.s > Math.min(G.W, G.H) * .42); unseen = hs.length ? 0 : unseen + dt;
  const msg = unseen > 1.2 ? 'Elini kameraya göster. Işık yüzüne ve ellerine vursun' : big ? 'Elin çok yakın, biraz uzaklaştır' : '';
  if (msg !== $('hint').textContent) $('hint').textContent = msg; $('hint').hidden = !msg || nameT > 0;
}

// Yavaş telefonda çözünürlüğü ve parçacık sayısını düşür
let qT = 0, qN = 0;
function quality(dt) { qT += dt; qN++; if (qT < 3) return; const fps = qN / qT; qT = qN = 0; if (fps < 24 && G.P.max > 250) { G.P.max -= 150; dpr = Math.max(.8, dpr - .3); resize(); } }

// --- Görev modu ---
function nextTarget() {
  const pool = IDS.filter(i => i !== 'prayer' && i !== task.id); task.id = pool[Math.random() * pool.length | 0]; task.left = 12;
  const S = SPELLS[task.id], T = $('target'); T.querySelector('b').textContent = S.n; T.querySelector('span').textContent = S.how; drawPose(T.querySelector('canvas'), task.id, '#e85f41');
}
function setTask(on) {
  task = on ? { t: 60, score: 0, combo: 0, id: null } : null;
  $('target').hidden = $('score').hidden = !on; $('count').hidden = on; $('bTask').textContent = on ? 'Görevi bitir' : 'Görev'; $('over').hidden = true;
  if (on) nextTarget();
}
function tickTask(dt) {
  if (!task || !$('over').hidden || !$('book').hidden) return;
  task.t -= dt; task.left -= dt; if (task.left <= 0) { task.combo = 0; nextTarget(); }
  $('score').textContent = `${Math.max(0, Math.ceil(task.t))} sn, ${task.score} puan`;
  if (task.t <= 0) {
    const best = store.get('best', 0), s = task.score; setTask(false); store.set('best', Math.max(best, s)); play('end');
    $('oText').textContent = s > best ? 'Yeni rekor!' : 'Süre doldu'; $('oScore').textContent = s; $('oBest').textContent = `En iyi: ${Math.max(best, s)}`; $('over').hidden = false;
  }
}

// --- Kamera ve algılayıcı ---
async function makeDetector(delegate) {
  const files = { wasmLoaderPath: new URL('lib/vision_wasm_internal.js', document.baseURI).href, wasmBinaryPath: new URL('lib/vision_wasm_internal.wasm', document.baseURI).href };
  const d = await HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'lib/hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .4, minHandPresenceConfidence: .4, minTrackingConfidence: .4 });
  d.gpu = delegate === 'GPU'; detector = d; return d;
}
async function openCam() {
  try { await startCam(); } catch (e) { e.cam = true; throw e; }
}
async function startCam() {
  closeCam();
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  if (document.hidden) { s.getTracks().forEach(t => t.stop()); throw new DOMException('hidden', 'AbortError'); }
  stream = s; cam.srcObject = s; cam.classList.toggle('mir', facing === 'user'); await cam.play();
}
function closeCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; G.video = false; tracker.reset(); live.clear(); }
function begin() {
  return busy ||= (async () => {
    const go = $('go'); go.disabled = true; go.textContent = 'Kamera açılıyor…'; $('msg').hidden = $('settings').hidden = true;
    try {
      await openCam();
      if (!detector) { go.textContent = 'Büyüler hazırlanıyor…'; try { await makeDetector(new URLSearchParams(location.search).has('cpu') ? 'CPU' : 'GPU'); } catch (e) { console.warn(e); await makeDetector('CPU'); } }
      wanted = true; $('start').hidden = true; $('hud').hidden = false; count();
      if (!running) { running = true; requestAnimationFrame(frame); }
    } catch (e) { fail(e); } finally { go.disabled = false; go.textContent = 'Kamerayı aç ve başla'; busy = null; }
  })();
}
function fail(e) {
  console.error(e); running = false; closeCam(); $('hud').hidden = true; $('book').hidden = $('over').hidden = true; $('start').hidden = false; $('msg').hidden = false;
  if (e.name === 'AbortError') { $('msg').hidden = true; return; }
  const deny = e.name === 'NotAllowedError'; $('settings').hidden = !(deny && location.host === 'tilsim.local');
  $('msg').textContent = deny ? 'Kamera izni verilmedi. Ellerini görebilmem için izin ver, sonra yeniden dene.' : e.cam ? 'Kamera açılamadı. Kamerayı kullanan başka uygulama varsa kapatıp yeniden dene.' : 'El algılama başlatılamadı. Google Play’den Android System WebView’i güncelleyip yeniden dene.';
}
$('go').onclick = () => { unlock(); begin(); };
$('settings').onclick = () => { location.href = 'tilsim-ayar://ac'; };
$('flip').onclick = async () => { if (busy) return; const old = facing; facing = facing === 'user' ? 'environment' : 'user'; busy = openCam().catch(async () => { facing = old; await openCam(); }).catch(fail).finally(() => { busy = null; }); };
$('bSound').onclick = () => { sound.on = !sound.on; $('bSound').textContent = sound.on ? 'Ses açık' : 'Ses kapalı'; };
$('bTask').onclick = () => setTask(!task); $('oAgain').onclick = () => setTask(true); $('oFree').onclick = () => { $('over').hidden = true; };
$('bClose').onclick = () => { $('book').hidden = true; };
$('bBook').onclick = () => {
  const L = $('list'); L.textContent = '';
  const add = (title, ids) => { const h = document.createElement('h3'); h.textContent = title; L.append(h); for (const id of ids) { const S = SPELLS[id], d = document.createElement('div'); d.className = 'sp'; d.innerHTML = `<canvas width="144" height="144"></canvas><div><b>${S.n}</b><p>${S.how}</p></div>${found.has(id) ? '<i>Yapıldı</i>' : ''}`; L.append(d); drawPose(d.firstChild, id, S.c); } };
  const duo = i => SPELLS[i].two || SPELLS[i].duo, mov = IDS.filter(i => SPELLS[i].once && !duo(i)), two = IDS.filter(duo);
  add('Tek el', IDS.filter(i => !SPELLS[i].once && !duo(i))); add('Tek elle hareket', mov); add('İki el', two); $('book').hidden = false; $('book').scrollTop = 0;
};
window.onBack = () => { for (const i of ['book', 'over']) if (!$(i).hidden) { $(i).hidden = true; return true; } if (task) { setTask(false); return true; } return false; };
document.addEventListener('visibilitychange', () => {
  if (!wanted) return;
  if (document.hidden) { running = false; closeCam(); suspend(); } else { if (sound.on) unlock(); begin(); }
});

// Açılış çizimi: avuçtan çıkan petek
{ const l = $('logo'), x = l.getContext('2d'); const h = POSES.open[0], k = 175, p = h.map(q => ({ x: 330 + q.x * k, y: 505 + q.y * k })); drawPose(l, 'open', '#f4e8cc');
  x.globalCompositeOperation = 'destination-over'; SPELLS.open.tick(x, { p, palm: { x: 320, y: 312 }, s: 104, dir: -Math.PI / 2 }, 9, 0, G); }
if (new URLSearchParams(location.search).has('test')) window.__t = { G, tracker, live, SPELLS, setTask, get task() { return task; }, draw, count, stop() { running = false; }, get detector() { return detector; } };
