// Zemin Çöküyor: basılan blok biraz sonra düşer. Sekiz yarışçı, üst üste katlar, son kalan turu kazanır.
import * as THREE from '../lib/three.module.min.js';
import { blok, ZEMIN } from './dunya.js';
import { kuralBos } from './ozel.js';
import { cal, evreAyar } from './ses.js';
import { saat } from './hayat.js';

const rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v)), karistir = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const PUAN = [10, 7, 5, 4, 3, 2, 1, 0], AD = ['Çakıl', 'Fındık', 'Zıpzıp', 'Boncuk', 'Tırtıl', 'Kıvılcım', 'Pıtır'];
const AYAR = { Kolay: { bekle: 1, hata: 4.2, tepki: .5, hiz: 4, it: 0, sek: .5, dal: .42, ben: 1.45 }, Normal: { bekle: .75, hata: 3.2, tepki: .38, hiz: 4.5, it: .2, sek: .35, dal: .26, ben: 1.3 }, Zor: { bekle: .55, hata: .5, tepki: .12, hiz: 5.4, it: .6, sek: 0, dal: .02, ben: 1 } };
const hu = (x, y, z) => x + 64 * (z + 64 * y);

export const zeminEkle = {
  zeminOz: () => ({ ad: 'Zemin Çöküyor', taban: 'zemin', renk: 0, gok: 3, kanat: 0, hedef: 'dayan', r: 12, kat: 4, tema: 0, liste: [], isaret: [] }),
  zeminBasla() { // turlar, seçilen süre dolana kadar sürer
    Object.assign(this, { butce: this.toplam, kuralT: kuralBos(this.kural), turNo: 0, turKaz: 0, skor: [{ ad: 'Sen', p: 0, ben: true }, ...AD.map(ad => ({ ad, p: 0 }))] });
    this.oyuncu = this.ekle('oyuncu', 0, 32.5, 32.5, { y: 34, kanatli: false }); this.oyuncu.silahlar = ['kilic']; this.zeminTur();
  },
  zeminTur() {
    this.turNo++; this.turT = this.turUz = this.butce < 100 ? this.butce : 75; this.geriT = 3; this.sonTik = 4; const o = this.oyuncu, R = this.oz.r = 14; this.oz.tema = (this.turNo - 1) % 3; if (this.turNo > 1) this.dunya.kur(); this.v = this.v.filter(v => { if (!v.oyuncu) v.model.sil(); return v.oyuncu; }); this.catlak = new Map(); this.parcaD = []; this.sira = [];
    const y = ZEMIN[0] + 1.05, yer = i => { const a = i / 8 * 6.283; return [32.5 + Math.cos(a) * (R - 4), 32.5 + Math.sin(a) * (R - 4), a]; };
    const [ox, oz, oa] = yer(0); Object.assign(o, { x: ox, y, z: oz, vx: 0, vy: 0, vz: 0, savrul: null, can: o.canMax }); this.yaw = o.yon = Math.atan2(32.5 - ox, 32.5 - oz); this.pitch = .42; this.bakY = undefined; void oa;
    AD.forEach((ad, i) => { const [x, z] = yer(i + 1), v = this.ekle(i % 2 ? 'biz' : 'rakip', 1, x, z, { y, no: i, ad, zem: true, kanatli: false, silah: 'kilic', itT: rast(2, 5) }); v.yon = v.aci = Math.atan2(32.5 - x, 32.5 - z); v.karT = rast(0, .3); });
    this.hucre = []; for (let k = 0; k < this.oz.kat; k++) for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) if (blok(x, ZEMIN[k], z)) this.hucre.push([x, ZEMIN[k], z]); karistir(this.hucre); this.hucI = 0; evreAyar(1); this.ui.duyuru(this.turNo === 1 ? 'Durma! Bastığın blok düşer. Vur\'la rakibi it' : `${this.turNo}. tur başlıyor`, 'iyi', 3);
  },
  catlakKur() { this.catlak = new Map(); this.parcaD = []; this.hucre = []; this.hucI = 0; this.uyZ = 0; for (let k = 0; k < (this.oz.kat || 0); k++) for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) if (blok(x, ZEMIN[k], z)) this.hucre.push([x, ZEMIN[k], z]); karistir(this.hucre); },
  catlat(x, y, z, t) { const k = hu(x, y, z), c = this.catlak.get(k); if (!c && blok(x, y, z)) this.catlak.set(k, { x, y, z, t, t0: t }); },
  zeminIt(e, kim) { if (!kim || e.can <= 0 || this.durum !== 'mac' || this.geriT > 0) return; const D = Math.hypot(e.x - kim.x, e.z - kim.z) || 1; e.savrul = [(e.x - kim.x) / D * 2.6, (e.z - kim.z) / D * 2.6]; e.isabet = .14; if (e.yerde) { e.vy = 4; e.yerde = false; } cal('vur', Math.hypot(e.x - this.oyuncu.x, e.z - this.oyuncu.z)); if (e.oyuncu) { this.sars = Math.max(this.sars, .3); this.ui.vuruldu(); } },
  zeminBot(v, dt) { // en çok sağlam bloğun olduğu yöne koşar, boşluğun üstünden atlar
    const A = AYAR[this.zor.ad]; if (this.geriT > 0 || (v.dalT = (v.dalT || 0) - dt) > 0) return this.surt(v, 0, 0, dt); if (v.yerde && Math.random() < A.dal * dt) v.dalT = A.bekle * rast(.8, 1.3); // dalar, bir an durur
    const y = Math.floor(v.y - .1), saglam = (x, z, q = y) => { x = Math.floor(x); z = Math.floor(z); return blok(x, q, z) ? this.catlak.has(hu(x, q, z)) ? .15 : 1 : 0; };
    if (v.yerde && (v.karT -= dt) <= 0) { v.karT = A.tepki * rast(.7, 1.3); v.sekT = null; let en = -1e9, a = v.aci; for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283, s = Math.sin(q), c = Math.cos(q); let p = Math.cos(q - v.aci) * .9 + rast(-1, 1) * A.hata; for (let u = 1; u < 8; u++) p += saglam(v.x + s * u, v.z + c * u) * (u < 4 ? 1 : .6); if (!saglam(v.x + s, v.z + c)) p -= saglam(v.x + s * 2.4, v.z + c * 2.4) === 1 ? .8 : 5; if (p > en) { en = p; a = q; } } v.aci = a; }
    const s = Math.sin(v.aci), c = Math.cos(v.aci), h = A.hiz * this.kural.dusHiz; this.surt(v, s * h, c * h, dt); v.yon = v.aci; if (v.yerde && !saglam(v.x + s * .75, v.z + c * .75) && (v.sekT ??= Math.random()) >= A.sek) { v.sekT = null; v.vy = 8.6; v.yerde = false; }
    if (A.it && (v.itT -= dt) <= 0) { v.itT = rast(1.5, 4) / A.it * .5; const e = this.v.find(e => e !== v && e.can > 0 && Math.abs(e.y - v.y) < 1.5 && Math.hypot(e.x - v.x, e.z - v.z) < 2.1); if (e && Math.random() < A.it) { v.salla = .28; v.yon = Math.atan2(e.x - v.x, e.z - v.z); this.zeminIt(e, v); } }
  },
  zeminIsle(dt) {
    const A = AYAR[this.zor.ad], o = this.oyuncu; if (this.geriT > 0) { this.geriT -= dt; const n = Math.ceil(this.geriT); if (n < this.sonTik) { this.sonTik = n; if (n > 0) cal('tik'); else { cal('alarm'); this.ui.duyuru('Başla!', 'bomba', 1.2); } } return; }
    this.turT = Math.max(0, this.turT - dt); this.kalan = Math.max(.01, this.butce - this.turUz + this.turT); this.zeminCok(dt, 1 - this.turT / this.turUz);
    const alt = ZEMIN[this.oz.kat - 1] - 5; for (const v of this.v) if (v.zem && !v.sil && v.y < alt) { v.sil = true; this.sira.push(v.ad); cal('dustu', Math.hypot(v.x - o.x, v.z - o.z)); this.ui.duyuru(`${v.ad} düştü, ${this.v.filter(q => !q.sil).length} kişi kaldı`, 'iyi', 1.6); }
    const kalan = this.v.filter(v => v.zem && !v.sil); if (o.y < alt) return this.zeminBitti(karistir(kalan.map(v => v.ad))); if (!kalan.length) this.zeminBitti(null);
  },
  zeminCok(dt, g) { // basılan ve kendiliğinden düşen bloklar
    const A = AYAR[this.zor.ad]; if (g > .45 && this.uyZ !== this.turNo) { this.uyZ = this.turNo; evreAyar(3); this.ui.duyuru('Bloklar kendiliğinden de düşüyor!', 'uyari', 2.5); }
    if (g > .45) { const son = Math.min(this.hucre.length, Math.ceil(this.hucre.length * ((g - .45) / .5) ** 1.4)); for (; this.hucI < son; this.hucI++) this.catlat(...this.hucre[this.hucI], .8); }
    for (const v of this.v) if (v.tuyT > 0) for (const a of [-.35, .35]) for (const b of [-.35, .35]) this.catlak.delete(hu(Math.floor(v.x + a), Math.floor(v.y - .1), Math.floor(v.z + b))); // tüy, ayağının altındaki çatlağı onarır
    for (const v of this.v) if (v.yerde && v.can > 0 && !(v.tuyT > 0)) { const y = Math.floor(v.y - .1); let x = Math.floor(v.x), z = Math.floor(v.z); if (!blok(x, y, z)) for (const [a, b] of [[.3, .3], [.3, -.3], [-.3, .3], [-.3, -.3]]) if (blok(Math.floor(v.x + a), y, Math.floor(v.z + b))) { x = Math.floor(v.x + a); z = Math.floor(v.z + b); break; } this.catlat(x, y, z, A.bekle * (v.oyuncu ? A.ben : 1) * (this.mod === 'turnuva' ? 1.7 : 1)); }
    this.catlakAdim(dt);
  },
  catlakAdim(dt) {
    for (const [k, c] of this.catlak) if ((c.t -= dt) <= 0) { this.catlak.delete(k); this.dunya.yaz(c.x, c.y, c.z, 0); if (this.parcaD.length < 160) this.parcaD.push({ x: c.x + .5, y: c.y + .5, z: c.z + .5, v: 0, t: 1.1 }); }
  },
  zeminBitti(ust) { // ust: oyuncudan sonra kalanlar; null ise oyuncu son kalan
    const sira = [...(ust || []), 'Sen', ...[...this.sira].reverse()], yer = sira.indexOf('Sen') + 1; sira.forEach((ad, i) => { this.skor.find(s => s.ad === ad).p += PUAN[i] || 0; }); if (yer === 1) this.turKaz++; this.skor.sort((a, b) => b.p - a.p || !!b.ben - !!a.ben); cal(yer === 1 ? 'seviye' : 'oldum'); this.butce -= this.turUz - this.turT; const son = this.butce < 20; this.turTop = this.turNo; this.turYer = yer; this.genelYer = this.skor.findIndex(s => s.ben) + 1;
    this.konus(yer === 1 ? 'Son kalan sensin!' : `${yer}. oldun`, `Puanlar: ${this.skor.slice(0, 4).map((s, i) => `${i + 1}. ${s.ad} ${s.p}`).join(', ')}${this.genelYer > 4 ? `, sen ${this.genelYer}. sıradasın (${this.skor[this.genelYer - 1].p})` : ''}`, [son ? 'Sonucu gör' : 'Sonraki tur'], () => son ? this.modBitir(this.genelYer === 1, 'zemin') : this.zeminTur());
  },
  zeminHud(r) { const n = this.v.filter(v => !v.sil).length; r.sure = this.geriT > 0 ? this.geriT : this.turT; r.evre = this.geriT > 0 ? 'Hazır ol' : `Tur ${this.turNo}, toplam ${saat(this.kalan)}`; r.yazi = `<b>Kalan</b> ${n} kişi<br><b>Puanın</b> ${this.skor.find(s => s.ben).p}`; },
  zeminGorsel(dt) { // çatlayan ve düşen bloklar
    const ac = ['zemin', 'itis'].includes(this.alt()) && this.catlak && this.durum !== 'menu'; if (!ac) { if (this.catM) this.catM.count = 0; return; }
    if (!this.catM) { this.catM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 420); this.catM.frustumCulled = false; this.catM.setColorAt(0, new THREE.Color()); this.sahne.add(this.catM); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(); let i = 0; const koy = (x, y, z, s, c) => { if (i >= 420) return; this.catM.setMatrixAt(i, M.compose(P.set(x, y, z), Q, S.setScalar(s))); this.catM.setColorAt(i++, C.setHex(c)); };
    for (const c of this.catlak.values()) { const k = 1 - sik(c.t / c.t0, 0, 1); koy(c.x + .5 + rast(-.04, .04) * k, c.y + .5, c.z + .5 + rast(-.04, .04) * k, 1.03, k < .5 ? 0xffc24a : 0xff5a3c); }
    for (const c of this.parcaD) { if (this.durum === 'mac') { c.t -= dt; c.v += 22 * dt; c.y -= c.v * dt; } koy(c.x, c.y, c.z, Math.min(1, c.t * 1.6), 0xff5a3c); } this.parcaD = this.parcaD.filter(c => c.t > 0); this.catM.count = i; if (i) { this.catM.instanceMatrix.needsUpdate = true; this.catM.instanceColor.needsUpdate = true; }
  },
  zeminOldu() {},
};
