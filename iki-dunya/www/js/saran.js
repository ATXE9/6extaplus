// Modları daha sürükleyici yapan ortak parçalar: vuruş serisi, geçici güçler, gökten inen sandık, güç kutusu, yıldızlar, rütbe ve iz.
import * as THREE from '../lib/three.module.min.js';
import { GY, blok, durakY, bosYer, ZEMIN } from './dunya.js';
import { kuralBos } from './ozel.js';
import { kutular } from './karakter.js';
import { cal } from './ses.js';

const rast = (a, b) => a + Math.random() * (b - a), uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), sec = l => l[Math.random() * l.length | 0];
const SAVAS = new Set(['klasik', 'kusatma', 'hichan', 'hayat', 'bkule', 'gkral', 'lider', 'meydan', 'karanlik']), SANDIK = new Set(['klasik', 'kusatma', 'hayat', 'bkule', 'meydan']);
const KUTU = { zemin: ['tuy'], itis: ['hiz', 'agir', 'agir'], bomba: ['hiz'], kristal: ['hiz', 'agir'], boss: ['kalp'], gece: ['hiz'], tsavas: ['hiz', 'agir'], tkusat: ['agir', 'hiz'], thic: ['hiz'], tlider: ['hiz'] };
const KAD = { hiz: 'Hız! Rüzgâr gibi koş', agir: 'Ağırlık! Seni kimse itemez', tuy: 'Tüy! Bastığın blok düşmez', kalp: 'Bir can daha kazandın' };
export const SERI_SURE = 5;

// Yıldızlar: her modun üç hedefi. Seçilen süre ve zorluk ne olursa olsun kazanılır, Zor isteyenler yazar.
const zor = g => g.zor.ad === 'Zor', kaz = (g, k) => k, kazZor = (g, k) => k && zor(g);
const SIRA = [['İlk 30\'a gir', g => g.benimYer <= 30], ['İlk 10\'a gir', g => g.benimYer <= 10], ['Birinci ol', g => g.benimYer === 1]];
export const YILDIZ = {
  klasik: [['Kazan', kaz], ['5\'li seri yap', g => g.ist.enSeri >= 5], ['Zor\'da kazan', kazZor]],
  kusatma: [['Köyü kurtar', kaz], ['8\'li seri yap', g => g.ist.enSeri >= 8], ['Zor\'da kurtar', kazZor]],
  hichan: [['İki kristali de kır', kaz], ['Sürenin üçte biri kala bitir', (g, k) => k && g.kalan >= g.toplam / 3], ['Zor\'da bitir', kazZor]],
  meydan: [['Savaşı kazan', kaz], ['Üç bayrağı aynı anda tut', g => g.bayS > 0], ['Zor\'da kazan', kazZor]],
  karanlik: [['Bütün fenerleri söndür', kaz], ['Aynı anda 5 gölge askerin olsun', g => g.golgeEn >= 5], ['Zor\'da bitir', kazZor]],
  hayat: [['Son geceye dayan', kaz], ['Hiç düşmeden dayan', (g, k) => k && !g.ist.dus], ['Zor\'da dayan', kazZor]],
  bkule: [['Tepeye çık', kaz], ['Bir katı hasar almadan geç', g => g.ist.kusursuz > 0], ['Zor\'da tepeye çık', kazZor]],
  zemin: [['Bir turda son kalan ol', g => g.turKaz > 0], ['Şampiyon ol', kaz], ['Zor\'da şampiyon ol', kazZor]],
  sakla: [['Kazan', kaz], ['3 cesaret puanı al', g => g.ist.cesur >= 3], ['Zor\'da kazan', kazZor]],
  turnuva: SIRA, itis: SIRA, bomba: SIRA, kristal: SIRA, boss: SIRA, gece: SIRA,
  lider: [['Kralın Demircisi sonu', (g, k, t) => t === 'demirci2'], ['Hesaplaşma sonu', (g, k, t) => t === 'hesap'], ['Kralın Muhafızı sonu', (g, k, t) => t === 'birlik2']],
  halka: [['10 halka üst üste geç', g => g.yaris?.enSeri >= 10], ['Birinci ol', kaz], ['Zor\'da birinci ol', kazZor]],
};
export const RUTBE = [[0, 'Acemi'], [4, 'Nöbetçi'], [10, 'Savaşçı'], [18, 'Komutan'], [28, 'Kahraman'], [40, 'İki Dünyanın Efsanesi']];
export const IZLER = [[0, 'Yok'], [3, 'Kıvılcım', [0xffb35a, 0xff7a2a]], [8, 'Buz', [0x9ff0ff, 0xe8fbff]], [15, 'Gölge', [0x7a4fb0, 0xff6fce]], [24, 'Gökkuşağı', [0xff5a5e, 0xffc65a, 0x7fe08a, 0x5fb8f0, 0xb98cff]], [36, 'Altın', [0xffd23f, 0xfff1a8]]];
export const rutbe = n => RUTBE.filter(r => r[0] <= n).at(-1)[1];

export const saranEkle = {
  saranSifir() { this.ist = { enSeri: 0, dus: 0, sandik: 0, kusursuz: 0, cesur: 0, oldurme: 0 }; this.seri = 0; this.seriT = 0; this.buf = { ofke: 0, hiz: 0, kalkan: 0 }; this.temizK = kuralBos(this.kural); this.sanT = 0; this.gk = null; this.gkT = 5; this.cesT = 0; this.cesB = false; this.bulT = 0; this.bulS = 0; this.kizil = false; if (this.gkM) this.gkM.visible = false; },
  ozGuc() { return this.mod === 'hichan' || this.mod === 'meydan' || this.mod === 'karanlik'; }, // üç düğmesi kendine özel olan modlar
  savasta() { return SAVAS.has(this.mod); },
  // ---- vuruş serisi ----
  seriArt(e) {
    if (!this.savasta() || e.oyuncu) return; this.ist.oldurme++; this.seri++; this.seriT = SERI_SURE; this.ist.enSeri = Math.max(this.ist.enSeri, this.seri); const n = this.seri, o = this.oyuncu; if (n < 2) return; cal('seri' + Math.min(6, n - 1));
    if (n === 3) { o.can = Math.min(o.canMax, o.can + 15); this.ui.duyuru('3\'lü seri! +15 can', 'iyi', 1.4); }
    else if (n === 5) { this.bufVer('ofke', 7); if (this.ozGuc() && this.guc && this.mod !== 'meydan') { for (const k in this.guc) this.guc[k] = 0; } this.ui.duyuru(this.ozGuc() && this.mod !== 'meydan' ? '5\'li seri! Öfke, bütün güçlerin hazır' : '5\'li seri! Öfkelendin, çok sert vuruyorsun', 'bomba', 2); }
    else if (n === 8) { this.bufVer('kalkan', 40); this.ui.duyuru('8\'li seri! Kalkan kazandın', 'bomba', 2); }
    else if (n > 8 && n % 4 === 0) { this.bufVer('ofke', 7); o.can = Math.min(o.canMax, o.can + 15); this.ui.duyuru(`${n}'${[0, 0, 'li', 0, 'lü', 0, 'lı', 0, 'li', 0][n % 10] || { 10: 'lu', 20: 'li', 30: 'lu', 40: 'lı' }[n % 50] || 'lı'} seri! Durdurulamıyorsun`, 'bomba', 2); }
  },
  bufVer(k, n) { this.buf[k] = Math.max(this.buf[k], n); const o = this.oyuncu; this.parla(o.x, o.y + 1, o.z, { ofke: 0xff5a3c, hiz: 0x8ff6ff, kalkan: 0xffe27a }[k], 20, 6, .2); },
  bufHasar(e, h, kim) { // hasar hesabından hemen önce
    if (kim?.oyuncu && this.buf.ofke > 0) h *= 1.5; if (!e.oyuncu) return h; this.katHasar = true;
    if (this.buf.kalkan > 0) { const s = Math.min(h, this.buf.kalkan); this.buf.kalkan -= s; h -= s; this.parla(e.x, e.y + 1, e.z, 0xffe27a, 8, 4); cal('cekic'); if (this.buf.kalkan <= 0) this.ui.duyuru('Kalkanın kırıldı', 'uyari', 1.2); } return h;
  },
  // ---- gökten inen sandık ----
  sandikIndir(p) {
    const k = this.mod, q = p || (k === 'hayat' ? this.hayatYer(6, 22) : k === 'bkule' ? { x: 32.5 + rast(-7, 7), z: 32.5 + rast(-8, 8) } : bosYer(0, 6, 17)); if (!q || durakY(q.x, q.z) < GY - 2) return false;
    this.koyAlinan('sandik', q.x, q.z); const a = this.alinan[this.alinan.length - 1]; a.y0 = q.y || a.y; a.y = a.y0 + 18; a.sandik = true; this.ui.duyuru('Gökten sandık iniyor!', 'iyi', 2); cal('ikaz'); return true;
  },
  sandikAl(a) {
    a.yok = Infinity; this.ist.sandik++; cal('seviye'); this.parla(a.x, a.y + .6, a.z, 0xffd23f, 30, 7, .22); const k = this.mod, l = ['ofke', 'hiz', 'kalkan']; if (k !== 'bkule' && k !== 'meydan') l.push('kaynak'); const s = sec(l);
    if (s === 'kaynak') { if (k === 'hayat') { this.canta.odun += 6; this.canta.tas += 6; this.canta.kristal += 3; } else this.kaynakAl(4); this.ui.duyuru(k === 'hayat' ? 'Sandık: 6 odun, 6 taş, 3 kristal' : 'Sandık: 4 kaynak', 'bomba', 2); return; }
    this.bufVer(s, { ofke: 10, hiz: 12, kalkan: 50 }[s]); this.ui.duyuru({ ofke: 'Sandık: Öfke! Çok sert vuruyorsun', hiz: 'Sandık: Hız! Rüzgâr gibi koş', kalkan: 'Sandık: Kalkan! 50 hasarı durdurur' }[s], 'bomba', 2);
  },
  sandikAdim(dt) {
    for (const a of this.alinan) if (a.sandik && a.y > a.y0) { a.y = Math.max(a.y0, a.y - dt * 6); if (Math.random() < dt * 20) this.parla(a.x, a.y + 1, a.z, 0xffe27a, 1, 1); if (a.y === a.y0) { cal('carpma', uz(a, this.oyuncu)); this.parla(a.x, a.y + .2, a.z, 0xd9c4a0, 10, 4); } }
    if (!SANDIK.has(this.mod) || this.sarayda && this.mod === 'klasik' || (this.mod === 'hayat' && this.gece)) return; this.sanT += dt; const ara = this.mod === 'bkule' ? 14 : Math.max(20, Math.min(50, this.toplam / 6));
    if (this.sanT < ara || this.alinan.some(a => a.sandik && a.yok <= 0)) return; if (this.mod === 'bkule') { if (this.sanKat === this.kat || !(this.kahraman?.can > 0)) return; if (this.sandikIndir()) this.sanKat = this.kat; return; } this.sanT = this.sandikIndir() ? 0 : ara - 2;
  },
  // ---- turnuva ve zemin: ortaya çıkan güç kutusu ----
  kutuAdim(dt) {
    const t = this.alt(), L = KUTU[t], o = this.oyuncu; if (!L || (this.mod !== 'turnuva' && this.mod !== 'zemin')) return; if (this.geriT > 0 || this.turSon) { this.gk = null; this.gkT = 5; for (const v of this.v) v.agT = v.tuyT = v.hzT = 0; this.buf.hiz = 0; return; }
    for (const v of this.v) { if (v.agT > 0) v.agT -= dt; if (v.tuyT > 0) v.tuyT -= dt; if (v.hzT > 0) v.hzT -= dt; }
    if (!this.gk) { if ((this.gkT -= dt) > 0) return; this.gkT = .5; const p = this.kutuYer(t); if (!p) return; this.gk = { ...p, tur: sec(L), t: 14 }; this.parla(p.x, p.y + .8, p.z, 0xffd23f, 16, 5); cal('kristal', uz(p, o)); return; }
    const g = this.gk; if ((g.t -= dt) <= 0 || !blok(Math.floor(g.x), g.y - 1, Math.floor(g.z))) { this.gk = null; this.gkT = 5; return; }
    const v = this.v.find(v => !v.sil && v.can > 0 && !v.boss && !v.avT && uz(v, g) < 1.25 && Math.abs(v.y - g.y) < 1.8); if (!v) return; this.gk = null; this.gkT = 7; this.parla(g.x, g.y + .8, g.z, 0xffd23f, 22, 6);
    if (g.tur === 'hiz') v.oyuncu ? this.buf.hiz = 6 : v.hzT = 5; else if (g.tur === 'agir') v.agT = 7; else if (g.tur === 'tuy') v.tuyT = 5; else v.kalp = (v.kalp || 0) + 1; if (v.oyuncu) { cal('seviye'); this.ui.duyuru(KAD[g.tur], 'bomba', 1.6); }
  },
  kutuYer(t) {
    const o = this.oyuncu; if (t === 'zemin') { const k = ZEMIN.filter(y => y < o.y + .5)[0]; if (k === undefined || !this.hucre?.length) return null; for (let i = 0; i < 40; i++) { const [x, y, z] = sec(this.hucre); if (y === k && blok(x, y, z)) return { x: x + .5, y: y + 1, z: z + .5 }; } return null; }
    const R = t === 'itis' ? Math.max(2, this.daR - 3) : t === 'boss' ? 14 : 16; for (let i = 0; i < 20; i++) { const a = rast(0, 6.28), r = (t === 'boss' ? 6 : 0) + Math.sqrt(Math.random()) * (R - (t === 'boss' ? 6 : 0)), x = Math.floor(32 + Math.cos(a) * r) + .5, z = Math.floor(32 + Math.sin(a) * r) + .5; if (durakY(x, z) === GY + 1) return { x, y: GY + 1, z }; } return null;
  },
  // ---- saklambaç: arayıcının burnunun dibinde durma ve çabuk bulma ----
  cesaretAdim(dt) {
    if (this.mod !== 'sakla') return; this.bulT -= dt; if (this.rol !== 'saklan' || this.haz > 0) return; const o = this.oyuncu, D = Math.min(99, ...this.v.filter(v => v.ara && v.hal !== 'kova').map(v => uz(v, o)));
    if (D > 8) this.cesB = false; if (this.cesB || D > 4.5 || !this.kilik || this.durT < .35 || this.supheli >= 1) { this.cesT = 0; return; } if ((this.cesT += dt) < 1.1) return; this.cesT = 0; this.cesB = true; this.ist.cesur++; this.puan += 3; cal('seri3'); this.ui.duyuru('Burnunun dibindesin! Cesaret +3 puan', 'bomba', 1.8);
  },
  buldumSeri() { if (this.mod !== 'sakla') return; this.bulS = this.bulT > 0 ? this.bulS + 1 : 1; this.bulT = 20; if (this.bulS < 2) return; this.ist.cesur++; this.puan += 3; this.turT += 5; cal('seri' + Math.min(6, this.bulS + 1)); this.ui.duyuru(`Üst üste ${this.bulS}! +3 puan, +5 saniye`, 'bomba', 2); },
  // ---- ortak adım ve görüntü ----
  saranAdim(dt) {
    const o = this.oyuncu, B = this.buf; if (!o) return; if (o.can <= 0) { if (!this.dusB) { this.dusB = true; this.ist.dus++; this.seri = 0; this.seriT = 0; B.ofke = B.hiz = B.kalkan = 0; } } else this.dusB = false;
    if (this.seri && (this.seriT -= dt) <= 0) this.seri = 0; if (B.ofke > 0) B.ofke -= dt; if (B.hiz > 0) B.hiz -= dt; this.sandikAdim(dt); this.kutuAdim(dt); this.cesaretAdim(dt);
  },
  gucler() { const o = this.oyuncu, B = this.buf, l = []; if (B.ofke > 0) l.push(['Öfke', Math.ceil(B.ofke) + ' sn', '#ff7a59']); if (B.hiz > 0) l.push(['Hız', Math.ceil(B.hiz) + ' sn', '#8ff0e8']); if (B.kalkan > 0) l.push(['Kalkan', Math.ceil(B.kalkan), '#ffe27a']); if (o.agT > 0) l.push(['Ağır', Math.ceil(o.agT) + ' sn', '#d9b4ff']); if (o.tuyT > 0) l.push(['Tüy', Math.ceil(o.tuyT) + ' sn', '#fff1dc']); if (this.yaris?.turbo > 0) l.push(['Turbo x2', Math.ceil(this.yaris.turbo) + ' sn', '#ffd23f']); return l; },
  saranHedef(l) { const a = this.alinan.find(a => a.sandik && a.yok <= 0); if (a) l.push({ x: a.x, y: a.y + 1.8, z: a.z, r: '#ffd23f', ad: 'Sandık' }); if (this.gk) l.push({ x: this.gk.x, y: this.gk.y + 1.8, z: this.gk.z, r: '#ffd23f', ad: 'Güç' }); },
  saranGorsel(dt) {
    const o = this.oyuncu, mac = this.durum === 'mac'; if (this.gk || this.gkM?.visible) { this.gkM ??= (() => { const m = new THREE.Mesh(kutular([[0, 0, 0, .75, .75, .75, 0xffc23f], [0, 0, 0, .8, .2, .8, 0xfff1dc], [0, 0, 0, .2, .8, .8, 0xfff1dc], [0, 0, 0, .8, .8, .2, 0xfff1dc]]), new THREE.MeshBasicMaterial({ vertexColors: true })); this.sahne.add(m); return m; })(); const g = this.durum !== 'menu' && this.gk; this.gkM.visible = !!g; if (g) { this.gkM.position.set(g.x, g.y + .75 + Math.sin(this.zaman * 3) * .15, g.z); this.gkM.rotation.y = this.zaman * 2; } }
    if (!mac || !o || o.can <= 0 || this.par.length > 200 || this.alt() === 'sakla') return; const h = Math.hypot(o.vx, o.vz), P = (renk, b, y = .2, vy = 2) => this.par.push({ x: o.x + rast(-.3, .3), y: o.y + y, z: o.z + rast(-.3, .3), vx: rast(-.4, .4), vy, vz: rast(-.4, .4), t: rast(.3, .6), renk, b });
    const R = this.izR; if (R && h > 3 && Math.random() < dt * 16) P(R[(this.izI = (this.izI || 0) + 1) % R.length], .13, o.ucus ? .8 : .15); if (this.buf.ofke > 0 && Math.random() < dt * 22) P(Math.random() < .5 ? 0xff5a3c : 0xffb35a, .15, rast(.2, 1.7), 4); if (this.buf.hiz > 0 && h > 2 && Math.random() < dt * 20) P(0x9ff0ff, .1, rast(.2, 1.6), 1); if (this.buf.kalkan > 0 && Math.random() < dt * 9) P(0xffe27a, .1, rast(.3, 1.9), 2);
  },
};
