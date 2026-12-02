'use strict';
const A = window.AnersMApp || { state: () => '{}', art: () => '', act() {} };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
let st = null, lastArtV = -1, busy = false;

function readState() { try { return JSON.parse(A.state()); } catch (e) { return null; } }
function act(n, a) { try { A.act(n, a || ''); } catch (e) { /* tarayıcı denemesi */ } }
function setSetting(k, v) { act('set', JSON.stringify({ [k]: v })); if (st && st.settings) st.settings[k] = v; paintSettings(); }

function setStep(id, ok, warnText) {
  const el = $('#' + id);
  el.classList.toggle('ok', !!ok);
  el.classList.toggle('warn', !ok);
  const dot = $('.dot', el);
  dot.textContent = ok ? '✓' : (warnText || dot.dataset.n || dot.textContent);
  const b = $('.mini', el);
  b.textContent = ok ? 'Tamam' : 'İzin ver';
}

function paintSettings() {
  if (!st || !st.settings) return;
  const s = st.settings;
  for (const id of ['mode', 'size', 'bg', 'font']) {
    $$('#' + id + ' button').forEach(b => { const on = b.dataset.v === s[id]; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  }
  for (const id of ['translate', 'onlyYtm', 'anySource', 'lock']) $('#' + id).checked = !!s[id];
  for (const id of ['scale', 'blur', 'opacity']) {
    const r = $('#' + id);
    if (document.activeElement !== r) r.value = s[id];
  }
  $('#scaleVal').textContent = Math.round(s.scale * 100) + '%';
  $('#blurVal').textContent = s.blur + ' px';
  $('#opacityVal').textContent = Math.round(s.opacity * 100) + '%';
}

function paint() {
  if (!st) return;
  $$('.step .dot').forEach((d, i) => { d.dataset.n = String(i + 1); });
  setStep('s-overlay', st.overlay);
  setStep('s-listener', st.listener);
  setStep('s-notif', st.notif, '3');
  setStep('s-usage', st.usage, '4');
  $('#s-notif').style.display = st.sdk >= 33 ? '' : 'none';
  $('#s-usage').classList.toggle('warn', false);
  $('#restrictNote').hidden = !!st.listener || st.sdk < 33;
  const ready = st.overlay && st.listener;
  const main = $('#main');
  main.textContent = st.running ? 'Durdur' : ready ? 'Başlat' : (!st.overlay ? '1. adımı tamamla' : '2. adımı tamamla');
  main.classList.toggle('stop', !!st.running);
  const line = $('#status');
  if (!ready && !st.running) line.innerHTML = 'Başlamadan önce aşağıdaki <b>kurulum</b> adımlarını tamamla.';
  else if (st.running && !(st.now && st.now.title)) line.innerHTML = '<b>AnersM açık.</b> YouTube Music\'te bir şarkı çal — üstünde belirecek.';
  else if (st.running) line.innerHTML = '<b>AnersM açık</b> ve şarkıyı izliyor. Kapatmak için buradan “Durdur”a bas.';
  else line.innerHTML = 'Hazır. <b>Başlat</b>\'a bas, sonra YouTube Music\'te bir şarkı çal.';
  const now = st.now || {};
  $('#now').hidden = !now.title;
  $('#nowTitle').textContent = now.title || '';
  $('#nowArtist').textContent = now.artist || '';
  $('#nowState').textContent = now.pkg ? 'Şu an çalıyor' : '';
  if (now.artV !== lastArtV) {
    lastArtV = now.artV;
    let a = ''; try { a = A.art(); } catch (e) { /* yok say */ }
    const img = $('#nowArt'), bg = $('#heroBg');
    if (a) { img.src = a; bg.src = a; bg.classList.add('ready'); } else { img.removeAttribute('src'); bg.removeAttribute('src'); bg.classList.remove('ready'); }
  }
  $('#ytm').style.display = st.ytm ? '' : 'none';
  $('#onlyHint').textContent = st.usage ? 'Başka bir uygulamaya geçince AnersM saklanır, YouTube Music\'e dönünce geri gelir.' : 'Kullanım erişimi gerekir (yukarıdaki 4. adım); verilmediyse her zaman görünür.';
  paintSettings();
}

function refresh() { const s = readState(); if (s) { st = s; paint(); } }
window.__refresh = refresh;

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) { act(b.dataset.act); return; }
  const seg = e.target.closest('.seg button');
  if (seg) { const k = seg.parentNode.id; setSetting(k, seg.dataset.v); return; }
});
$('#main').addEventListener('click', () => { if (st && st.running) act('stop'); else act('start'); setTimeout(refresh, 600); setTimeout(refresh, 1500); });
$('#demo').addEventListener('click', () => { act('demo'); setTimeout(refresh, 800); });
$('#ytm').addEventListener('click', () => act('ytm'));
for (const id of ['translate', 'onlyYtm', 'anySource', 'lock']) $('#' + id).addEventListener('change', e => setSetting(id, e.target.checked));
for (const id of ['scale', 'blur', 'opacity']) {
  const r = $('#' + id);
  const send = () => setSetting(id, parseFloat(r.value));
  let t = 0;
  r.addEventListener('input', () => { if (st) st.settings[id] = parseFloat(r.value); paintSettings(); clearTimeout(t); t = setTimeout(send, 120); });
  r.addEventListener('change', send);
}
refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 1500);
