// Yalnız sitede çalışır: fareyle nişan ve vuruş, kısayollar, tam ekran. Oyunun kendisi www/ içindedir.
import { giris } from '../js/kontrol.js';
const $ = i => document.getElementById(i), mac = () => window.__oyun?.oyun.durum === 'mac' && !giris.kilit, alan = $('dokun');
let izin = true; // tarayıcı fare kilidine izin vermezse sürükleyerek bakılır, F ile vurulur
const kilitli = () => document.pointerLockElement === alan;
const birak = () => { giris.vur = false; };
async function kilitle() { try { await alan.requestPointerLock(); } catch { izin = false; } }

if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  document.body.classList.add('fare');
  for (const [i, t] of Object.entries({ bVur: 'Sol tık', bZipla: 'Boşluk', bBomba: 'E', bFuze: 'Q', bTakla: 'R' })) $(i).dataset.tus = t;
  const ul = document.createElement('p'); ul.id = 'tuslar'; ul.textContent = 'Bilgisayarda: W A S D yürü, fare ile bak, sol tık vur, Boşluk zıpla ve uç, E bomba, Q füze, R takla, B inşa, 1-9 silah, Esc duraklat. Meydan Savaşı\'nda Q saldır, R savun, E takip et.'; $('nasil').querySelector('h2').after(ul);
}
alan.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || !mac() || !izin) return;
  if (kilitli()) { e.stopImmediatePropagation(); e.preventDefault(); if (e.button === 0) giris.vur = giris.vurBas = true; } else kilitle();
}, true);
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && kilitli()) birak(); });
document.addEventListener('mousemove', e => { if (kilitli() && mac()) { giris.donX += e.movementX * .8; giris.donY += e.movementY * .8; } });
document.addEventListener('pointerlockchange', () => { if (!kilitli()) { birak(); if (mac()) $('bDur').click(); } }); // Esc duraklatır
document.addEventListener('pointerlockerror', () => { izin = false; });
setInterval(() => { if (kilitli() && !mac()) document.exitPointerLock(); }, 120); // menü açılınca fare geri gelir
addEventListener('keydown', e => {
  if (e.repeat || !mac() || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (e.code === 'Escape' || e.code === 'KeyP') $('bDur').click();
  else if (e.code === 'KeyB' && $('bInsa').offsetParent) $('bInsa').click();
  else if (/^Digit[1-9]$/.test(e.code)) { const k = $('silahlar').children[e.code[5] - 1]?.dataset.k; if (k) window.__oyun.oyun.silahSec(k); }
});

async function tam() {
  try { if (document.fullscreenElement) return void await document.exitFullscreen(); await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch { return; }
  try { await screen.orientation.lock('landscape'); } catch {}
}
if (document.fullscreenEnabled) {
  const d = (id, y) => { const b = document.createElement('button'); b.id = id; b.textContent = y; b.addEventListener('click', tam); return b; };
  $('ustSag').prepend(d('bTam', 'Tam ekran')); $('cevir').append(d('bTam2', 'Tam ekran aç'));
  document.addEventListener('fullscreenchange', () => { $('bTam').textContent = document.fullscreenElement ? 'Küçült' : 'Tam ekran'; });
}
