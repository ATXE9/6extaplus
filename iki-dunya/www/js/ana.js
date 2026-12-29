// Açılış, menüler, oyun içi göstergeler, final videoları ve kare döngüsü.
import * as THREE from '../lib/three.module.min.js';
import { Oyun } from './oyun.js';
import { ZORLUK, DAKIKALAR, sureKur, SILAH, INSA, FUZE, OYUNCU } from './ayarlar.js';
import { MERKEZ, GY, yolBul, SARAY, durakY } from './dunya.js';
import { giris, kontrolKur, sifirla } from './kontrol.js';
import { TOPLAM } from './saray.js';
import { sesBaslat, muzikAyar, sesDurdur, sesSurdur, cal } from './ses.js';

const $ = i => document.getElementById(i), yaz = (e, s) => { if (e._s !== s) { e._s = s; e.textContent = s; } };
const kayit = (k, v) => { try { if (v === undefined) return localStorage.getItem('iki-dunya-' + k); localStorage.setItem('iki-dunya-' + k, v); } catch { return null; } };
let zorluk = ZORLUK[kayit('zorluk')] ? kayit('zorluk') : 'normal', dakika = +kayit('dakika'), muzik = kayit('muzik') !== '0', oyun, cizer, sahne, kamera;

// ---- final videoları: önceden belleğe alınır, maç sonunda anında açılır ----
const VIDEO = { kazandin: 'son_kazandin.mp4', kaybettin: 'son_kaybettin.mp4', carpisma: 'son_carpisma.mp4', kotu: 'son_yeni_evren.mp4', taht: 'saray_imparator.mp4', zafer: 'son_zafer.mp4' }, blob = {};
const SONUC = { kazandin: ['Kazandın', 'Rakip dünya yok oldu, köyümüz kurtuldu.'], kaybettin: ['Kaybettin', 'Bombaları köyümüzde patladı. Biz de yok olduk.'], carpisma: ['İkisi de yok oldu', 'Süre bitti ve iki dünya çarpıştı.'] };
async function videoHazirla() { for (const [k, d] of Object.entries(VIDEO)) if (!blob[k]) try { const r = await fetch('videos/' + d); if (r.ok) blob[k] = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'video/mp4' })); } catch {} }
if (!DAKIKALAR.includes(dakika)) dakika = 10;
let bekci = 0, sonIs = 0;
// Saray bölümünün ara sahneleri. Video dosyası www/videos/ içinde yoksa yerine kısa yazı çıkar.
const HIKAYE = { kotu: ['Karanlığın içinde biri var', 'Adı bilinmeyen biri, patlayan evrenlerin parçalarını topladı ve onlardan kendi evrenini kurdu. Sen de o parçalardan birinin üstünde uyanıyorsun.', 'Uyan'], taht: ['Taht odası açıldı', '25 muhafızın hepsi düştü. Tahtta oturanın adı Hiçhan.', 'Devam'], zafer: ['Hiçhan yenildi', 'Topladığı parçalar yerlerine döndü, evrenler özgür.', 'Devam'] };
function araSahne(tur, sonra) { $('hud').hidden = true; if (blob[tur]) return videoOynat(tur, sonra); if (!$('son').hidden) sonKapat(); $('flas').classList.remove('ac'); const [b, a, d] = HIKAYE[tur]; yaz($('hikB'), b); yaz($('hikA'), a); yaz($('bHik'), d); $('hikaye').hidden = false; $('bHik').onclick = () => { cal('dugme'); $('hikaye').hidden = true; sonra(); }; }
const sarayDugme = () => { const k = kayit('saray'); $('bSaray').hidden = !k; yaz($('bSaray'), k === '2' ? 'Taht odasına devam et' : 'Saraya devam et'); };
function sarayaGit() { sesBaslat(); if (!kayit('saray')) kayit('saray', '1'); const s = oyun.oyuncu?.silahlar; $('menu').hidden = true; araSahne('kotu', () => sarayBasla(s)); }
function sarayBasla(s, taht) { clearTimeout(bekleyenSon); if (!$('son').hidden) sonKapat(); for (const i of ['menu', 'dur', 'nasil', 'insa', 'hikaye', 'sarayS']) $(i).hidden = true; $('flas').classList.remove('ac'); $('duyuru').className = ''; $('hud').hidden = false; $('hud').classList.add('saray'); sifirla(); giris.kilit = false; $('silahlar')._k = ''; oyun.zor = ZORLUK[zorluk]; if (taht) oyun.tahtBasla(s || []); else { oyun.sarayBasla(s); $('goz').classList.remove('ac'); void $('goz').offsetWidth; $('goz').classList.add('ac'); } sesSurdur(); }
function sonOynat(tur) { if (tur === 'carpisma' && !kayit('saray')) kayit('saray', '1'); // düğme kaçırılsa da ana menüden saraya girilebilsin
  videoOynat(tur, () => { yaz($('sonB'), SONUC[tur][0]); yaz($('sonA'), SONUC[tur][1]); $('bDevamEt').hidden = tur !== 'carpisma'; $('sonuc').hidden = false; }); }
function videoOynat(tur, sonra) {
  const n = ++sonIs, v = $('video'); let bitti = false, sonK = -1, takili = 0; $('hud').hidden = true; $('son').hidden = false; $('sonuc').hidden = true; $('bGec').hidden = true; $('flas').classList.remove('ac'); sesDurdur();
  const bitir = () => { if (bitti || n !== sonIs) return; bitti = true; clearInterval(bekci); v.pause(); $('bGec').hidden = true; sonra(); };
  v.classList.remove('hazir'); v.ontimeupdate = () => { if (n === sonIs && v.currentTime > 0) { v.classList.add('hazir'); v.ontimeupdate = null; } }; v.muted = false; v.src = blob[tur] || 'videos/' + VIDEO[tur]; v.currentTime = 0; v.onended = bitir; v.onerror = bitir; $('bGec').onclick = bitir;
  v.play().catch(() => { v.muted = true; return v.play(); }).catch(bitir);
  setTimeout(() => { if (!bitti && n === sonIs) $('bGec').hidden = false; }, 2000);
  clearInterval(bekci); bekci = setInterval(() => { if (document.hidden) return; if (v.currentTime === sonK) { if (++takili >= 8) bitir(); } else { takili = 0; sonK = v.currentTime; } }, 500); // video takılırsa oyuncu ekranda kalmasın
}
function sonKapat() { sonIs++; clearInterval(bekci); const v = $('video'); v.onended = v.onerror = v.ontimeupdate = null; v.classList.remove('hazir'); v.pause(); v.removeAttribute('src'); v.load(); $('son').hidden = true; sesSurdur(); }

// ---- arayüz (oyun.js buradan haber verir) ----
let dt1 = 0, kz = 0, bekleyenSon = 0;
const arayuz = {
  duyuru(s, tur = 'iyi', sn = 3) { const d = $('duyuru'); d.textContent = s; d.className = 'acik ' + tur; clearTimeout(dt1); dt1 = setTimeout(() => d.classList.remove('acik'), sn * 1000); },
  vuruldu() { $('kizar').classList.add('ac'); clearTimeout(kz); kz = setTimeout(() => $('kizar').classList.remove('ac'), 90); },
  sarayBitti() { giris.kilit = true; sifirla(); kayit('saray', '2'); araSahne('taht', () => sarayBasla(oyun.oyuncu.silahlar, true)); },
  zafer() { giris.kilit = true; sifirla(); $('flas').classList.add('ac'); bekleyenSon = setTimeout(() => { const son2 = () => { if (!$('son').hidden) sonKapat(); $('flas').classList.remove('ac'); $('hud').hidden = true; $('sarayS').hidden = false; }; blob.zafer ? araSahne('zafer', son2) : son2(); }, 700); },
  son(tur) { giris.kilit = true; sifirla(); $('flas').classList.add('ac'); clearTimeout(bekleyenSon); bekleyenSon = setTimeout(() => sonOynat(tur), 750); },
};
function basla() { sesBaslat(); clearTimeout(bekleyenSon); if (!$('son').hidden) sonKapat(); $('duyuru').className = ''; $('flas').classList.remove('ac'); for (const i of ['menu', 'dur', 'nasil', 'insa']) $(i).hidden = true; $('hud').hidden = false; $('hud').classList.remove('saray'); $('sarayS').hidden = $('hikaye').hidden = true; sifirla(); giris.kilit = false; $('silahlar')._k = ''; oyun.basla(zorluk, dakika); sesSurdur(); }
function menu() { clearTimeout(bekleyenSon); if (!$('son').hidden) sonKapat(); $('flas').classList.remove('ac'); $('dur').hidden = true; $('hud').hidden = true; $('menu').hidden = false; $('sarayS').hidden = $('hikaye').hidden = true; sarayDugme(); giris.kilit = true; sifirla(); oyun.menuKur(); sesSurdur(); }
function duraklat() { if (oyun?.durum !== 'mac') return; oyun.durum = 'duraklat'; giris.kilit = true; sifirla(); $('dur').hidden = false; sesDurdur(); }
function insaYaz() { const g = oyun; yaz($('insaK'), String(g.kaynak)); $('kartlar').innerHTML = Object.entries(INSA).map(([k, q]) => { const s = g.yapi[k], son = s >= q.enCok; return `<div><b>${q.ad}</b><i>${'■'.repeat(s)}${'□'.repeat(q.enCok - s)}</i><p>${q.yazi}</p><button data-k="${k}" ${g.insaEdilir(k) ? 'class="ana kucuk"' : 'disabled'}>${son ? 'Tamam' : q.bedel + ' kaynak'}</button></div>`; }).join(''); }
function insaAc() { if (oyun.durum !== 'mac' || oyun.sarayda) return; oyun.durum = 'insa'; giris.kilit = true; sifirla(); insaYaz(); $('insa').hidden = false; }
function insaKapat() { if (oyun.durum !== 'insa') return; oyun.durum = 'mac'; giris.kilit = false; $('insa').hidden = true; son = performance.now(); }
function devam() { if (oyun.durum !== 'duraklat') return; oyun.durum = 'mac'; giris.kilit = false; $('dur').hidden = true; sesSurdur(); son = performance.now(); }
// Android geri tuşu buraya gelir; true dönerse uygulama kapanmaz
window.geriTusu = () => { if (!$('nasil').hidden) $('nasil').hidden = true; else if (oyun?.durum === 'insa') insaKapat(); else if (oyun?.durum === 'mac') duraklat(); else if (oyun?.durum === 'duraklat') devam(); else if (oyun?.durum === 'son') { if (!$('sonuc').hidden || !$('sarayS').hidden) menu(); } else return false; return true; };
const ZA = { kolay: 'Botlar yavaş, sık ıskalar, bombayı geç alır.', normal: 'Botlar dengeli, hem saldırır hem savunur.', zor: 'Botlar hızlı, takım hâlinde gelir, bombayı hemen alır.' };
function menuYaz() { for (const b of $('zorluk').children) { b.classList.toggle('sec', b.dataset.z === zorluk); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.z === zorluk); } yaz($('zorA'), ZA[zorluk]); yaz($('sureY'), dakika + ' dakika'); $('bAz').disabled = dakika === DAKIKALAR[0]; $('bCok').disabled = dakika === DAKIKALAR.at(-1);
  const Z = sureKur(dakika), z = s => `${s / 60 | 0}:${String(Math.round(s % 60)).padStart(2, '0')}`; yaz($('z1'), z(Z.toplam)); yaz($('z2'), z(Z.yaklasma)); yaz($('z3'), z(Z.bomba)); for (const i of ['bMuzik', 'bMuzik2']) { yaz($(i), muzik ? 'Müzik açık' : 'Müzik kapalı'); $(i).setAttribute('aria-pressed', muzik); } }
function dugmeler() {
  const t = (i, f) => $(i).addEventListener('click', () => { sesBaslat(); cal('dugme'); f(); });
  t('bOyna', basla); t('bYeni', basla); t('bYeni2', () => oyun.sarayda ? sarayBasla(oyun.oyuncu.silahlar, oyun.taht) : basla()); t('bDevamEt', sarayaGit); t('bSaray', () => sarayBasla(null, kayit('saray') === '2')); t('bSarayY', () => sarayBasla(oyun.oyuncu.silahlar, true)); t('bSarayB', () => sarayBasla(oyun.oyuncu.silahlar)); t('bSarayM', menu); sarayDugme(); t('bMenu', menu); t('bMenu2', menu); t('bDevam', devam); t('bInsa', insaAc); t('bInsaK', insaKapat); $('kartlar').addEventListener('click', e => { const k = e.target.closest('button')?.dataset.k; if (k) { oyun.insaEt(k); insaYaz(); } }); t('bDur', duraklat); t('bNasil', () => { $('nasil').hidden = false; }); t('bAnla', () => { $('nasil').hidden = true; });
  for (const [i, y] of [['bAz', -1], ['bCok', 1]]) t(i, () => { dakika = DAKIKALAR[Math.max(0, Math.min(DAKIKALAR.length - 1, DAKIKALAR.indexOf(dakika) + y))]; kayit('dakika', dakika); menuYaz(); }); for (const i of ['bMuzik', 'bMuzik2']) t(i, () => { muzik = !muzik; kayit('muzik', muzik ? '1' : '0'); muzikAyar(muzik); menuYaz(); });
  for (const b of $('zorluk').children) b.addEventListener('click', () => { sesBaslat(); cal('dugme'); zorluk = b.dataset.z; kayit('zorluk', zorluk); menuYaz(); });
  $('silahlar').addEventListener('pointerdown', e => { const k = e.target.closest('button')?.dataset.k; if (k && !giris.kilit) oyun.silahSec(k); });
}

// ---- göstergeler ----
const EVRE = ['Hazırlık', 'Dünyalar yaklaşıyor', 'Bomba zamanı', 'Çarpışma yakın'], IS = { al: 'Al', birak: 'Bırak', kur: 'Kur', coz: 'Çöz' }, HAL = { yapim: 'yapılıyor', hazir: 'atölyede', yerde: 'düştü', kurulu: 'kuruldu' }, vek = new THREE.Vector3(); let isaretler = [];
function isaretCiz(l) {
  while (isaretler.length < l.length) { const d = document.createElement('div'); d.innerHTML = '<i></i><span></span>'; $('isaret').append(d); isaretler.push(d); }
  const W = innerWidth, H = innerHeight, yer = []; isaretler.forEach((d, i) => { const m = l[i]; d.style.display = m ? '' : 'none'; if (!m) return; vek.set(oyun.gx(m.x), m.y, m.z).project(kamera); let x = vek.x, y = vek.y; if (vek.z > 1) { x = -x; y = -.6; const k = .86 / Math.max(.01, Math.abs(x)); x *= k; } x = Math.max(-.86, Math.min(.86, x)); y = Math.max(-.2, Math.min(.42, y)); if (x > .45 && y < .32) y = .32; if (x < -.5 && y < .05) y = .05; while (yer.some(q => Math.abs(q[0] - x) < .2 && Math.abs(q[1] - y) < .19)) y += .2; yer.push([x, y]); d.style.transform = `translate(${(x + 1) / 2 * W}px,${(1 - y) / 2 * H}px) translate(-50%,-50%)`; d.style.setProperty('--r', m.r); yaz(d.lastChild, `${m.ad} ${Math.round(Math.hypot(m.x - oyun.oyuncu.x, m.z - oyun.oyuncu.z))}m`); });
}
function hud() {
  const g = oyun, o = g.oyuncu, k = Math.ceil(g.kalan), il = 1 - g.kalan / g.toplam; yaz($('sure'), `${k / 60 | 0}:${String(k % 60).padStart(2, '0')}`); $('sure').classList.toggle('acil', k <= 30); yaz($('evre'), EVRE[g.evre]); if (g.sarayda) { yaz($('sure'), `${g.yenilen}/${TOPLAM}`); yaz($('evre'), g.salon < 0 ? 'Muhafız' : `Muhafız, ${g.salon + 1}. salon`); $('sure').classList.remove('acil'); }
  $('gA').style.left = il * 46 + '%'; $('gB').style.left = 100 - il * 46 + '%'; const c = Math.max(0, o.can / o.canMax); $('canD').style.transform = `scaleX(${c})`; $('canK').classList.toggle('az', c < .35); yaz($('canY'), String(Math.ceil(Math.max(0, o.can))));
  yaz($('kaySay'), String(g.kaynak)); $('bInsa').classList.toggle('hazir', Object.keys(INSA).some(k => g.insaEdilir(k)));
  $('bFuze').hidden = $('bTakla').hidden = !o.ucus; if (o.ucus) { const hz = g.kilit && g.kilitT >= FUZE.kilit && g.sarjor > 0; $('bFuze').classList.toggle('hazir', !!hz); yaz($('fuzeY'), 'Füze ' + g.sarjor); $('bTakla').classList.toggle('tehlike', g.tehdit < 60); $('bTakla').classList.toggle('bos', g.taklaT > 0); }
  const [b, r] = g.bomba, hal = q => q.hal === 'tasinan' ? (q.tasiyan.oyuncu ? `sende ${'■'.repeat(q.tutus)}` : 'taşınıyor') : q.hal === 'kurulu' ? `${Math.ceil(q.fitil)} sn` : HAL[q.hal], bs = hal(b) + '|' + hal(r); if ($('bombaD')._b !== bs) { $('bombaD')._b = bs; $('bombaD').innerHTML = `<b>Bombamız</b> ${hal(b)}<br><b class="r">Rakip bomba</b> ${hal(r)}`; }
  const is = g.bombaIsi, bb = $('bBomba'); bb.classList.toggle('hazir', !!is && is !== 'birak'); bb.classList.toggle('coz', is === 'coz'); yaz($('bombaY'), is ? IS[is] : 'Bomba'); $('cozD').style.transform = `scaleY(${is === 'coz' ? r.coz : 0})`;
  yaz($('ziplaY'), o.ucus ? 'Hızlan' : !o.yerde ? 'Kanat aç' : 'Zıpla'); $('bZipla').classList.toggle('kanat', !o.yerde);
  const n = $('nisan'); n.style.display = SILAH[o.silah].mermi || o.ucus ? '' : 'none'; n.classList.toggle('kilit', !!g.nisan || !!(o.ucus && g.kilit)); $('olu').hidden = o.can > 0; if (o.can <= 0) yaz($('oluS'), `${Math.ceil(Math.max(0, o.dogus))} saniye sonra ${g.sarayda ? g.taht ? 'taht odasında' : 'salonun başında' : 'köyde'} uyanırsın`);
  const sk = o.silahlar.join() + o.silah; if ($('silahlar')._k !== sk) { $('silahlar')._k = sk; $('silahlar').innerHTML = o.silahlar.map(s => `<button data-k="${s}" class="${s === o.silah ? 'sec' : ''}">${SILAH[s].ad}</button>`).join(''); }
  const l = [], T = '#ffa63d', P = '#ff6fce'; // yön işaretleri
  if (o.ucus && g.kilit) l.push({ x: g.kilit.x, y: g.kilit.y + 1, z: g.kilit.z, r: '#ff5a3c', ad: g.kilitT >= FUZE.kilit ? 'KİLİT' : 'Nişan' });
  if (r.hal === 'kurulu') l.push({ x: r.x, y: GY + 3, z: r.z, r: '#ff5a3c', ad: 'ÇÖZ' }); else if (r.hal === 'tasinan') l.push({ x: r.x, y: r.y + 3, z: r.z, r: P, ad: 'Rakip bomba' });
  if (o.tasiyor) l.push({ x: MERKEZ[1].x, y: GY + 4, z: MERKEZ[1].z, r: T, ad: 'Buraya kur' }); else if (b.hal === 'kurulu') l.push({ x: b.x, y: GY + 3, z: b.z, r: T, ad: 'Koru' }); else if (g.evre >= 2 && b.hal !== 'yapim') l.push({ x: b.x, y: b.y + 2, z: b.z, r: T, ad: 'Bomba' });
  $('patron').hidden = !g.taht; $('hud').classList.toggle('taht', !!g.taht); $('ust').style.visibility = g.taht ? 'hidden' : ''; if (g.taht && g.patron) { $('patD').style.transform = `scaleX(${Math.max(0, g.patron.can / g.patron.canMax)})`; l.length = o.ucus && g.kilit ? 1 : 0; if (g.patron.can > 0 && Math.hypot(g.patron.x - o.x, g.patron.z - o.z) > 14) l.push({ x: g.patron.x, y: g.patron.y + 4.6, z: g.patron.z, r: P, ad: 'Hiçhan' }); }
  else if (g.sarayda) { l.length = o.ucus && g.kilit ? 1 : 0; if (!g.salonAktif) l.push({ x: g.salon < 0 ? 32 : [50, 76, 106][g.salon] + 2, y: GY + 4, z: 32.5, r: '#ff5a5e', ad: g.salon < 0 ? 'Saray' : 'Kapı' }); else { const m = g.v.filter(v => v.muhafiz && v.can > 0); if (m.length < 3) for (const v of m) l.push({ x: v.x, y: v.y + 2.6, z: v.z, r: P, ad: 'Muhafız' }); } }
  else if (g.evre < 2) { const y = (f) => { let m = null, u = 1e9; for (const a of f) { const d = Math.hypot(a.x - o.x, a.z - o.z); if (d < u) { u = d; m = a; } } return m; }; const a = y(g.v.filter(v => v.akinci && v.can > 0)), s = y(g.alinan.filter(q => q.yok <= 0 && SILAH[q.tur])); if (a) l.push({ x: a.x, y: a.y + 2.6, z: a.z, r: P, ad: 'Akıncı' }); if (s) l.push({ x: s.x, y: s.y + 1.6, z: s.z, r: '#8ff0e8', ad: SILAH[s.tur].ad }); }
  isaretCiz(l);
}

// ---- kare döngüsü ve kendiliğinden çözünürlük ayarı ----
let son = 0, oran = 1, sayac = 0, toplamMs = 0;
function boyut() { cizer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75) * oran); cizer.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); }
function kare(t) {
  requestAnimationFrame(kare); const ms = t - son; son = t; if (document.hidden || ms <= 0) return;
  if (oyun.durum === 'mac') { toplamMs += Math.min(ms, 200); if (++sayac === 60) { const o = toplamMs / 60; sayac = toplamMs = 0; const y = o > 24 ? Math.max(.5, oran - .12) : o < 17.5 ? Math.min(1, oran + .04) : oran; if (y !== oran) { oran = y; boyut(); } } }
  if (oyun.durum === 'duraklat' || oyun.durum === 'insa' || !$('son').hidden) return;
  let d = Math.min(.1, ms / 1000); while (d > 0) { const a = Math.min(.034, d); oyun.adim(a); d -= a; } if (oyun.durum === 'mac') hud(); cizer.render(sahne, kamera);
}
async function ac() {
  await document.fonts?.load('700 20px Piksel', 'İğ').catch(() => {}); await new Promise(r => setTimeout(r, 30));
  try { THREE.ColorManagement.enabled = false; cizer = new THREE.WebGLRenderer({ canvas: $('sahne'), antialias: (devicePixelRatio || 1) < 2, powerPreference: 'high-performance' }); } catch { yaz($('yukY'), 'Bu cihazda 3D çizim (WebGL 2) açılamadı.'); return; }
  cizer.outputColorSpace = THREE.LinearSRGBColorSpace; sahne = new THREE.Scene(); kamera = new THREE.PerspectiveCamera(62, 2, .1, 600); boyut();
  oyun = new Oyun(sahne, kamera, arayuz); kontrolKur(); dugmeler(); muzikAyar(muzik); menuYaz(); addEventListener('resize', boyut);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { duraklat(); sesDurdur(); $('video').pause(); } else { if (!$('son').hidden && $('sonuc').hidden) $('video').play().catch(() => {}); else if (oyun.durum !== 'duraklat') sesSurdur(); } });
  $('sahne').addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
  window.__oyun = { SARAY, durakY, blob, oyun, giris, yolBul, MERKEZ, cizer, OYUNCU }; requestAnimationFrame(kare); $('yukle').hidden = true; videoHazirla();
}
ac().catch(e => { console.error(e); yaz($('yukY'), 'Oyun açılamadı: ' + e.message); });
