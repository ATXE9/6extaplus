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
function toScreen(lm, v) {
  const m = facing === 'user';
  return lm.map(p => ({ x: v.x + (m ? 1 - p.x : p.x) * v.w, y: v.y + p.y * v.h }));
}
G.drawVideo = (x, dx, dy) => { const v = view(); x.save(); x.translate(dx, dy); if (facing === 'user') { x.translate(G.W, 0); x.scale(-1, 1); } x.drawImage(cam, v.x, v.y, v.w, v.h); x.restore(); };

const tracker = new Tracker((ev, id, h) => {
  const S = SPELLS[id]; if (!S) return;
  const key = S.two ? id : id + (h ? h.id : '');
  if (ev === 'once') { cast(id); S.once(h, G); }
  else if (ev === 'start') { live.set(key, { id, h, t: 0, st: {}, cast: false }); }
  else { const L = live.get(key); if (L) { if (L.cast) S.end?.(L.st, G); live.delete(key); } }
});

function cast(id) {
  const S = SPELLS[id]; play(S.s);
  $('name').textContent = S.n; $('name').style.color = S.c; $('name').classList.add('on'); nameT = 1.6; $('hint').hidden = true;
  if (!found.has(id)) { found.add(id); store.set('found', [...found]); count(); }
  if (task && task.id === id) { task.combo++; task.score += 100 + Math.min(task.combo - 1, 10) * 20; setTimeout(() => play('good'), 120); nextTarget(); }
}
const count = () => { $('count').textContent = `${found.size}/${IDS.length} büyü`; };

function frame(ts) {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ts - G.now) / 1000 || .016); G.now = ts;
  if (detector && cam.readyState >= 2 && cam.currentTime !== lastVid && ts - lastDetect > 30) {
    lastVid = cam.currentTime; lastDetect = ts;
    try {
      const r = detector.detectForVideo(cam, ts), v = view();
      G.video = true;
      tracker.update(r.landmarks.map((l, i) => ({ p: toScreen(l, v), w: r.worldLandmarks[i] })), ts, G.W);
    } catch (e) { console.error(e); if (detector.gpu) { detector = null; makeDetector('CPU').catch(fail); } else fail(e); }
  }
  draw(dt); quality(dt); tickTask(dt);
  if (nameT > 0 && !live.size) { nameT -= dt; if (nameT <= 0) $('name').classList.remove('on'); }
}

function draw(dt) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, G.W, G.H);
  if (G.shake > 0) { G.shake -= dt; const k = G.shake * 26; c.translate((Math.random() - .5) * k, (Math.random() - .5) * k); }
  const pair = tracker.pair;
  drawInk(c, G);
  for (const L of live.values()) {
    const S = SPELLS[L.id];
    if (pair && !S.two) continue; // iki el büyüsü tek el büyülerini bastırır
    L.t += dt;
    // Tek el büyüsü, iki el büyüsüne geçişte yanlışlıkla sayılmasın diye biraz bekler.
    if (!L.cast) { if (!S.two && L.t < (tracker.hands.length > 1 ? .28 : .06)) continue; L.cast = true; cast(L.id); }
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
  const d = await HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'lib/hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .55, minTrackingConfidence: .5 });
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
function closeCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; G.video = false; }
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
  const mov = IDS.filter(i => SPELLS[i].once), two = IDS.filter(i => SPELLS[i].two);
  add('Tek el', IDS.filter(i => !SPELLS[i].once && !SPELLS[i].two)); add('Hareketli', mov); add('İki el', two); $('book').hidden = false; $('book').scrollTop = 0;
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
