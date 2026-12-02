/* AnersM · Android · yüzen pencerenin arayüzü: çubuk · kart · tam ekran.
   Java tarafı (OverlayService) AnersM.event({...}) ile şarkıyı, konumu ve ayarları gönderir. */
'use strict';

Object.assign(ICONS, {
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  minus: '<path d="M5.5 12h13"/>',
  up: '<path d="m6 15 6-6 6 6"/>'
});

const body = document.body;
const rootStyle = document.documentElement.style;
const E = {
  pill: $('#pill'), pRing: $('#pRing'), pArt: $('#pArt'), pLine: $('#pLine'),
  cArt: $('#cArt'), cTitle: $('#cTitle'), cArtist: $('#cArtist'), cLines: $('#cLines'), cBar: $('#cBar'), cTr: $('#cTr'),
  fArt: $('#fArt'), fTitle: $('#fTitle'), fArtist: $('#fArtist'), lyrics: $('#lyrics'), fBar: $('#fBar'), fTr: $('#fTr'),
  tCur: $('#tCur'), tDur: $('#tDur'), trState: $('#trState'), offVal: $('#offVal'),
  canvas: $('#fluid'), cBg: $('#cBg'), fBg: $('#fBg'), toast: $('#toast')
};
$$('[data-ic]').forEach(n => { n.innerHTML = icon(n.dataset.ic); });
$('#logo').outerHTML = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2944"/><stop offset="1" stop-color="#0b1220"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#g)"/><g style="color:#e3c88b" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="16" cy="16" r="9.2" stroke-width="1.7"/><ellipse cx="16" cy="16" rx="12.6" ry="4.3" transform="rotate(-24 16 16)" stroke-width="1.5"/></g><circle cx="26.2" cy="9.6" r="1.7" fill="#e3c88b"/></svg>';

let layout = { mode: 'card', top: 24, bottom: 16 };
const S = { session: false, noAccess: false, pkg: '', track: null, art: '', vis: false, demo: false, lastSec: -1, dur: 0 };
const pillView = new LineView(E.pLine);
const cardView = new LineView(E.cLines, { next: true, tr: true });

/* ---------------- ayarlar ---------------- */
function applySettings(s) {
  const prevTr = settings.translate;
  Object.assign(settings, s || {});
  body.classList.toggle('serif', settings.font !== 'sans');
  body.classList.toggle('sans', settings.font === 'sans');
  body.classList.toggle('locked', !!settings.lock);
  Lyrics.applyScale();
  Fluid.setStyle(settings.bg);
  E.cTr.classList.toggle('on', !!settings.translate);
  E.fTr.classList.toggle('on', !!settings.translate);
  if (prevTr !== settings.translate) {
    if (settings.translate) Translate.apply(); else Translate.strip();
  }
  Lyrics.schedulePositions();
  cardView.idx = -3; pillView.idx = -3;
}
function patch(o) {
  Object.assign(settings, o);
  applySettings({});
  try { Native.patch(JSON.stringify(o)); } catch (e) { /* tarayıcı denemesi */ }
}

/* ---------------- renkler ---------------- */
function applyPalette(p) {
  Fluid.setColors(p.colors);
  Fluid.setTexture(p.texBytes || null, p.texSize || 0);
  const a = p.accent || [227, 200, 139];
  rootStyle.setProperty('--dyn', a.join(','));
  const [h, s] = rgb2hsl(a[0] / 255, a[1] / 255, a[2] / 255);
  const tone = (sat, l) => hsl2rgb(h, sat, l).map(v => Math.round(v * 255)).join(',');
  const sat = Math.min(0.5, 0.14 + s * 0.45);
  rootStyle.setProperty('--b1', tone(sat, 0.06));
  rootStyle.setProperty('--b2', tone(sat, 0.105));
  rootStyle.setProperty('--b5', tone(sat, 0.19));
}

/* ---------------- görünüm değişimi ---------------- */
function setBodyMode(m) {
  layout.mode = m;
  body.classList.remove('m-pill', 'm-card', 'm-full');
  body.classList.add('m-' + m);
  const host = m === 'card' ? E.cBg : m === 'full' ? E.fBg : null;
  if (host) { if (E.canvas.parentNode !== host) host.prepend(E.canvas); } else E.canvas.remove();
  requestAnimationFrame(() => {
    if (host) Fluid.resize(host.clientWidth, host.clientHeight);
    if (m === 'full') { Lyrics.positions(false); Lyrics.tick(true, false); }
    cardView.idx = -3; pillView.idx = -3;
    S.lastSec = -1;
    kick();
  });
  body.classList.remove('pop'); void body.offsetWidth; body.classList.add('pop');
}
function onLayout(o) {
  rootStyle.setProperty('--top', (o.top || 24) + 'px');
  rootStyle.setProperty('--bottom', (o.bottom || 16) + 'px');
  layout = Object.assign(layout, { top: o.top, bottom: o.bottom });
  setBodyMode(o.mode || 'card');
}

/* ---------------- şarkı ---------------- */
const DEMO_LEN = 40;
const DEMO_LRC = `[00:00.00]
[00:02.50] Gece yavaşça cama yaslandı
[00:07.00] Şehir ışıkları sular gibi dağıldı
[00:11.50] Bir şarkı kaldı yalnızca elimde
[00:16.00] Sen çalınca durur zaman bile
[00:21.00] AnersM sözleri kelime kelime akıtır
[00:26.50] Her satır sesin geldiği yerde yanar
[00:31.50] Kapağın renkleri arkada eriyip akar
[00:36.50] ♪`;
function demoArt() {
  const c = document.createElement('canvas'); c.width = c.height = 240;
  const g = c.getContext('2d');
  g.fillStyle = '#16223a'; g.fillRect(0, 0, 240, 240);
  [['#e3c88b', 60, 70, 120], ['#8fb8de', 190, 90, 110], ['#c9573b', 120, 200, 130], ['#2f5c8a', 30, 220, 100]].forEach(([col, x, y, r]) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 240, 240);
  });
  return c.toDataURL('image/jpeg', 0.85);
}

function setTexts(t) {
  const title = t ? (cleanTitle(t.title) || t.title) : 'AnersM', artist = t ? (cleanArtist(t.artist) || t.artist) : '';
  E.cTitle.textContent = title; E.cArtist.textContent = artist;
  E.fTitle.textContent = title; E.fArtist.textContent = artist;
  E.pArt.alt = title;
}
function setArt(url) {
  S.art = url || '';
  for (const im of [E.pArt, E.cArt, E.fArt]) { if (url) im.src = url; else im.removeAttribute('src'); }
}
function onTrack(o) {
  if (S.demo) endDemo(true);
  S.track = { title: o.title || '', artist: o.artist || '', album: o.album || '', dur: o.dur || 0 };
  S.dur = S.track.dur;
  setTexts(S.track);
  setArt('');
  applyPalette(Palette.fromHash(S.track.title + S.track.artist));
  pillView.reset(); cardView.reset();
  Lyrics.load(S.track);
  E.tDur.textContent = S.dur ? fmt(S.dur) : '–:––';
  S.lastSec = -1;
}
function onArt(url) {
  setArt(url);
  const seed = S.track ? S.track.title + S.track.artist : 'x';
  Palette.analyze(url, seed).then(p => { if (S.art === url) applyPalette(p); });
}
function onState(o) {
  Clock.set(o.pos, o.playing, o.speed);
  body.classList.toggle('is-playing', !!o.playing);
  Fluid.playing = !!o.playing;
  kick();
}

/* ---------------- önizleme (YouTube Music çalmıyorken uygulamadan denemek için) ---------------- */
function startDemo() {
  S.demo = true;
  S.track = { title: 'AnersM önizleme', artist: 'Sözler burada akar', album: '', dur: DEMO_LEN };
  S.dur = DEMO_LEN;
  setTexts(S.track);
  const art = demoArt();
  setArt(art);
  Palette.analyze(art, 'demo').then(p => { if (S.demo) applyPalette(p); });
  pillView.reset(); cardView.reset();
  Lyrics.loadDemo(S.track, DEMO_LRC);
  Clock.set(0, true, 1);
  body.classList.add('is-playing'); Fluid.playing = true;
  E.tDur.textContent = fmt(DEMO_LEN);
  kick();
}
function endDemo(silent) {
  if (!S.demo) return;
  S.demo = false;
  if (!silent) { S.track = null; setTexts(null); setArt(''); Lyrics.load(null); pillView.reset(); cardView.reset(); applyPalette(Palette.idle()); body.classList.remove('is-playing'); Fluid.playing = false; }
}

/* ---------------- Android'den gelen olaylar ---------------- */
window.AnersM = {
  event(o) {
    switch (o.t) {
      case 'settings': applySettings(o.s); break;
      case 'layout': onLayout(o); break;
      case 'session': S.session = o.on; S.noAccess = o.noAccess; S.pkg = o.pkg || ''; if (!o.on && !S.demo) { S.track = null; } break;
      case 'track': onTrack(o); break;
      case 'art': onArt(o.data); break;
      case 'state': onState(o); break;
      case 'net': Net.result(o); break;
      case 'vis': S.vis = o.on; if (o.on) { body.classList.remove('pop'); void body.offsetWidth; body.classList.add('pop'); S.lastSec = -1; } kick(); break;
      case 'demo': if (o.on) startDemo(); else endDemo(false); break;
      default: break;
    }
  }
};

/* ---------------- çizim döngüsü ---------------- */
let raf = 0, lastFrame = 0;
function kick() { if (!raf && S.vis && !document.hidden) raf = requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', kick);

function setStatus(el, text) {
  if (el.dataset.st === text) return;
  el.dataset.st = text;
  el.innerHTML = `<div class="status">${esc(text)}</div>`;
}
function setBar(bar, r) { if (!bar.classList.contains('drag')) bar.style.setProperty('--r', clamp(r, 0, 1).toFixed(4)); }

function loop(now) {
  raf = 0;
  if (!S.vis || document.hidden) return;
  if (!Clock.playing && now - lastFrame < 66) { raf = requestAnimationFrame(loop); return; }
  lastFrame = now;
  const t = Clock.time();
  if (S.demo && t > DEMO_LEN) Clock.set(0, true, 1);
  const dur = S.dur || (S.track && S.track.dur) || 0;
  const r = dur ? t / dur : 0;
  const m = layout.mode;
  if (m === 'pill') {
    if (Lyrics.isSynced()) { delete E.pLine.dataset.st; pillView.tick(); }
    else {
      pillView.idx = -3;
      const tt = S.track;
      setStatus(E.pLine, Lyrics.state === 'loading' || !tt ? Lyrics.statusText() : (tt.title + (tt.artist ? ' · ' + tt.artist : '')));
    }
    E.pRing.style.setProperty('--prog', clamp(r, 0, 1).toFixed(3));
  } else if (m === 'card') {
    if (Lyrics.isSynced()) { delete E.cLines.dataset.st; cardView.tick(); } else { cardView.idx = -3; setStatus(E.cLines, Lyrics.statusText()); }
    setBar(E.cBar, r);
    Fluid.frame(now);
  } else {
    Lyrics.tick(false);
    setBar(E.fBar, r);
    const sec = Math.floor(t);
    if (sec !== S.lastSec) { S.lastSec = sec; E.tCur.textContent = fmt(t); }
    Fluid.frame(now);
  }
  raf = requestAnimationFrame(loop);
}

/* ---------------- dokunuşlar ---------------- */
let toastT = 0;
function toast(msg, ms = 2200) {
  E.toast.textContent = msg; E.toast.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => E.toast.classList.remove('on'), ms);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a;
  if (a === 'toggle') {
    Native.cmd('toggle');
    Clock.set(Clock.time(), !Clock.playing, Clock.speed);          // anında tepki; asıl durum Android'den gelince düzelir
    body.classList.toggle('is-playing', Clock.playing); Fluid.playing = Clock.playing;
    if (S.demo) kick();
  } else if (a === 'next' || a === 'prev') {
    Native.cmd(a);
    if (S.pkg === 'share' && !S.demo) toast(a === 'next' ? '+5 sn' : '−5 sn', 900);   // paylaş modunda ileri/geri sarar
  }
  else if (a.startsWith('mode:')) Native.setMode(a.slice(5));
  else if (a === 'close') Native.close();
  else if (a === 'open') Native.openApp();
  else if (a === 'tr') patch({ translate: !settings.translate });
  else if (a === 'lock') {
    toast('Kilitlendi · açmak için bildirimdeki “Kilidi aç”a dokun', 2400);
    setTimeout(() => patch({ lock: true }), 1700);
  } else if (a === 'off-') Lyrics.nudge(-0.25);
  else if (a === 'off+') Lyrics.nudge(0.25);
});
on('offset', v => { E.offVal.textContent = (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + ' sn'; });
on('tr-state', s => { E.trState.textContent = settings.translate ? s : ''; });
on('lyrics-state', () => {
  // Paylaş modunda süre Android'den gelmez: bulunan sözlerin süresini kullan.
  if (S.track && !S.demo && !S.dur && Lyrics.data && Lyrics.data.duration) {
    S.dur = Lyrics.data.duration; S.track.dur = S.dur; E.tDur.textContent = fmt(S.dur);
  }
  pillView.idx = -3; cardView.idx = -3;
  E.offVal.textContent = (Lyrics.offset >= 0 ? '+' : '−') + Math.abs(Lyrics.offset).toFixed(2) + ' sn';
  kick();
});

function bindSeek(bar) {
  let drag = false;
  const ratio = e => { const r = bar.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
  bar.addEventListener('pointerdown', e => {
    const dur = S.dur || 0;
    if (!dur) return;
    drag = true; bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
    bar.style.setProperty('--r', ratio(e).toFixed(4));
  });
  bar.addEventListener('pointermove', e => { if (drag) bar.style.setProperty('--r', ratio(e).toFixed(4)); });
  const end = e => {
    if (!drag) return;
    drag = false; bar.classList.remove('drag');
    const sec = ratio(e) * (S.dur || 0);
    Native.seek(sec);
    Clock.set(sec, Clock.playing, Clock.speed);
    Lyrics.tick(true);
  };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', () => { drag = false; bar.classList.remove('drag'); });
}
bindSeek(E.cBar); bindSeek(E.fBar);

/* ---------------- başlangıç ---------------- */
Fluid.init(E.canvas);
Lyrics.init(E.lyrics);
applyPalette(Palette.idle());
applySettings({});
setBodyMode('card');
Native.ready();
