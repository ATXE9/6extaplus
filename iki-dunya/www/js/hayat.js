// Hayatta Kalma: ıssız ada, gündüz kaynak topla ve ev kur, gece gölgelere dayan.
import * as THREE from '../lib/three.module.min.js';
import { GY, NY, BLOK, blok, durakY, carpar, gorur, agacBlok } from './dunya.js';
import { SILAH } from './ayarlar.js';
import { kuralBos } from './ozel.js';
import { bossTemiz } from './boss.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v)), B = BLOK;
const GECE = { 1: 1, 2: 1, 3: 2, 5: 3, 10: 5, 15: 7, 20: 9 }; // seçilen dakikaya göre gece sayısı
export const YENI = ['hayat', 'bkule', 'zemin', 'sakla', 'turnuva', 'gkral', 'meydan', 'karanlik'];
export const saat = s => { const k = Math.ceil(s); return `${k / 60 | 0}:${String(k % 60).padStart(2, '0')}`; };
export const HAK = { Kolay: 5, Normal: 3, Zor: 2 }, MALZEME = { odun: 'Odun', tas: 'Taş', toprak: 'Toprak', kristal: 'Kristal' };
// Elde taşınıp konabilen bloklar
export const KOY = [{ ad: 'Tahta', b: B.TAHTA, m: 'odun', n: 1, renk: '#b07a4a' }, { ad: 'Taş', b: B.TAS, m: 'tas', n: 1, renk: '#8f88a8' }, { ad: 'Kapı', b: B.KAPI, m: 'odun', n: 2, renk: '#8a2445' }, { ad: 'Fener', b: B.FENER, m: 'odun', n: 2, renk: '#ffd27a' }, { ad: 'Toprak', b: B.TOPRAK, m: 'toprak', n: 1, renk: '#6b4a3c' }];
export const YAP = {
  balta: { ad: 'Taş Balta', bedel: { odun: 6, tas: 4 }, yazi: 'Sert vurur, blokları iki kat hızlı kırar.' },
  arbalet: { ad: 'Arbalet', bedel: { odun: 8, kristal: 2 }, yazi: 'Uzaktan ve uçanlara ateş eder.' },
  kristal: { ad: 'Kristal Tüfek', bedel: { tas: 10, kristal: 8 }, yazi: 'Çok hızlı ateş eder.' },
  zirh: { ad: 'Zırh', bedel: { tas: 8, kristal: 2 }, enCok: 3, yazi: 'Canın 30 artar.' },
  kule: { ad: 'Ok kulesi', bedel: { odun: 12, tas: 8 }, enCok: 3, yazi: 'Önüne kurulur, gölgelere kendisi ateş eder.' },
  merhem: { ad: 'Merhem', bedel: { odun: 4, kristal: 1 }, yazi: 'Canını hemen doldurur.' },
};
// blok: [kırma süresi, malzeme, adet]
const KIR = { [B.KUTUK]: [.6, 'odun', 1], [B.TAHTA]: [.4, 'odun', 1], [B.KAPI]: [.4, 'odun', 2], [B.FENER]: [.3, 'odun', 2], [B.TAS]: [.8, 'tas', 1], [B.KOR]: [1, 'kristal', 1], [B.TOPRAK]: [.35, 'toprak', 1], [B.CIM]: [.35, 'toprak', 1], [B.KUM]: [.3, 'toprak', 1] };
const KIRC = { [B.TAS]: 7, [B.KAPI]: 6, [B.KOR]: 7, [B.TAHTA]: 4, [B.KUTUK]: 4 }; // gölgelerin bloğu yıkması için gereken vuruş
const G = (o) => bossTemiz({ renk: { giysi: '213', sus: '639', ten: '112', goz: 'f7f' }, yuz: 'iki', govde: 'sade', guc: [], ...o });
export const TUR = {
  g: { gor: G({ kafa: 'bos' }), silah: 'pala', can: 38, gucK: .8, boy: .95 },
  n: { gor: G({ kafa: 'kukuleta', yuz: 'tek', govde: 'cuppe', renk: { giysi: '134', sus: '29a', ten: '112', goz: '7ff' } }), silah: 'arbalet', can: 32, gucK: .7, boy: .95 },
  d: { gor: G({ kafa: 'boynuz', yuz: 'dis', govde: 'kemik', renk: { giysi: '312', sus: 'a44', ten: '223', goz: 'f64' } }), silah: 'pala', can: 130, gucK: 1.5, boy: 1.45, kir: 2.5 },
  y: { gor: G({ kafa: 'kulak', kanat: 1, renk: { giysi: '224', sus: '55b', ten: '112', goz: 'fd4' } }), silah: 'arbalet', can: 26, gucK: .6, boy: .8, havaci: true },
};
export const KRAL = bossTemiz({ ad: 'Gece Kralı', soz: 'Güneş bir daha doğmayacak!', kafa: 'tac', yuz: 'kizgin', govde: 'cuppe', silah: 'balta', renk: { giysi: '213', sus: '85d', ten: '112', goz: 'f4f' }, pelerin: 1, halka: 1, boy: 2, guc: ['darbe', 'firlat', 'hamle', 'yagmur'] });

export const hayatEkle = {
  ozMu() { return this.mod === 'ozel' || YENI.includes(this.mod); }, // haritası ve düşmanları özel bölüm altyapısını kullanan modlar
  hayatOz: () => ({ ad: 'Hayatta Kalma', taban: 'ada', renk: 0, gok: 2, kanat: 0, hedef: 'dayan', tohum: Math.random() * 1e6 | 0, liste: [], isaret: [] }),
  hayatBasla(dk) {
    this.geceTop = GECE[dk] || Math.max(1, Math.round(dk / 2)); const tur = this.toplam / this.geceTop; Object.assign(this, { kuralT: kuralBos(this.kural), geceUz: dk <= 1 ? 32 : tur * .45, gunUz: dk <= 1 ? 28 : tur * .55, gunNo: 1, gece: false, geceK: 0, dayanilan: 0, hak: HAK[this.zor.ad], olduB: false, canta: { odun: 0, tas: 0, toprak: 0, kristal: 0 }, koyS: 0, koyT: 0, kirT: 0, kirB: null, kirH: new Map(), fenerler: [], gelecek: [], gelT: 0, hedefB: null });
    this.fazT = this.gunUz; const y = durakY(32, 34); this.kayitYer = { x: 32.5, y: y < 0 ? GY + 1 : y, z: 34.5 }; this.oyuncu = this.ekle('oyuncu', 0, 32.5, 34.5, { y: this.kayitYer.y + .05, kanatli: false }); this.oyuncu.silahlar = ['kilic']; this.yaw = this.oyuncu.yon = Math.PI; this.bakY = undefined;
    for (let i = 0; i < 4; i++) this.hayatYemek(); this.hayatRenk(); evreAyar(0); this.ui.duyuru('Ağaca ya da taşa yaklaş, Vur\'a basılı tut', 'iyi', 5);
  },
  hayatYer(enAz, enCok, o = this.oyuncu) { for (let i = 0; i < 60; i++) { const x = rast(4, 60), z = rast(4, 60), y = durakY(x, z), D = Math.hypot(x - o.x, z - o.z); if (y >= GY - 1 && D > enAz && D < enCok && !carpar(x, y + .05, z, .35, 1.8)) return { x, y, z }; } return null; },
  hayatYemek() { const p = this.hayatYer(5, 40); if (!p) return; this.koyAlinan('can', p.x, p.z); const a = this.alinan[this.alinan.length - 1]; a.y = p.y; a.tek = true; },
  hayatRenk() { const k = this.geceK, q = this.kizil ? k : 0; this.dunya.mat.color.setRGB(1 - (.52 - .3 * q) * k, 1 - (.48 + .1 * q) * k, 1 - (.2 + .28 * q) * k); },

  // ---------- kırma ve koyma ----------
  hayatHedef() { // nişandaki blok; nişan boşa bakıyorsa oyuncunun hemen önündeki blok
    const o = this.oyuncu, f = [Math.sin(this.yaw), Math.cos(this.yaw)], cp = Math.cos(this.pitch), d = [f[0] * cp, -Math.sin(this.pitch), f[1] * cp], bx = o.x - f[1] * .55, by = o.y + 1.75, bz = o.z + f[0] * .55; let once = null;
    for (let t = .2; t < 4.6; t += .08) { const q = [Math.floor(bx + d[0] * t), Math.floor(by + d[1] * t), Math.floor(bz + d[2] * t)]; if (blok(...q)) return { vur: q, once }; once = q; }
    for (const u of [.8, 1.4, 2]) for (const h of [1, 0]) { const q = [Math.floor(o.x + f[0] * u), Math.floor(o.y + h + .1), Math.floor(o.z + f[1] * u)]; if (blok(...q)) return { vur: q, once: null }; } return { vur: null, once: null };
  },
  hayatKoyYer(r) {
    const o = this.oyuncu, f = [Math.sin(this.yaw), Math.cos(this.yaw)], oy = Math.floor(o.y + .1), bos = q => q && q[1] > 0 && q[1] < NY - 3 && q[0] > 0 && q[0] < 63 && q[2] > 0 && q[2] < 63 && !blok(...q) && !this.v.some(v => v.can > 0 && q[0] < v.x + .32 && q[0] + 1 > v.x - .32 && q[2] < v.z + .32 && q[2] + 1 > v.z - .32 && q[1] < v.y + 1.75 && q[1] + 1 > v.y + .02), komsu = ([x, y, z]) => blok(x, y - 1, z) || blok(x, y + 1, z) || blok(x + 1, y, z) || blok(x - 1, y, z) || blok(x, y, z + 1) || blok(x, y, z - 1);
    if (r.vur && r.once && bos(r.once) && Math.hypot(r.once[0] + .5 - o.x, r.once[2] + .5 - o.z) > 1.15) return r.once;
    const [x, z] = r.vur ? [r.vur[0], r.vur[2]] : [Math.floor(o.x + f[0] * 1.9), Math.floor(o.z + f[1] * 1.9)]; for (let y = oy - (blok(x, oy - 1, z) ? 0 : 1); y <= oy + 3; y++) { const q = [x, y, z]; if (bos(q) && komsu(q)) return q; } return null;
  },
  hayatKir(x, y, z) {
    const t = blok(x, y, z), k = KIR[t], c = this.canta, yaprak = t === B.YAPRAK || t === B.YESIL || t === B.CICEK; let n = 1; this.kirH.delete(x + ',' + y + ',' + z);
    this.dunya.yaz(x, y, z, 0); this.parla(x + .5, y + .5, z + .5, yaprak ? 0x5f8040 : 0xd9c4a0, 7, 3); cal('carpma');
    if (t === B.KUTUK) { // ağaç devrilir: üstteki gövde ve yapraklar da iner
      let u = y; while (blok(x, u + 1, z) === B.KUTUK) { this.dunya.yaz(x, ++u, z, 0); n++; } for (let a = -3; a <= 3; a++) for (let b = 0; b <= 4; b++) for (let e = -3; e <= 3; e++) { const X = x + a, Y = u - 1 + b, Z = z + e, q = blok(X, Y, Z); if (q === B.YAPRAK || q === B.YESIL || q === B.CICEK) { this.dunya.yaz(X, Y, Z, 0); if (Math.random() < .3) this.parla(X + .5, Y + .5, Z + .5, 0x5f8040, 1, 3, .3); } }
      if (Math.random() < .4) { this.koyAlinan('can', x + .5, z + .5); this.alinan[this.alinan.length - 1].tek = true; }
    }
    if (t === B.FENER) this.fenerler = this.fenerler.filter(q => q.x !== x + .5 || q.y !== y || q.z !== z + .5); if (k) { c[k[1]] += k[2] * n; cal('al'); if (!this.ilkYap && c.odun >= 6 && c.tas >= 4) { this.ilkYap = true; cal('seviye'); this.ui.duyuru('Balta yapabilirsin! Sol üstteki Yap düğmesine dokun', 'bomba', 4); } }
  },
  hayatGiris(dt) {
    const o = this.oyuncu; if (giris.fuzeBas) { giris.fuzeBas = false; for (let i = 0; i < KOY.length; i++) { this.koyS = (this.koyS + 1) % KOY.length; if (this.canta[KOY[this.koyS].m] >= KOY[this.koyS].n) break; } cal('dugme'); }
    this.koyT -= dt; if (o.can <= 0) { this.hedefB = null; this.kirT = 0; giris.bombaBas = false; return; } const r = this.hedefB = this.hayatHedef(), S = KOY[this.koyS], yakin = !SILAH[o.silah].mermi;
    r.kule = r.vur && this.kuleBul(r.vur[0], r.vur[2], 0); r.koy = this.canta[S.m] >= S.n ? this.hayatKoyYer(r) : null;
    if (giris.bombaBas || (giris.bomba && this.koyT <= 0)) { const ilk = giris.bombaBas; giris.bombaBas = false; this.koyT = ilk ? .38 : .2; if (r.koy) { this.dunya.yaz(...r.koy, S.b); this.canta[S.m] -= S.n; cal('cekic'); if (S.b === B.FENER) this.fenerler.push({ x: r.koy[0] + .5, y: r.koy[1], z: r.koy[2] + .5 }); } else if (ilk) this.ui.duyuru(this.canta[S.m] < S.n ? `${MALZEME[S.m]} yok. Önce topla` : 'Buraya konmuyor', 'uyari', 1.6); }
    const dus = this.nisan && uz(this.nisan, o) < 4.2; if (!giris.vur || !r.vur || dus) { this.kirT = 0; return; }
    if (!yakin) { if (!(this.zaman - this.kirU < 9) && !this.nisan) { this.kirU = this.zaman; this.ui.duyuru('Blok kırmak için kılıcı ya da baltayı seç', 'iyi', 2.5); } return; } if (r.kule) return;
    const a = r.vur.join(); if (a !== this.kirB) { this.kirB = a; this.kirT = 0; } this.kirT += dt; if (Math.random() < dt * 12) this.parla(r.vur[0] + rast(.1, .9), r.vur[1] + rast(.1, .9), r.vur[2] + rast(.1, .9), 0xe8d8b8, 1, 2);
    const s = (KIR[blok(...r.vur)] || [.15])[0] * (o.silah === 'balta' ? .5 : 1); if (this.kirT >= s) { this.kirT = 0; this.hayatKir(...r.vur); }
  },
  // ---------- yapım ----------
  yapEdilir(k) { const q = YAP[k], o = this.oyuncu; if (SILAH[k] ? o.silahlar.includes(k) : q.enCok && this.yapi[k] >= q.enCok) return false; return Object.entries(q.bedel).every(([m, n]) => this.canta[m] >= n); },
  yapEt(k) {
    if (!this.yapEdilir(k)) return ''; const o = this.oyuncu; let y;
    if (k === 'merhem' && o.can >= o.canMax) return 'Canın zaten dolu'; if (k === 'kule' && !(y = this.hayatKuleYer())) return 'Kule için önünde düz ve boş yer lazım'; for (const [m, n] of Object.entries(YAP[k].bedel)) this.canta[m] -= n;
    if (SILAH[k]) { o.silahlar.push(k); this.silahSec(k); } if (k === 'zirh') { this.yapi.zirh = (this.yapi.zirh || 0) + 1; o.canMax += 30; o.can = Math.min(o.canMax, o.can + 30); } if (k === 'merhem') { o.can = o.canMax; cal('can'); }
    if (k === 'kule') { this.yapi.kule++; this.kuleKur(0, 9 + this.yapi.kule, 0, y); } cal('insa'); return `${YAP[k].ad} hazır`;
  },
  hayatKuleYer() { const o = this.oyuncu; for (const u of [4, 5, 6]) for (const s of [0, .5, -.5, 1, -1]) { const x = Math.floor(o.x + Math.sin(this.yaw + s) * u), z = Math.floor(o.z + Math.cos(this.yaw + s) * u), y = durakY(x, z); let ok = y > 0 && y < NY - 14 && Math.abs(y - o.y) < 4 && !this.kule.some(k => Math.hypot(k.x - x, k.z - z) < 4); for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) { if (!blok(x + a, y - 1, z + b)) ok = false; for (let q = 0; q < 8 && ok; q++) if (blok(x + a, y + q, z + b)) ok = false; } if (ok) return [x, y, z]; } return null; },

  // ---------- gece ----------
  golge(t, x, y, z) {
    const T = TUR[t], k = { Kolay: .8, Normal: 1, Zor: 1.25 }[this.zor.ad], v = this.ekle('boss', 1, x, z, { y, no: T.gor, silah: T.silah, ozel: t, havaci: T.havaci, kanatli: !!T.havaci, gucK: T.gucK, kir: T.kir || 1, rol: 'ozel', oyuncu: false, bekle: 1, hal: 'dur', aci: Math.random() * 6.28, yuva: [x, y, z], uyan: true, boyK: T.boy * this.kural.dusBoy });
    v.can = v.canMax = T.can * k * (1 + this.gunNo * .06); v.model.kok.scale.setScalar(v.boyK); this.parla(x, y + 1, z, 0x7a4fb0, 14, 4); return v;
  },
  geceListe() { // bu gece gelecekler
    const g = this.gunNo, p = g / this.geceTop, n = Math.min(26, Math.round((this.zor.akin + 2 + g * 1.7) * (this.kizil ? 1.3 : 1) * Math.min(1.3, this.geceUz / 40))), l = []; for (let i = 0; i < n; i++) l.push(g >= 2 && i % 6 === 5 ? 'd' : (g >= 3 || p > .6) && i % 5 === 3 ? 'y' : (g >= 2 || p === 1) && i % 3 === 2 ? 'n' : 'g'); return l;
  },
  geceBas() {
    this.gece = true; this.fazT = this.geceUz; this.kizil = this.gunNo % 3 === 2 && this.gunNo < this.geceTop; this.gelecek = this.geceListe(); this.gelAra = this.geceUz * .7 / this.gelecek.length; this.gelT = 2; const son = this.gunNo === this.geceTop; evreAyar(son ? 3 : 2); cal('alarm');
    this.ui.duyuru(son ? 'Son gece! Gece Kralı geliyor' : this.kizil ? 'Kızıl ay! Daha çok gölge, iki kat kristal' : `${this.gunNo}. gece başladı. Gölgeler geliyor!`, 'uyari', 4); this.kralT = son ? Math.min(12, this.geceUz * .25) : 0;
  },
  safak() {
    for (const v of this.v) if (v.takim && v.can > 0) { v.sil = true; this.parla(v.x, v.y + 1, v.z, 0xffb35a, 16, 5); } this.mermi = this.mermi.filter(m => !m.takim); this.fuze = []; this.dusen = []; this.kahraman = null; this.dayanilan = this.gunNo; cal('seviye');
    if (this.gunNo >= this.geceTop) return this.modBitir(true, 'hayat'); if (this.kizil) { this.kizil = false; this.sanT = 99; } this.gece = false; this.gunNo++; this.fazT = this.gunUz; evreAyar(0); this.ui.duyuru('Güneş doğdu! Evini onar, yeni malzeme topla', 'iyi', 4); this.buyut(6, 4, 2); for (let i = 0; i < 2; i++) this.hayatYemek();
  },
  buyut(a, t, k) { // sabahları ağaç, taş ve kristal yeniden çıkar
    const bos = (x, y, z, r) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let q = 1; q < 5; q++) if (blok(x + i, y + q, z + j)) return false; return true; };
    for (let i = 0; i < a + t + k; i++) { const p = this.hayatYer(7, 50); if (!p) continue; const x = p.x | 0, y = p.y, z = p.z | 0; if (blok(x, y - 1, z) !== B.CIM || !bos(x, y, z, i < a ? 3 : 1) || this.fenerler.some(f => Math.hypot(f.x - x, f.z - z) < 6)) continue; for (const q of i < a ? agacBlok(x, y, z, Math.random()) : i < a + t ? [[x, y, z, B.TAS], [x + 1, y, z, B.TAS], [x, y, z + 1, B.TAS], [x, y + 1, z, B.TAS]] : [[x, y, z, B.KOR], [x, y + 1, z, B.KOR]]) if (!blok(q[0], q[1], q[2])) this.dunya.yaz(...q); }
    for (const v of this.v) for (let i = 0; i < 12 && carpar(v.x, v.y, v.z, .3, 1.7); i++) v.y = Math.floor(v.y) + 1;
  },
  golgeYik(v, dt) { // yolu kapanan gölge önündeki bloğu yıkar
    const o = this.oyuncu; if (o.can <= 0 || v.havaci || v.boss) return; const D = uz(v, o), dy = o.y - v.y; if (v.silah === 'pala' ? D < 2.4 && Math.abs(dy) < 1.9 : v.dusman && D < 14 && gorur(v.x, v.y + 1.4, v.z, o.x, o.y + 1.2, o.z)) { v.enYak = D; v.takT = 0; return; }
    if (!(D > (v.enYak ?? 99) - .5)) { v.enYak = D; v.takT = 0; return; } if ((v.takT = (v.takT || 0) + dt) < 2) return; if (D > (v.enYak ?? 99) + 6) v.enYak = D; if ((v.yikT = (v.yikT || 0) - dt) > 0) return; v.yikT = .75;
    const a = [(o.x - v.x) / (D || 1), (o.z - v.z) / (D || 1)], y = Math.floor(v.y + .1), ad = []; if (D < 2.2 && dy > 1.5) ad.push([Math.floor(o.x), Math.floor(o.y) - 1, Math.floor(o.z)], [Math.floor(v.x), y + 2, Math.floor(v.z)]); for (const u of [.75, 1.3]) for (const h of dy < -1.5 ? [0, -1, 1] : [1, 0, 2]) ad.push([Math.floor(v.x + a[0] * u), y + h, Math.floor(v.z + a[1] * u)]); if (dy < -1.5) ad.push([Math.floor(v.x), y - 1, Math.floor(v.z)]);
    const q = ad.find(q => blok(...q)); if (!q) return; v.salla = .28; v.yon = Math.atan2(a[0], a[1]); cal('vur', D); this.parla(q[0] + .5, q[1] + .5, q[2] + .5, 0xb08a6a, 5, 3); const k = this.kuleBul(q[0], q[2], 0); if (k) return this.kuleHasar(k, 14 * v.kir);
    const key = q.join(), h = (this.kirH.get(key) || 0) + v.kir; if (h < (KIRC[blok(...q)] || 3)) return this.kirH.set(key, h); this.kirH.delete(key); if (blok(...q) === B.FENER) this.fenerler = this.fenerler.filter(f => f.x !== q[0] + .5 || f.y !== q[1] || f.z !== q[2] + .5); this.dunya.yaz(...q, 0); cal('carpma', D); v.takT = 1; v.yolT = 0;
    if (!(this.zaman - this.yikU < 12)) { this.yikU = this.zaman; this.ui.duyuru('Gölgeler duvarını yıkıyor!', 'uyari', 2.5); }
  },
  hayatOldu(e) { e.sil = true; if (e.yar) return; if (this.kizil && Math.random() < .5) this.canta.kristal++; if (e.boss) { this.bossOldu(e); if (e === this.kahraman) this.kahraman = null; this.canta.kristal += 5; } this.yenilen++; if (Math.random() < .2) { this.koyAlinan('can', e.x, e.z); const a = this.alinan[this.alinan.length - 1]; a.y = e.y; a.tek = true; } else if (Math.random() < .3 || e.ozel === 'd') { this.canta.kristal++; this.ui.duyuru('Gölgeden 1 kristal düştü', 'iyi', 1.4); } },
  hakAdim(son) { const o = this.oyuncu; if (o.can > 0) this.olduB = false; else if (!this.olduB) { this.olduB = true; if (--this.hak <= 0) { this.modBitir(false, son); return true; } this.ui.duyuru(this.hak === 1 ? 'Son hakkın kaldı!' : `${this.hak} hakkın kaldı`, 'uyari', 3); } return false; },
  hayatIsle(dt) {
    this.kalan = Math.max(0, this.kalan - dt); if (this.hakAdim('hayat')) return; this.fazT -= dt; const hk = this.gece ? 1 : sik(1 - this.fazT / Math.min(8, this.gunUz * .3), 0, .55), e = this.geceK; this.geceK += sik(hk - this.geceK, -dt * .5, dt * .3); if (e !== this.geceK) this.hayatRenk();
    if (!this.gece) { const s = Math.ceil(this.fazT); if (s === 10 && this.uyG !== this.gunNo) { this.uyG = this.gunNo; cal('ikaz'); this.ui.duyuru('Hava kararıyor! Duvarını kapat', 'uyari', 3); } if (this.fazT <= 0) this.geceBas(); return; }
    if (this.fazT <= 0) return this.safak(); for (const v of this.v) if (v.ozel && v.can > 0) this.golgeYik(v, dt);
    if (this.kralT > 0 && (this.kralT -= dt) <= 0) { const p = this.hayatYer(10, 26); if (p) { const v = this.bossKur(KRAL, p.x, p.y, p.z); v.can = v.canMax = 420 * { Kolay: .8, Normal: 1, Zor: 1.3 }[this.zor.ad] * Math.min(1.8, .7 + this.geceTop * .13); v.uyan = true; this.kahraman = v; } else this.kralT = .5; }
    if ((this.gelT -= dt) <= 0 && this.gelecek.length && this.v.filter(v => v.takim && v.can > 0).length < 13) { const p = this.hayatYer(13, 34); if (p && !this.fenerler.some(f => Math.hypot(f.x - p.x, f.z - p.z) < 7)) { const t = this.gelecek.shift(); this.golge(t, p.x, p.y + (t === 'y' ? 6 : .05), p.z); this.gelT = this.gelAra; } else this.gelT = .2; }
  },
  hayatHud(r) {
    const o = this.oyuncu, c = this.canta, l = r.hedef; r.sure = this.fazT; r.evre = this.gece ? `Gece ${this.gunNo}/${this.geceTop}` : `Gündüz, geceye kalan`; r.yazi = `${this.kahraman ? `<b>Süre</b> ${saat(this.fazT)}<br>` : ''}<b>Odun</b> ${c.odun} <b>Taş</b> ${c.tas}<br><b>Toprak</b> ${c.toprak} <b>Kristal</b> ${c.kristal}<br><b class="r">Hak</b> ${this.hak}`;
    const yak = f => f.sort((a, b) => uz(a, o) - uz(b, o))[0]; if (this.gece) { const e = yak(this.v.filter(v => v.ozel && v.can > 0 && v !== this.kahraman)); if (e) l.push({ x: e.x, y: e.y + 2.4, z: e.z, r: '#ff6fce', ad: 'Gölge' }); } if (o.can < o.canMax * .6) { const a = yak(this.alinan.filter(a => a.tur === 'can' && a.yok <= 0)); if (a) l.push({ x: a.x, y: a.y + 1.6, z: a.z, r: '#7fe08a', ad: 'Yiyecek' }); }
  },
  hayatGorsel() { // seçilen bloğun çerçevesi
    const ac = this.mod === 'hayat' && this.durum === 'mac' && this.hedefB; if (!ac) { if (this.mod === 'hayat' && this.cerceve) this.cerceve.visible = false; return; }
    if (!this.cerceve) { this.cerceve = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)), new THREE.LineBasicMaterial({ color: 0xffffff, fog: false })); this.sahne.add(this.cerceve); }
    const kir = giris.vur && ac.vur && !ac.kule, q = kir ? ac.vur : ac.koy || ac.vur, C = this.cerceve; C.visible = !!q; if (!q) return; C.position.set(q[0] + .5, q[1] + .5, q[2] + .5); C.scale.setScalar(kir ? 1 - Math.min(.35, this.kirT * .3) : 1); C.material.color.setHex(kir || !ac.koy ? 0xffffff : 0x6ff0e0);
  },
};
