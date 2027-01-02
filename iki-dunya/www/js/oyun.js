// Maç kuralları, savaş, bomba, botlar ve sahnenin güncellenmesi.
import * as THREE from '../lib/three.module.min.js';
import { sureKur, ZORLUK, DOST, OYUNCU, BOMBA, UCUS, SILAH, KOYLU_CAN, LIDER_CAN, KOYLU_DOGUS, FUZE, TAKLA, INSA, KULE, KALKAN_EK } from './ayarlar.js';
import { DunyaGoruntu, HALKA, BLOK, Gokyuzu, MERKEZ, ATOLYE, ORTA, ADA0, ADA1, PIST, uzayK, GY, NX, NZ, blok, durakY, yuru, carpar, gorur, yolBul, bosYer, sarayMod } from './dunya.js';
import { Model, bombaGeo, bombaMat, silahGeo, kutular } from './karakter.js';
import { DARBE } from './patron.js';
import { sarayEkle } from './saray.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';
import { KURAL } from './ozel.js';

const uz2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v));
const yumus = k => k * k * (3 - 2 * k), acilas = (a, b, k) => { let d = (b - a) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; return a + d * k; };
let sarayda = false; const bolge = x => sarayda ? 0 : x < ADA0 + 1 ? 0 : x > ADA1 - 1 ? 1 : 2; // 2: uzay
const KULE_YERI = [[[49, 28], [49, 36], [34, 25]], [[174, 28], [174, 36]]];
const TAKIM = [0xffa63d, 0xff6fce, 0xff5f7a];

export class Oyun {
  constructor(sahne, kamera, arayuz) {
    this.sahne = sahne; this.kamera = kamera; Model.kam = kamera.position; this.ui = arayuz; this.durum = 'menu'; this.zaman = 0; this.kural = { ...KURAL };
    this.gok = new Gokyuzu(sahne); this.dunya = new DunyaGoruntu(sahne);
    sahne.add(new THREE.HemisphereLight(0xffffff, 0xb0a0d0, 3.6)); const gunes = new THREE.DirectionalLight(0xfff0e0, 1.0); gunes.position.set(.4, 1, .6); sahne.add(gunes);
    this.v = []; this.mermi = []; this.alinan = []; this.dusen = []; this.kay = 300; this.sars = 0; this.yaw = Math.PI / 2; this.pitch = .16; this.tekrarYol = 0;
    const kutu = new THREE.BoxGeometry(1, 1, 1);
    this.pi = new THREE.InstancedMesh(kutu, new THREE.MeshBasicMaterial(), 260); this.pi.frustumCulled = false; this.pi.count = 0; this.pi.setColorAt(0, new THREE.Color()); this.mod = 'klasik'; this.kristal = []; sahne.add(this.pi); this.par = [];
    this.di = new THREE.InstancedMesh(kutular([[0, 0, 0, 1.3, 1.3, 1.3, 0x8a6fb8]]), new THREE.MeshBasicMaterial({ vertexColors: true }), 16); this.di.frustumCulled = false; this.di.count = 0; sahne.add(this.di);
    this.hi = new THREE.InstancedMesh(new THREE.RingGeometry(.9, 1.25, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, opacity: .8, depthWrite: false }), 16); this.hi.frustumCulled = false; this.hi.count = 0; sahne.add(this.hi);
    this.mm = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(kutu, new THREE.MeshBasicMaterial({ fog: false })); m.visible = false; sahne.add(m); return m; });
    this.fm = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(Oyun.fg ??= kutular([[0, 0, 0, .3, .3, .9, 0xf4ead8], [0, 0, .55, .2, .2, .25, 0xff5a3c], [0, 0, -.4, .7, .08, .3, 0xff5a3c], [0, 0, -.4, .08, .7, .3, 0xff5a3c], [0, 0, -.62, .2, .2, .2, 0xffe27a]]), Oyun.fmat ??= new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.visible = false; sahne.add(m); return m; }); this.fuze = []; this.kule = [];
    this.kubbe = new THREE.Mesh(new THREE.IcosahedronGeometry(6.4, 2), new THREE.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: .16, wireframe: true, depthWrite: false })); this.kubbe.position.set(MERKEZ[0].x, GY + 1, MERKEZ[0].z); this.kubbe.visible = false; sahne.add(this.kubbe);
    this.darbeH = new THREE.Mesh(new THREE.CircleGeometry(DARBE, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a5e, transparent: true, opacity: .4, depthWrite: false })); this.darbeH.visible = false; sahne.add(this.darbeH);
    // dünya çekirdekleri
    this.cek = [0, 1].map(t => {
      const g = new THREE.Group(), k = new THREE.Mesh(new THREE.OctahedronGeometry(.95, 0), new THREE.MeshLambertMaterial({ color: TAKIM[t], emissive: TAKIM[t], emissiveIntensity: .45, flatShading: true })); k.position.y = 5.2;
      const i = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color: TAKIM[t], transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, fog: false })); i.position.y = 36;
      const h = new THREE.Mesh(new THREE.RingGeometry(BOMBA.kurmaAlani - .25, BOMBA.kurmaAlani, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: TAKIM[t], transparent: true, opacity: .75, depthWrite: false })); h.position.y = .06;
      g.add(k, i, h); g.kristal = k; sahne.add(g); return g;
    });
    this.halka = HALKA.map(([x, y, z]) => { const m = new THREE.Mesh(Oyun.hg ??= new THREE.TorusGeometry(2.6, .28, 4, 8).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8ff6ff, fog: false })); sahne.add(m); return { x, y, z, m, t: 0 }; });
    this.bomba = [0, 1].map(t => { const m = new THREE.Mesh(bombaGeo(), bombaMat()); sahne.add(m); return { t, m }; });
    this.menuKur();
  }
  gx(x) { return sarayda ? x : x + this.kay * uzayK(x); } // rakip dünya uzaktayken aradaki uzay esner
  yer(o, x, y, z) { o.position.set(this.gx(x), y, z); }

  // ---------- kurulum ----------
  temizle() { this.saranSifir(); for (const v of this.v) v.model.sil(); this.v = []; for (const a of this.alinan) a.m.removeFromParent(); this.alinan = []; this.mermi = []; this.dusen = []; this.par = []; this.fuze = []; this.kule = []; this.kristal = []; this.dunya.mat.color.setHex(0xffffff); if (this.cerceve) this.cerceve.visible = false; this.patron = this.kahraman = null; this.taht = false; if (this.halkaGor) this.halkaAc(null); if (this.kapsul) this.kapsul.visible = false; this.yaris = null; for (const h of this.halka || []) if (h.t > 100) h.t = 0; this.yapi = { kule: 0, duvar: 0, kalkan: 0, guc: 0 }; for (const m of this.mm) m.visible = false; }
  get sarayda() { return sarayda; } set sarayda(a) { sarayda = a; }
  menuKur() { this.temizle(); this.mod = 'klasik'; sarayMod(0); sarayda = false; this.dunya.kur(); this.durum = 'menu'; this.evre = 0; this.S = sureKur(10); this.kalan = 380; this.toplam = 600; this.zor = ZORLUK.normal; this.takimKur(); this.bombalariSifirla(); evreAyar(0); }
  ekle(tur, takim, x, z, o = {}) {
    const lider = tur === 'lider', oy = tur === 'oyuncu', can = oy ? OYUNCU.can : lider ? LIDER_CAN : KOYLU_CAN;
    const v = { tur, takim, x, z, y: Math.max(GY + 1, durakY(x, z)), vx: 0, vy: 0, vz: 0, yon: takim ? -Math.PI / 2 : Math.PI / 2, can, canMax: can, oyuncu: oy, bekle: 0, salla: 0, isabet: 0, koruma: 0, takla: 0, fuzeT: rast(2, 5), kanatli: true, dusun: Math.random() * .4, silah: 'kilic', rol: 'savun', yol: [], yolI: 0, yolT: 0, sikis: 0, yan: 1, ...o };
    v.model = new Model(tur, (v.oyuncu && tur === 'oyuncu' && this.kiyafet) || o.no || 0); v.model.silah(v.usta ? 'cekic' : v.silah); this.sahne.add(v.model.kok); this.v.push(v); const by = v.oyuncu ? this.kural.boy : v.takim ? this.kural.dusBoy : 1; if (by !== 1 && this.mod !== 'kur') { v.model.kok.scale.setScalar(by); if (v.oyuncu && by > 1) v.boy = (by - 1) * 1.3; } return v;
  }
  takimKur() {
    this.oyuncu = this.ekle('oyuncu', 0, 30.5, 36.5); this.oyuncu.silahlar = ['kilic'];
    const s = ['balta', 'arbalet', 'kilic', 'arbalet'];
    for (let i = 0; i < 4; i++) this.ekle('biz', 0, 34 + (i % 2) * 3, 26 + i * 4, { no: i, silah: s[i], rol: i < 2 ? 'eskort' : 'savun' });
    this.ekle('biz', 0, ATOLYE[0].x + 1.6, ATOLYE[0].z, { no: 4, usta: true });
    this.lider = this.ekle('lider', 1, 193.5, 28.5, { silah: 'arbalet', rol: 'hucum' });
    for (let i = 0; i < 5; i++) this.ekle('rakip', 1, 187 + (i % 3) * 3, 26 + i * 3, { no: i, silah: s[(i + 1) % 4], rol: i < this.zor.eskort ? 'eskort' : 'savun' });
    this.ekle('biz', 0, 40, 30, { no: 3, silah: 'arbalet', rol: 'pilot' }); for (let i = 0; i < this.zor.pilot; i++) this.ekle('rakip', 1, 184, 30 + i * 4, { no: i + 3, silah: 'arbalet', rol: 'pilot' });
    this.ekle('rakip', 1, ATOLYE[1].x + 1.6, ATOLYE[1].z, { no: 2, usta: true });
  }
  bombalariSifirla() { for (const b of this.bomba) Object.assign(b, { hal: 'yapim', x: ATOLYE[b.t].x, y: GY + 1, z: ATOLYE[b.t].z, tasiyan: null, fitil: 0, coz: 0, uzay: false, tutus: 0, bekle: 0, onarim: 0, yerT: 0 }); }
  basla(zorluk, dakika) {
    this.temizle(); this.mod = 'klasik'; sarayMod(0); sarayda = false; this.dunya.kur(); this.test = dakika <= 1; this.S = sureKur(dakika); this.zorAd = zorluk; this.zor = ZORLUK[zorluk]; this.toplam = this.kalan = this.S.toplam;
    this.takimKur(); this.bombalariSifirla(); this.kaynak = 0; this.seviye = 0; this.evre = 0; this.akinI = 0; this.sonT = 0; this.sonTur = null; this.yaw = Math.PI / 2; this.pitch = .16; this.sarsT = 6; this.sonTik = 99; this.kamUz = 5.4; this.akinSay = 0; this.alT = 0; this.kilit = null; this.kilitT = 0; this.sarjor = FUZE.sarjor; this.dolum = 0; this.taklaT = 0; this.ilkInsa = false; for (let i = 0; i < this.zor.kule; i++) this.kuleKur(1, i); this.istat = { indirilen: 0, dusus: 0 };
    this.koyAlinan('balta', 24.5, 19.5); this.koyAlinan('arbalet', 39.5, 43.5); this.koyAlinan('kristal', 16.5, 32.5);
    for (let i = 0; i < 12; i++) { const p = bosYer(0); this.koyAlinan(i % 2 ? 'odun' : 'cevher', p.x, p.z); }
    for (let i = 0; i < 6; i++) { const p = bosYer(i % 2); this.koyAlinan('can', p.x, p.z); }
    this.durum = 'mac'; evreAyar(0); this.ui.duyuru('Silah ve kaynak topla. Uçmak için Zıpla, havada tekrar Zıpla', 'iyi', 4);
  }
  koyAlinan(tur, x, z) {
    AG ??= { sandik: kutular([[0, 0, 0, .95, .6, .7, 0x9a6238], [0, .36, 0, .99, .2, .74, 0x85522d], [0, .1, 0, .16, .82, .78, 0xffc23f], [-.38, .1, 0, .1, .8, .76, 0xd89a34], [.38, .1, 0, .1, .8, .76, 0xd89a34], [0, .2, .38, .2, .22, .08, 0xfff1a8]]), odun: kutular([[0, 0, 0, .62, .26, .26, 0x9a6238], [.32, 0, 0, .02, .2, .2, 0xe2b57c], [0, .24, .05, .55, .22, .22, 0x85522d]]), cevher: kutular([[0, 0, 0, .3, .5, .3, 0x74e8f0], [.2, -.1, .1, .2, .3, .2, 0x4cc4dc], [-.18, -.12, -.06, .2, .26, .2, 0xa6f6ff]]), mektup: kutular([[0, 0, 0, .56, .4, .04, 0xf6ead0], [0, .08, .03, .4, .04, .02, 0x8a7a6a], [0, -.02, .03, .4, .04, .02, 0x8a7a6a], [.14, -.13, .03, .12, .1, .03, 0xe0a13a]]), onar: kutular([[0, 0, 0, .14, 1.3, .14, 0x6e452d], [.2, -.2, 0, .5, .12, .12, 0xb07a4a, .5], [-.15, .2, .05, .5, .12, .12, 0x9a6238, -.6], [0, -.52, 0, .7, .2, .7, 0x77708c]]), yildiz: kutular([[0, .1, 0, .34, .34, .2, 0xffd23f], [0, .4, 0, .16, .34, .16, 0xffe68a], [.36, .16, 0, .38, .15, .16, 0xffe68a], [-.36, .16, 0, .38, .15, .16, 0xffe68a], [.19, -.2, 0, .15, .36, .16, 0xffd23f, .5], [-.19, -.2, 0, .15, .36, .16, 0xffd23f, -.5]]), bitis: kutular([[-.8, .55, 0, .3, 2.2, .3, 0x8ff0c8], [.8, .55, 0, .3, 2.2, .3, 0x8ff0c8], [0, 1.75, 0, 1.9, .3, .3, 0xffd23f], [0, .55, 0, 1.3, 2.1, .06, 0x3fd0a8]]), kayit: kutular([[0, .5, 0, .1, 2.1, .1, 0xf4ead8], [.4, 1.25, 0, .7, .5, .06, 0xff7a59], [0, -.5, 0, .5, .12, .5, 0x77708c]]), halka: kutular([[0, 2.2, 0, 1.6, .24, .24, 0x8ff6ff], [0, -.2, 0, 1.6, .24, .24, 0x8ff6ff], [1.1, 1, 0, .24, 1.7, .24, 0x8ff6ff], [-1.1, 1, 0, .24, 1.7, .24, 0x8ff6ff]]), tac: kutular([[0, 0, 0, .6, .16, .2, 0xe0a13a], [-.2, .18, 0, .12, .24, .16, 0xe0a13a], [.2, .2, 0, .12, .3, .16, 0xffc24a], [0, .02, .11, .12, .1, .04, 0xff6fce]]), can: kutular([[0, 0, 0, .5, .26, .5, 0xc0503c], [0, .14, 0, .42, .04, .42, 0xffc46a], [.1, .3, 0, .06, .16, .06, 0xffffff], [-.1, .32, .05, .06, .14, .06, 0xffffff]]) };
    const m = new THREE.Mesh(AG[tur] || silahGeo(tur), AM ??= new THREE.MeshBasicMaterial({ vertexColors: true })); if (SILAH[tur]) m.scale.setScalar(1.25); this.sahne.add(m);
    this.alinan.push({ tur, x, y: Math.max(GY + 1, durakY(x, z)), z, m, yok: 0 });
  }

  // ---------- ana adım ----------
  adim(dt) {
    this.zaman += dt;
    if (this.durum === 'mac') { this.kuralAdim(); this.macAdim(dt); if (this.durum === 'mac') this.saranAdim(dt); }
    else if (this.durum === 'kur') this.kurAdim(dt);
    else if (this.durum === 'menu') for (const v of this.v) { v.isabet = 0; if (v.usta) this.usta(v, dt); }
    this.gorsel(dt);
  }
  macAdim(dt) {
    if (this.mod !== 'klasik') return this.modAdim(dt);
    if (sarayda) return this.sarayAdim(dt);
    this.kalan -= dt; const k = this.kalan, S = this.S;
    if (this.evre === 0 && k <= S.yaklasma) { this.evre = 1; evreAyar(1); this.ui.duyuru('Dünyalar yaklaştı! Artık öbür evrene uçabilirsin', 'uyari', 4); this.sars = 1; cal('sarsinti'); }
    if (this.evre === 1 && k <= S.bomba) { this.evre = 2; evreAyar(2); for (const b of this.bomba) { b.hal = 'hazir'; } this.ui.duyuru('BOMBA HAZIR! Atölyeden al, rakip dünyaya uç', 'bomba', 5); cal('alarm'); this.bombaBasi = k; }
    if (this.evre === 2 && k <= Math.min(40, S.bomba * .35)) { this.evre = 3; evreAyar(3); this.ui.duyuru('Çarpışmaya az kaldı!', 'uyari', 3); }
    if (k <= 10 && Math.ceil(k) < this.sonTik) { this.sonTik = Math.ceil(k); cal('tik'); }
    if (k <= 0) { this.kalan = 0; return this.bitir('carpisma'); }
    // dünyaların yaklaşması
    const p = sik((S.yaklasma - k) / (S.yaklasma - S.bomba), 0, 1), h = sik((S.toplam - k) / (S.toplam - S.yaklasma), 0, 1);
    this.kay = p > 0 ? 100 * (1 - yumus(p)) : 340 - 240 * h;
    // akınlar
    if (this.akinI < S.akin.length && k <= S.akin[this.akinI]) { this.akinI++; this.akin(this.zor.akin + (this.akinI > 3 ? 1 : 0)); }
    // sarsıntı, düşen bloklar, kopan kenarlar
    if (this.evre > 0 && (this.sarsT -= dt) <= 0) { this.sarsT = [0, 9, 12, 5][this.evre] * rast(.7, 1.3) * (this.test ? .5 : 1); this.sars = Math.max(this.sars, this.evre === 3 ? .8 : .55); cal('sarsinti'); this.kenarKopar(); for (let i = 0; i < 2 + this.evre; i++) this.blokDusur(); }
    this.dusenAdim(dt); this.oyuncuAdim(dt); this.fuzeAdim(dt); this.kuleAdim(dt); this.yolHak = 3;
    for (const v of this.v) { v.bekle -= dt; v.salla -= dt; v.isabet -= dt; v.koruma -= dt; v.takla -= dt; v.fuzeT -= dt; if (v.can <= 0) this.oluAdim(v, dt); else { if (!v.oyuncu) v.usta && this.evre < 2 ? this.usta(v, dt) : this.bot(v, dt); this.fizik(v, dt); } }
    this.v = this.v.filter(v => { if (v.sil) v.model.sil(); return !v.sil; });
    this.mermiAdim(dt); this.bombaAdim(dt); this.alinanAdim(dt);
  }
  bitir(tur) { if (this.durum !== 'mac') return; this.durum = 'son'; this.sonTur = tur; this.sars = 1.5; cal('patla'); this.ui.son(tur); }
  fizik(v, dt) {
    if (v.savrul) { v.vx += v.savrul[0]; v.vz += v.savrul[1]; v.savrul[0] *= .82; v.savrul[1] *= .82; if (Math.abs(v.savrul[0]) + Math.abs(v.savrul[1]) < .4) v.savrul = null; }
    if (v.ucus) { v.vy += 24 * dt; if (v.y < -10) v.vy = Math.max(v.vy, 3); if (v.y > 58) v.vy = Math.min(v.vy, 0); v.x = sik(v.x, 3, this.ozMu() ? 72 : NX - 3); v.z = sik(v.z, -26, NZ + 26);
      if (this.evre < 1 && !v.akinci && !sarayda && !(this.mod !== 'klasik' && v.takim)) { const s = v.takim ? -1 : 1, sinir = v.takim ? ADA1 - 12 : ADA0 + 12; if ((v.x - sinir) * s > 0) { v.x = sinir; v.vx = -s * 6; if (v.oyuncu && !(this.zaman - this.uzakT < 4)) { this.uzakT = this.zaman; this.ui.duyuru('Öbür evren daha çok uzak. Dünyalar yaklaşınca geçebilirsin', 'uyari', 3); } } } }
    else if (this.kural.cekim !== 1 && !v.inis) v.vy += 24 * dt * (1 - this.kural.cekim);
    v.engel = yuru(v, dt);
    const ky = !v.yerde && this.dunya.kayaCarp(v.x, v.y + .9, v.z, .6); if (ky) { const a = v.x - ky.x, b = v.y + .9 - ky.y, c = v.z - ky.z, L = Math.hypot(a, b, c) || 1, R = ky.r + .62; v.x = ky.x + a / L * R; v.y = ky.y + b / L * R - .9; v.z = ky.z + c / L * R; const h = (v.vx * a + v.vy * b + v.vz * c) / L; if (h < 0) { v.vx -= a / L * h * 1.4; v.vy -= b / L * h * 1.4; v.vz -= c / L * h * 1.4; } if (v.hizU && h < -5) { v.hizU = Math.max(UCUS.enAz, v.hizU * .5); if (v.oyuncu) { this.sars = Math.max(this.sars, .35); cal('carpma'); this.parla(v.x, v.y + 1, v.z, 0xb9a8ea, 6, 4); } } } if (v.ucus && v.yerde) this.kanatKapat(v); if (v.y < -24 && v.can > 0) { v.can = 0; this.oldu(v, null, true); }
    if (v.inis) { if (v.yerde) { v.inis = false; this.parla(v.x, v.y, v.z, 0xff6fce, 14, 5); cal('carpma', uz2(v, this.oyuncu)); } else v.vy = Math.max(v.vy, -9); }
  }

  // ---------- oyuncu ----------
  oyuncuAdim(dt) {
    const o = this.oyuncu; const hs = .0052; this.yaw -= giris.donX * hs; this.pitch = sik(this.pitch + giris.donY * hs * .75, -.55, 1.1); giris.donX = giris.donY = 0;
    if (o.can <= 0) { giris.bombaBas = giris.fuzeBas = giris.taklaBas = false; giris.ziplaBas = 0; this.kilit = null; return; }
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)], s = [-f[1], f[0]], L = Math.min(1, Math.hypot(giris.x, giris.y)), hiz = OYUNCU.hiz * this.kural.hiz * (o.hizK || 1) * (this.buf.hiz > 0 ? 1.3 : 1) * (o.tasiyor ? BOMBA.tasimaHizi : 1);
    const ix = (f[0] * giris.y + s[0] * giris.x) * hiz, iz = (f[1] * giris.y + s[1] * giris.x) * hiz, a = 1 - Math.exp(-dt * (o.yerde ? 14 : 5)); if (!o.ucus) { o.vx += (ix - o.vx) * a; o.vz += (iz - o.vz) * a; }
    const basti = giris.ziplaBas > 0 && giris.ziplaBas--; // her dokunuş sayılır, kare kaçsa bile kaybolmaz
    if (o.yerde) this.ciftV = this.kanatVar() ? 0 : this.mod === 'bkule' && this.kg.cift ? 1 : 0; if (basti && !o.yerde && !o.ucus) { if (this.kanatVar()) this.kanatAc(o, f); else if (this.ciftV > 0) { this.ciftV--; o.vy = 8.6 * this.kural.zipla; cal('zipla'); this.parla(o.x, o.y + .1, o.z, 0x9ff0ff, 10, 3); } }
    if (o.ucus) this.oyuncuUcus(o, f, dt); this.havaSilahi(o, dt);
    if (basti && o.yerde && !o.ucus) { o.vy = 8.6 * this.kural.zipla; o.yerde = false; cal('zipla'); }
    const W = SILAH[o.silah]; this.nisan = this.nisanBul(W);
    if (giris.vur || o.salla > -.35) o.yon = acilas(o.yon, this.nisan ? Math.atan2(this.nisan.x - o.x, this.nisan.z - o.z) : this.yaw, 1 - Math.exp(-dt * 20)); else if (o.ucus) o.yon = acilas(o.yon, this.yaw, 1 - Math.exp(-dt * 12)); else if (L > .1) o.yon = acilas(o.yon, Math.atan2(ix, iz), 1 - Math.exp(-dt * 12));
    const bas = giris.vur || giris.vurBas; giris.vurBas = false; // çok kısa dokunuş da sayılır
    if (bas && o.bekle <= 0) { o.bekle = W.bekleme; o.salla = .28; const g = 1 + this.seviye * .12;
      if (W.mermi) { const n = this.nisan, y = o.y + 1.35; let d; if (n) { const t = Math.hypot(n.x - o.x, n.z - o.z) / W.mermi; d = [n.x + n.vx * t * .8 - o.x, n.y + 1 - y, n.z + n.vz * t * .8 - o.z]; } else { const c = Math.cos(this.pitch - .1); d = [f[0] * c, -Math.sin(this.pitch - .1), f[1] * c]; } this.ates(o, d, W, W.hasar * g); cal(o.silah); }
      else { cal('salla'); const y = [Math.sin(o.yon), Math.cos(o.yon)]; for (const e of this.v) if (e.takim && e.can > 0 && (Math.abs(e.y - o.y) < 2 || (e.boyK > 1 && o.y > e.y && o.y < e.y + 2 * e.boyK))) { const dx = e.x - o.x, dz = e.z - o.z, D = Math.hypot(dx, dz); if (D < W.menzil + (e.patron ? 1 : e.boyK > 1 ? (e.boyK - 1) * .5 : 0) && (D < 1 || (dx * y[0] + dz * y[1]) / D > .35 || e === this.nisan)) this.hasar(e, W.hasar * g, o); } for (const k of this.kule) if (k.takim && uz2(k, o) < 3.6 && ((k.x - o.x) * y[0] + (k.z - o.z) * y[1]) > 0) this.kuleHasar(k, W.hasar * g * .8); } }
    o.sonHasar = (o.sonHasar || 0) + dt; if (o.sonHasar > 6) o.can = Math.min(o.canMax, o.can + dt * 7 * this.kural.iyi);
    // bomba düğmesi
    const is = this.bombaIsi = this.isBul(); if (giris.bombaBas) { giris.bombaBas = false;
      if (is === 'al') { const b = this.bomba[0]; if (b.tasiyan) this.birak(b, true); b.bekle = 0; this.al(b, o); this.alT = this.zaman; } else if (is === 'kur') this.kur(this.bomba[0]); else if (is === 'birak' && this.zaman - this.alT > .7) this.birak(this.bomba[0], true); }
    this.oyuncuCoz = is === 'coz' && giris.bomba;
  }
  kanatVar() { return !this.ozMu() || !!this.oz.kanat; }
  kanatAc(v, f) { v.ucus = true; v.yerde = false; v.hizU = Math.max(12, Math.hypot(v.vx, v.vz) * 1.5); v.vy = UCUS.kalkis; v.kalk = .55; cal('kanat', uz2(v, this.oyuncu)); this.parla(v.x, v.y + 1, v.z, TAKIM[v.takim], 8, 4); }
  kanatKapat(v) { v.ucus = false; v.yatis = 0; }
  // Süzülme: bakılan yöne uçulur; dalınca hızlanır, tırmanınca yavaşlar. Zıpla basılıysa itiş, joystick geri çekilirse fren.
  oyuncuUcus(o, f, dt) {
    this.yaw -= giris.x * 1.7 * dt; o.yatis = (o.yatis || 0) + (giris.x * .55 - (o.yatis || 0)) * (1 - Math.exp(-dt * 6)); o.kalk = (o.kalk || 0) - dt;
    const e = sik(this.pitch - .16, -.8, .95), fren = giris.y < -.45, itis = giris.zipla && o.kalk < .1, top = o.tasiyor ? BOMBA.tasimaHizi : 1; if (itis && (this.itT = (this.itT || 0) - dt) < 0) { this.itT = .28; cal('itis'); }
    o.hizU = sik(o.hizU + (Math.sin(e) * 17 + (itis ? UCUS.itis : 0) - (o.hizU - (fren ? UCUS.enAz : UCUS.temel)) * (fren ? 2 : .7)) * dt, UCUS.enAz, UCUS.enCok); if (o.engel) o.hizU = Math.max(UCUS.enAz, o.hizU * .9);
    const h = o.hizU * top * this.kural.ucus, c = Math.cos(e), a = 1 - Math.exp(-dt * 5); o.vx += (f[0] * c * h - o.vx) * a; o.vz += (f[1] * c * h - o.vz) * a; if (o.kalk <= 0) o.vy += (-Math.sin(e) * h - (fren ? 3.5 : .4) + (itis ? 2 : 0) - o.vy) * a;
    if (Math.random() < dt * 40) for (const s of [-1, 1]) this.par.length < 240 && this.par.push({ x: o.x - f[1] * s * 1.3, y: o.y + .8, z: o.z + f[0] * s * 1.3, vx: 0, vy: 1, vz: 0, t: .5, renk: itis ? 0xfff0b0 : 0xffa63d, b: .13 });
    for (const q of this.halka) if (q.t <= 0 && Math.hypot(q.x - o.x, q.y - o.y - .8, q.z - o.z) < (this.halkaGor ? 4.6 : 3)) { q.t = 3; o.hizU = Math.min(UCUS.enCok, o.hizU + UCUS.halka); cal('halka'); this.parla(q.x, q.y, q.z, 0x8ff6ff, 12, 6); }
  }
  // ---------- hava savaşı ----------
  havaSilahi(o, dt) {
    if (this.kural.fuze) this.sarjor = FUZE.sarjor; if (this.sarjor < FUZE.sarjor && (this.dolum += dt) >= FUZE.dolum) { this.dolum = 0; this.sarjor++; } this.taklaT -= dt;
    let en = null; if (o.ucus) { const cp = Math.cos(this.pitch - .1), b = [Math.sin(this.yaw) * cp, -Math.sin(this.pitch - .1), Math.cos(this.yaw) * cp]; let ep = 1e9;
      for (const e of [...this.v, ...this.kule]) { if (!e.takim || e.can <= 0 || (e.x > ORTA && this.kay > 60 && !e.ucus)) continue; const dx = e.x - o.x, dy = e.y - o.y, dz = e.z - o.z, D = Math.hypot(dx, dy, dz); if (D > FUZE.menzil || D < 3) continue; const a = Math.acos(sik((dx * b[0] + dy * b[1] + dz * b[2]) / D, -1, 1)); if (a > (e === this.kilit ? .62 : .42)) continue;
        const p = a * 30 + D * .25 - (e === this.kilit ? 6 : 0) - (e.ucus ? 8 : 0) - (e.tasiyor ? 10 : 0); if (p < ep && !this.dunya.kayaArkasi(o, e) && (e.kule || gorur(o.x, o.y + 1.2, o.z, e.x, e.y + 1.2, e.z))) { ep = p; en = e; } } }
    if (en !== this.kilit) { this.kilit = en; this.kilitT = 0; } else if (en) { const n = this.kilitT; this.kilitT += dt; if (n < FUZE.kilit && this.kilitT >= FUZE.kilit && this.sarjor) cal('kilit'); }
    if (giris.fuzeBas) { giris.fuzeBas = false; if (o.ucus && this.sarjor > 0) { if (en && this.kilitT >= FUZE.kilit) { this.sarjor--; this.fuzeAt(o, en); } else this.ui.duyuru('Önce kilitlen: rakibi ekranın ortasında tut', 'iyi', 1.6); } }
    if (giris.taklaBas) { giris.taklaBas = false; if (o.ucus && this.taklaT <= 0) { this.taklaT = TAKLA.bekleme; this.taklaAt(o, giris.x < 0 ? -1 : 1); const y = [-Math.cos(this.yaw), Math.sin(this.yaw)], s = giris.x < 0 ? -1 : 1; o.vx += y[0] * s * 15; o.vz += y[1] * s * 15; } }
  }
  taklaAt(v, y) { v.takla = TAKLA.sure; v.taklaYon = y; cal('takla', uz2(v, this.oyuncu)); }
  fuzeAt(v, h) { if (this.fuze.length >= 10) return; const g = v.takim ? 1 : 1 + this.seviye * .08, L = Math.hypot(h.x - v.x, h.y - v.y, h.z - v.z) || 1; this.fuze.push({ x: v.x, y: v.y + .8, z: v.z, dx: (h.x - v.x) / L, dy: (h.y - v.y) / L, dz: (h.z - v.z) / L, h, v, takim: v.takim, t: FUZE.omur, hasar: v.oyuncu ? FUZE.hasar * g : FUZE.botHasar }); cal('fuze', uz2(v, this.oyuncu)); if (h.oyuncu) this.ui.duyuru('Füze geliyor! Takla at ya da kayanın arkasına geç', 'uyari', 2); }
  fuzeAdim(dt) {
    let yakin = 99; for (const f of this.fuze) {
      f.t -= dt; let h = f.h; if (h && (h.can <= 0 || h.sil)) h = f.h = null;
      if (h) { const a = h.x - f.x, b = h.y + 1 - f.y, c = h.z - f.z, D = Math.hypot(a, b, c) || 1; if (h.oyuncu) yakin = Math.min(yakin, D);
        if (!h.oyuncu && !h.kule && h.ucus && D < 9 && !f.karar) { f.karar = true; if (Math.random() < this.ayar(h).kacis) this.taklaAt(h, Math.random() < .5 ? -1 : 1); }
        if (h.takla > 0 && D < 15) f.h = null; // takla kilidi bozar
        else { const k = Math.min(1, dt * FUZE.donus * (D < 6 ? 2 : 1)); f.dx += (a / D - f.dx) * k; f.dy += (b / D - f.dy) * k; f.dz += (c / D - f.dz) * k; const L = Math.hypot(f.dx, f.dy, f.dz) || 1; f.dx /= L; f.dy /= L; f.dz /= L; }
        if (D < 1.5 && !(h.takla > 0)) { h.kule ? this.kuleHasar(h, f.hasar * 1.6) : this.hasar(h, f.hasar, f.v); if (h.hizU) h.hizU = Math.max(UCUS.enAz, h.hizU * .7); f.t = 0; } }
      const s = FUZE.hiz * dt; f.x += f.dx * s; f.y += f.dy * s; f.z += f.dz * s; if (this.par.length < 230) this.par.push({ x: f.x - f.dx * .7, y: f.y - f.dy * .7, z: f.z - f.dz * .7, vx: 0, vy: 1.5, vz: 0, t: .5, renk: Math.random() < .5 ? 0xffd27a : 0xd9d0ee, b: .2 });
      const bx = Math.floor(f.x), by = Math.floor(f.y), bz = Math.floor(f.z); if (f.t > 0 && blok(bx, by, bz)) { const k = this.kuleBul(bx, bz, 1 - f.takim); if (k) this.kuleHasar(k, f.hasar * 1.6); f.t = 0; } if (this.dunya.kayaCarp(f.x, f.y, f.z, .2)) f.t = 0;
      if (f.t <= 0) { this.parla(f.x, f.y, f.z, 0xffa63d, 14, 6, .24); cal('carpma', uz2(f, this.oyuncu)); }
    }
    this.fuze = this.fuze.filter(f => f.t > 0); this.tehdit = yakin; if (yakin < 60 && (this.ikT = (this.ikT || 0) - dt) < 0) { this.ikT = sik(yakin / 60, .1, .5); cal('ikaz'); }
  }
  // ---------- köy inşası ----------
  insaEdilir(k) { return this.yapi[k] < INSA[k].enCok && this.kaynak >= INSA[k].bedel; }
  insaEt(k) {
    if (!this.insaEdilir(k)) return false; this.kaynak -= INSA[k].bedel; this.yapi[k]++; cal('insa');
    if (k === 'kule') this.kuleKur(0, [0, 1, 2].find(i => !this.kule.some(q => !q.takim && q.i === i))); if (k === 'duvar') this.duvarKur(this.yapi.duvar);
    if (k === 'guc') { this.seviye = this.yapi.guc; for (const v of this.v) if (!v.takim && !v.oyuncu) { v.canMax += 10; if (v.can > 0) v.can += 10; } }
    this.ui.duyuru(k === 'guc' ? `Takım gücü ${this.seviye}. seviye` : `${INSA[k].ad} hazır`, 'iyi', 2); return true;
  }
  blokKoy(l) { // yapı blokları: içinde kalan karakteri yukarı alır, eşyayı taşır
    const o = []; for (const [x, y, z, t] of l) if (!blok(x, y, z)) { this.dunya.yaz(x, y, z, t); o.push([x, y, z]); }
    for (const v of this.v) for (let i = 0; i < 12 && carpar(v.x, v.y, v.z, .3, 1.7); i++) v.y = Math.floor(v.y) + 1;
    for (const a of this.alinan) if (blok(a.x | 0, a.y | 0, a.z | 0) || durakY(a.x, a.z) !== a.y) { if (SILAH[a.tur]) continue; const p = bosYer(a.x > ORTA ? 1 : 0); Object.assign(a, p); } return o;
  }
  kuleKur(t, i, takim = t, yer) {
    const [x, y, z] = yer || [KULE_YERI[t][i][0], GY + 1, KULE_YERI[t][i][1]], l = [], ag = t ? BLOK.MORKUTUK : BLOK.KUTUK, ta = t ? BLOK.MORCATI : BLOK.TAHTA;
    for (let q = 0; q < 6; q++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (q < 1 || (a && b) || (!a && !b)) l.push([x + a, y + q, z + b, q < 1 ? BLOK.TAS : ag]);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { l.push([x + a, y + 6, z + b, ta]); if (a && b) l.push([x + a, y + 7, z + b, ta]); } l.push([x, y + 7, z, BLOK.FENER]);
    this.kule.push({ kule: true, takim, i, x: x + .5, y: y + 6.4, z: z + .5, vx: 0, vz: 0, can: KULE.can, canMax: KULE.can, bekle: rast(0, 1), l: this.blokKoy(l) });
  }
  duvarKur(s) {
    const l = []; if (s < 3) for (let z = 17; z <= 48; z++) if (z < 31 || z > 33) { const u = GY + s + 1; if (s === 1) { if (durakY(46, z) === GY + 1) l.push([46, GY + 1, z, BLOK.TAS], [46, GY + 2, z, BLOK.TAS]); } else if (blok(46, GY + 2, z) === BLOK.TAS) l.push([46, u, z, BLOK.KUTUK], ...(z % 2 ? [[46, u + 1, z, BLOK.KUTUK]] : [])); }
    if (s === 3) l.push([46, GY + 5, 30, BLOK.FENER], [46, GY + 5, 34, BLOK.FENER], [46, GY + 1, 31, BLOK.TAS], [46, GY + 2, 31, BLOK.TAS]); this.blokKoy(l);
  }
  kuleBul(x, z, t) { return this.kule.find(k => k.takim === t && Math.abs(x + .5 - k.x) < 1.6 && Math.abs(z + .5 - k.z) < 1.6); }
  kuleHasar(k, h) { if (k.can <= 0) return; k.can -= h; this.parla(k.x, k.y - 2, k.z, 0xffd9a0, 6, 5); cal('vur', uz2(k, this.oyuncu)); if (k.can > 0) return; for (const [x, y, z] of k.l) { this.dunya.sil(x, y, z); if (Math.random() < .4) this.parla(x + .5, y + .5, z + .5, k.takim ? 0x5a3d63 : 0x6e452d, 1, 5, .4); } cal('patla', uz2(k, this.oyuncu)); this.kule = this.kule.filter(q => q !== k); if (k.takim) this.ui.duyuru('Rakip kulesi yıkıldı!', 'iyi', 2.5); else { this.yapi.kule--; this.ui.duyuru('Kulemiz yıkıldı! Yenisini kurabilirsin', 'uyari', 2.5); } }
  kuleAdim(dt) {
    for (const k of this.kule) { if ((k.bekle -= dt) > 0) continue; let en = null, m = KULE.menzil; for (const e of this.v) if (e.takim !== k.takim && e.can > 0) { const d = Math.hypot(e.x - k.x, e.y - k.y, e.z - k.z); if (d < m && gorur(k.x, k.y + 2.2, k.z, e.x, e.y + 1.1, e.z)) { m = d; en = e; } }
      if (!en) { k.bekle = .3; continue; } k.bekle = KULE.bekleme; const t = m / 34, s = m * .035; this.ates({ x: k.x, y: k.y + .85, z: k.z, takim: k.takim, can: 1 }, [en.x + en.vx * t * .7 - k.x + rast(-s, s), en.y + 1 - k.y - 2.2 + rast(-s, s) * .5, en.z + en.vz * t * .7 - k.z + rast(-s, s)], SILAH.arbalet, KULE.hasar * (k.takim ? this.zor.hasar / 9 : 1 + this.seviye * .12)); cal('arbalet', uz2(k, this.oyuncu) + 5); }
    if (this.yapi.duvar >= 3) for (const v of this.v) if (v.takim && v.can > 0 && Math.abs(v.x - 46.5) < 1.1 && v.z > 30.5 && v.z < 34.5 && v.y < GY + 2.5) { v.vx *= .9; if ((v.dikenT = (v.dikenT || 0) - dt) < 0) { v.dikenT = .5; this.hasar(v, 8, null); } } // dikenli kapı
  }
  isBul() {
    if (sarayda || this.mod !== 'klasik') return null;
    const o = this.oyuncu, b = this.bomba[0], r = this.bomba[1]; if (o.can <= 0) return null;
    if (r.hal === 'kurulu' && uz2(o, r) < BOMBA.menzil && Math.abs(o.y - r.y) < 2.5) return 'coz';
    if (o.tasiyor) return uz2(o, MERKEZ[1]) < BOMBA.kurmaAlani && o.y < GY + 5 ? 'kur' : 'birak';
    if ((b.hal === 'hazir' || b.hal === 'yerde' || b.hal === 'tasinan') && uz2(o, b) < (b.uzay ? 6 : BOMBA.menzil) && Math.abs(o.y - b.y) < (b.uzay ? 6 : 3.5)) return 'al';
    return null;
  }
  nisanBul(W) {
    const o = this.oyuncu, men = W.mermi ? 38 : W.menzil + 1.6, f = [Math.sin(this.yaw), Math.cos(this.yaw)]; let en = null, ep = 1e9;
    for (const e of [...this.v, ...this.kristal]) { if (!e.takim || e.muhur || e.can <= 0 || e.inis) continue; const dx = e.x - o.x, dz = e.z - o.z, D = Math.hypot(dx, dz); if (D > men) continue;
      const a = Math.acos(sik((dx * f[0] + dz * f[1]) / (D || 1), -1, 1)); if (a > (W.mermi ? .3 + 1.2 / Math.max(2, D) : 2.2)) continue; const p = D * (W.mermi ? .4 : 1) + a * (W.mermi ? 40 : 2); if (p < ep && gorur(o.x, o.y + 1.4, o.z, e.x, e.y + 1.2, e.z)) { ep = p; en = e; } }
    return en;
  }
  silahSec(k) { const o = this.oyuncu; if (!o.silahlar?.includes(k)) return; o.silah = k; o.model.silah(k); cal('al'); }

  // ---------- savaş ----------
  ates(v, d, W, hasar) { const L = Math.hypot(...d) || 1, m = { x: v.x, y: v.y + 1.35, z: v.z, dx: d[0] / L * W.mermi, dy: d[1] / L * W.mermi, dz: d[2] / L * W.mermi, t: 1.15, takim: v.takim, hasar, v, renk: v.takim ? 0xff8fd8 : W.renk, b: W.b }; m.x += d[0] / L * .5; m.z += d[2] / L * .5; if (this.mermi.length < 36) this.mermi.push(m); }
  mermiAdim(dt) {
    for (const m of this.mermi) { m.t -= dt; for (let i = 0; i < 4 && m.t > 0; i++) { m.x += m.dx * dt / 4; m.y += m.dy * dt / 4; m.z += m.dz * dt / 4;
      if (blok(Math.floor(m.x), Math.floor(m.y), Math.floor(m.z)) || this.dunya.kayaCarp(m.x, m.y, m.z, .05)) { m.t = 0; const k = this.kuleBul(Math.floor(m.x), Math.floor(m.z), 1 - m.takim); if (k) this.kuleHasar(k, m.hasar * .6); this.parla(m.x, m.y, m.z, m.renk, 3, 2); break; }
      for (const k of this.kristal) if (k.takim !== m.takim && k.can > 0 && m.y > GY + 1 && m.y < GY + 8 && Math.hypot(k.x - m.x, k.z - m.z) < 1.3) { this.kristalHasar(k, m.hasar); m.t = 0; break; } if (m.t <= 0) break;
      for (const e of this.v) if (e.takim !== m.takim && e.can > 0 && m.y > e.y - .1 && m.y < e.y + (e.patron ? 4 : e.boyK ? 2 * e.boyK : e.dev ? 3 : 2) && Math.hypot(e.x - m.x, e.z - m.z) < (e.patron ? 1.15 : e.boyK ? Math.max(.5, .55 * e.boyK) : e.dev || e.boy ? .95 : .62)) { this.hasar(e, m.hasar, m.v); m.t = 0; break; } } }
    this.mermi = this.mermi.filter(m => m.t > 0);
  }
  hasar(e, h, kim) {
    if (this.mod === 'zemin') return this.zeminIt(e, kim); if (this.mod === 'turnuva') return this.turIt(e, kim);
    if (e.can <= 0 || e.koruma > 0 || e.takla > 0 || this.durum !== 'mac') return;
    if (e.kalkan > 0 && kim) { const a = Math.atan2(kim.x - e.x, kim.z - e.z) - e.yon; if (Math.cos(a) > .25) { e.kalkan -= h; this.parla(e.x + Math.sin(e.yon) * .6, e.y + 1, e.z + Math.cos(e.yon) * .6, 0xe2d6c4, 5, 3); cal('cekic', uz2(e, this.oyuncu)); if (e.kalkan <= 0) { e.model.kalkan(false); e.bekle = 1.2; cal('carpma'); this.parla(e.x, e.y + 1, e.z, 0xff3b4e, 12, 5); } return; } } // kalkan önden korur, yeterince vurulunca kırılır
    if (this.mod === 'meydan') h = this.meydanCarp(e, h, kim); else if (this.mod === 'karanlik') h = this.karanlikCarp(e, h, kim);
    if (e.patron || e.boss) h *= e.hal === 'yorgun' ? 1.5 : 1;
    const K = this.kural; if (e.oyuncu) h *= K.dusHasar / K.can; else if (e.takim) { h *= (kim?.oyuncu ? K.hasar : 1) / K.dusCan; if (K.canCal && kim?.oyuncu && kim.can > 0) kim.can = Math.min(kim.canMax, kim.can + h * .2); } if (h <= 0 || (h = this.bufHasar(e, h, kim)) <= 0) return;
    if (this.mod === 'bkule' && kim?.oyuncu && e.takim) this.kuleVurdu(e); e.can -= h; e.isabet = .14; if (kim?.oyuncu && e.takim) this.ui.vurdun?.(e, h, e.can <= 0); e.sonHasar = 0; const u = uz2(e, this.oyuncu); cal(e.oyuncu ? 'yandim' : 'vur', u); if (e.oyuncu) { this.sars = Math.max(this.sars, .25); this.ui.vuruldu(); }
    this.parla(e.x, e.y + 1.2, e.z, 0xffe2c0, 5, 3); if (kim) { const D = uz2(e, kim) || 1; e.savrul = [(e.x - kim.x) / D * 2.4, (e.z - kim.z) / D * 2.4]; if (!e.oyuncu && !e.dusman && kim.can > 0) e.dusman = kim; }
    if (e.can <= 0) return this.oldu(e, kim);
    if (e.tasiyor && --e.tasiyor.tutus <= 0) { const b = e.tasiyor; this.birak(b); if (!b.t) this.ui.duyuru(e.oyuncu ? 'Vuruldun, bomba düştü! Geri al' : 'Bombamız düştü! Geri al', 'uyari', 2.5); else this.ui.duyuru('Rakibin bombası düştü!', 'iyi', 2.5); }
  }
  oldu(e, kim, dustu) {
    if (e.patron) return this.patronOldu(e);
    e.can = 0; e.ucus = false; e.yatis = 0; e.model.kok.visible = false; this.parla(e.x, e.y + 1, e.z, TAKIM[e.takim], 16, 5); cal(e.oyuncu ? 'oldum' : 'dustu', uz2(e, this.oyuncu)); e.savrul = null; e.yol = [];
    if (e.tasiyor) { const b = e.tasiyor; this.birak(b); if (dustu) this.eveDon(b); this.ui.duyuru(b.t ? 'Rakibin bombası düştü!' : 'Bombamız düştü! Geri al', b.t ? 'iyi' : 'uyari', 3); }
    if (this.kural.patla && e.takim && kim?.oyuncu) { this.parla(e.x, e.y + 1, e.z, 0xff7a2a, 24, 8, .26); cal('patla', uz2(e, this.oyuncu) + 6); for (const q of [...this.v]) if (q !== e && q.takim && q.can > 0 && uz2(q, e) < 4 && Math.abs(q.y - e.y) < 4) this.hasar(q, 30, null); }
    if (kim?.oyuncu) { this.seriArt(e); this.istat.indirilen++; if (e.akinci && Math.random() < .6) this.kaynakAl(1); }
    if (this.mod !== 'klasik' && !e.oyuncu) return this.modOldu(e, kim);
    if (e.muhafiz) return this.muhafizOldu(e);
    if (e.akinci) { e.sil = true; if (--this.akinSay === 0) { this.ui.duyuru('Akın püskürtüldü!', 'iyi', 2.5); this.kaynakAl(2); } return; }
    e.dogus = e.oyuncu ? OYUNCU.dogus : KOYLU_DOGUS * (this.test ? .5 : 1); if (e.oyuncu) this.istat.dusus++;
  }
  oluAdim(v, dt) {
    if ((v.dogus -= dt) > 0) return; const m = MERKEZ[v.takim], a = Math.random() * 6.28; v.x = m.x + Math.cos(a) * 4 - (v.takim ? -5 : 5); v.z = m.z + Math.sin(a) * 4; v.y = Math.max(GY + 1, durakY(v.x, v.z)) + .1; v.vx = v.vy = v.vz = 0;
    v.canMax = v.oyuncu ? OYUNCU.can : v.tur === 'lider' ? LIDER_CAN : KOYLU_CAN + (v.takim ? 0 : this.seviye * 10); v.can = v.canMax; v.koruma = 2; v.dusman = null; v.model.kok.visible = true; if (v.oyuncu) { this.yaw = Math.PI / 2; this.pitch = .16; }
  }
  akin(n) { this.ui.duyuru('Rakip akıncılar gökten iniyor! Köyü savun', 'uyari', 3.5); cal('alarm'); for (let i = 0; i < n; i++) { const p = bosYer(0, 9, 18); this.ekle('rakip', 1, p.x, p.z, { no: i + 1, silah: i % 3 === 1 ? 'arbalet' : i % 3 ? 'balta' : 'kilic', akinci: true, inis: true, rol: 'akin', y: GY + 24 + i * 4 }); this.akinSay++; } }

  // ---------- toplanan eşyalar ----------
  kaynakAl(n) { this.kaynak = Math.max(0, this.kaynak + n); if (!this.ilkInsa && this.kaynak >= INSA.kule.bedel) { this.ilkInsa = true; cal('seviye'); this.ui.duyuru('Kaynak yetti! Sol üstteki İnşa düğmesine dokun', 'bomba', 4); } }
  alinanAdim(dt) {
    const o = this.oyuncu; for (const a of this.alinan) { if (a.onar || a.sabit) continue;
      if (a.yok > 0) { if ((a.yok -= dt) <= 0) { const p = bosYer(a.x > ORTA ? 1 : 0); a.x = p.x; a.y = p.y; a.z = p.z; } continue; }
      if (o.can <= 0 || Math.hypot(a.x - o.x, a.z - o.z) > 1.35 || Math.abs(a.y - o.y) > 1.8) continue;
      if (a.sandik) this.sandikAl(a); else if (a.yildiz) this.yildizAl(a); else if (a.gunes) this.gorevAlG(a); else if (a.gorev) this.gorevAl(a);
      else if (SILAH[a.tur]) { a.yok = Infinity; o.silahlar.push(a.tur); this.silahSec(a.tur); this.ui.duyuru(`${SILAH[a.tur].ad} alındı`, 'iyi', 2); }
      else if (a.tur === 'can') { if (o.can >= o.canMax) continue; o.can = Math.min(o.canMax, o.can + 45); a.yok = a.tek ? Infinity : 25; cal('can'); }
      else { a.yok = 16; cal('al'); this.kaynakAl(1); }
      this.parla(a.x, a.y + .5, a.z, 0xfff0b0, 7, 3);
    }
  }

  // ---------- bomba ----------
  al(b, v) { if (b.bekle > 0 || v.can <= 0 || (b.hal !== 'hazir' && b.hal !== 'yerde')) return false; b.hal = 'tasinan'; b.uzay = false; b.tasiyan = v; b.tutus = BOMBA.tutus; v.tasiyor = b; cal('bombaAl', uz2(v, this.oyuncu)); this.ui.duyuru(v.oyuncu ? 'Bomba sende! Rakip merkeze uçur ve kur' : v.takim ? 'Rakip bombayı aldı, geliyor!' : 'Bombayı köylümüz taşıyor, onu koru', v.takim ? 'uyari' : 'bomba', 3); return true; }
  birak(b, isteyerek) { const v = b.tasiyan; if (!v) return; v.tasiyor = null; b.tasiyan = null; b.hal = 'yerde'; b.yerT = 0; b.bekle = isteyerek ? .3 : 1; b.x = v.x; b.z = v.z; const y = durakY(v.x, v.z); b.uzay = y < 0; b.y = b.uzay ? sik(v.y, -4, 45) : y > v.y + 1.5 ? v.y : y; cal('bombaDus', uz2(b, this.oyuncu)); }
  eveDon(b) { b.hal = 'hazir'; b.uzay = false; b.tasiyan = null; b.x = ATOLYE[b.t].x; b.y = GY + 1; b.z = ATOLYE[b.t].z; }
  kur(b) { const v = b.tasiyan, m = MERKEZ[1 - b.t]; v.tasiyor = null; b.tasiyan = null; b.hal = 'kurulu'; b.fitil = b.fitil0 = BOMBA.fitil + (b.t ? this.yapi.kalkan * KALKAN_EK : 0); b.coz = 0; b.x = m.x; b.z = m.z; b.y = durakY(m.x, m.z); b.tk = 99; cal('alarm'); this.ui.duyuru(b.t ? 'Rakip bombayı köyümüze kurdu! ÇÖZ' : 'Bomba kuruldu! 10 saniye koru', b.t ? 'uyari' : 'bomba', 4); }
  bombaAdim(dt) {
    for (const b of this.bomba) {
      b.bekle -= dt;
      if (b.hal === 'yapim' && this.evre >= 2 && (b.onarim -= dt) <= 0) { b.hal = 'hazir'; this.eveDon(b); if (!b.t) this.ui.duyuru('Yeni bomba atölyede hazır', 'bomba', 3); }
      if (b.hal === 'tasinan') { const v = b.tasiyan; b.x = v.x; b.y = v.y; b.z = v.z; }
      if (b.hal === 'yerde' && (b.yerT += dt) > (b.uzay ? BOMBA.uzaydaKalma : BOMBA.yerdeKalma)) { this.eveDon(b); if (!b.t) this.ui.duyuru('Bombamız atölyeye döndü', 'bomba', 2.5); }
      if (b.uzay && !b.t && !this.oyuncu.tasiyor && this.oyuncu.ucus && uz2(this.oyuncu, b) < 3.2 && Math.abs(this.oyuncu.y - b.y) < 3.2 && this.al(b, this.oyuncu)) this.alT = this.zaman; // uçarken üstünden geçince alınır
      if (b.hal === 'kurulu') {
        b.fitil -= dt; const t = Math.ceil(b.fitil); if (t < b.tk) { b.tk = t; cal('tik'); }
        let hiz = 0; for (const v of this.v) if (v.takim !== b.t && v.can > 0 && uz2(v, b) < BOMBA.menzil && Math.abs(v.y - b.y) < 2.5) { if (v.oyuncu ? this.oyuncuCoz : v.cozuyor) hiz = Math.max(hiz, 1 / (v.oyuncu ? OYUNCU.cozme : v.takim ? this.zor.cozme : DOST.cozme)); }
        b.coz = sik(b.coz + (hiz ? hiz : -.4) * dt, 0, 1); b.cozuluyor = hiz > 0;
        if (b.coz >= 1) { b.hal = 'yapim'; b.onarim = this.S.onarim; b.x = ATOLYE[b.t].x; b.y = GY + 1; b.z = ATOLYE[b.t].z; cal('cozuldu'); this.ui.duyuru(b.t ? 'Bomba etkisiz! Köy kurtuldu' : 'Rakip bombamızı çözdü. Yenisi yapılıyor', b.t ? 'iyi' : 'uyari', 3.5); }
        else if (b.fitil <= 0) return this.bitir(b.t ? 'kaybettin' : 'kazandin');
      }
    }
  }

  // ---------- botlar ----------
  usta(v, dt) { const a = ATOLYE[v.takim]; v.vx = v.vz = 0; v.yerde = true; v.yon = Math.atan2(a.x - v.x, a.z - v.z); if (v.bekle <= 0) { v.bekle = .85; v.salla = .28; if (this.durum === 'mac') { cal('cekic', uz2(v, this.oyuncu) * 1.8); this.parla(a.x, a.y || GY + 1.8, a.z, 0xffd070, 2, 2); } } if (this.durum === 'menu') { v.bekle -= dt; v.salla -= dt; } }
  ayar(v) { return v.takim ? this.zor : DOST; }
  enYakin(takim, p, sart) { let e = null, m = 1e9; for (const v of this.v) if (v.takim === takim && v.can > 0 && !v.inis && (!sart || sart(v))) { const d = uz2(v, p); if (d < m) { m = d; e = v; } } return e; }
  dusunce(v) {
    const A = this.ayar(v), t = v.takim, bizim = this.bomba[t], onun = this.bomba[1 - t], ev = MERKEZ[t], hedef = MERKEZ[1 - t]; v.cozuyor = false; v.kosu = false;
    if (this.mod !== 'klasik') return this.modDusun(v);
    if (v.muhafiz) return this.muhafizDusun(v);
    const pilot = v.rol === 'pilot' && this.evre >= 1; v.fh = null;
    if (v.ucus && !v.tasiyor && v.fuzeT <= 0) { let m = 34; for (const e of this.v) if (e.takim !== t && e.can > 0 && e.ucus) { const d = Math.hypot(e.x - v.x, e.y - v.y, e.z - v.z); if (d < m && d > 6 && !this.dunya.kayaArkasi(v, e)) { m = d; v.fh = e; } } }
    // yakındaki düşman
    let en = null, em = v.akinci ? 11 : 15; for (const e of this.v) if (e.takim !== t && e.can > 0 && !e.inis && Math.abs(e.y - v.y) < 7) { const d = uz2(v, e) - (e.tasiyor ? 6 : 0); if (d < em && gorur(v.x, v.y + 1.4, v.z, e.x, e.y + 1.2, e.z)) { em = d; en = e; } } v.dusman = en;
    // 1) bomba taşıyorsa: merkeze git
    if (v.tasiyor) { if (uz2(v, hedef) < 2.6 && v.yerde) return this.kur(v.tasiyor), ['dur'];
      if (A.takim && uz2(v, ATOLYE[t]) < 7 && (v.bekleT = (v.bekleT || 0) + A.tepki) < 5 && this.v.some(e => e.takim === t && e.rol === 'eskort' && e.can > 0 && uz2(e, v) > 7)) return ['dur']; return ['git', hedef.x, hedef.z]; }
    v.bekleT = 0;
    // 2) düşman bombası bizde kurulu: çöz
    if (onun.hal === 'kurulu' && !v.akinci) { const s = this.v.filter(e => e.takim === t && e.can > 0 && !e.oyuncu && !e.akinci).sort((a, b) => uz2(a, onun) - uz2(b, onun)).slice(0, A.cozucu); if (s.includes(v) && onun.fitil0 - onun.fitil > A.tepki * 2.5) { if (uz2(v, onun) < BOMBA.menzil - .4) { v.cozuyor = true; return ['dur']; } v.kosu = true; return ['git', onun.x, onun.z]; } }
    // 3) kendi bombasını almak / geri almak
    if (!v.akinci && (bizim.hal === 'yerde' || bizim.hal === 'hazir')) {
      let ben = false;
      if (t) { const sure = this.bombaBasi - this.kalan; if (this.evre >= 2 && sure >= A.gecikme * this.S.oran) { const l = this.lider; ben = (bizim.hal === 'yerde' ? this.enYakin(1, bizim, e => !e.akinci) : l.can > 0 && uz2(l, bizim) < 60 ? l : this.enYakin(1, bizim, e => !e.akinci)) === v; } }
      else if (bizim.hal === 'yerde' && bizim.yerT > 5 && !(this.oyuncu.can > 0 && uz2(this.oyuncu, bizim) < 9)) ben = this.enYakin(0, bizim, e => !e.oyuncu) === v;
      if (ben) { if (uz2(v, bizim) < (bizim.uzay ? 2.6 : 1.8) && Math.abs(v.y - bizim.y) < 3.5 && this.al(bizim, v)) return ['git', hedef.x, hedef.z]; v.kosu = true; return ['git', bizim.x, bizim.z, bizim.y]; }
    }
    // 4) düşman taşıyıcıyı durdur
    const tc = onun.tasiyan; if (tc && !v.akinci && (v.rol === 'savun' || v.usta || uz2(v, tc) < 14) && (t ? tc.x > ORTA - 15 : tc.x < ORTA + 15)) { v.dusman = tc; return ['savas', tc]; }
    // 5) role göre
    const kt = bizim.tasiyan; if (kt && kt !== v && !v.akinci && (v.rol === 'eskort' || v.rol === 'hucum')) { if (en && !v.ucus && !kt.ucus && uz2(v, kt) < 9) return ['savas', en]; const a = Math.atan2(hedef.x - kt.x, hedef.z - kt.z), q = v.model.faz0 ??= Math.random() < .5 ? 1.5 : -1.5; return ['git', kt.x + Math.sin(a) * 2.5 + Math.cos(a) * q, kt.z + Math.cos(a) * 2.5 - Math.sin(a) * q, kt.y]; }
    if (bizim.hal === 'kurulu' && !v.akinci && (v.rol === 'eskort' || v.rol === 'hucum') && uz2(v, bizim) < 30) return en ? ['savas', en] : ['git', bizim.x + 2, bizim.z + 2];
    if (pilot) { // pilotlar uzayda devriye gezer, uçan rakibi kovalar
      let h = null, m = 36; for (const e of this.v) if (e.takim !== t && e.can > 0 && e.ucus && e.x > ADA0 - 4 && e.x < ADA1 + 4) { const d = uz2(v, e) - (e.tasiyor ? 15 : 0); if (d < m) { m = d; h = e; } } if (h) { v.dusman = h; return ['savas', h]; }
      if (!(v.ucus ? false : en)) { if (!v.dev || uz2(v, v.dev) < 3) v.dev = { x: t ? rast(108, 150) : rast(74, 116), y: rast(19, 28), z: rast(24, 41) }; return ['git', v.dev.x, v.dev.z, v.dev.y]; } }
    if (en) return ['savas', en];
    if (v.akinci) { if (this.evre >= 2) return ['git', MERKEZ[0].x, MERKEZ[0].z]; const a = ATOLYE[0]; if (uz2(v, a) < 3) { v.calT = (v.calT || 0) + .4; if (v.calT > 4) { v.calT = 0; if (this.kaynak > 0) { this.kaynakAl(-1); this.ui.duyuru('Akıncılar atölyeden kaynak çalıyor!', 'uyari', 2); } } return ['dur']; } return ['git', a.x, a.z + 1.6]; }
    if (!v.gez || uz2(v, v.gez) < 1.6 || Math.random() < .02) { const r = v.rol === 'savun' ? 9 : 14, a = Math.random() * 6.28; v.gez = { x: ev.x + Math.cos(a) * rast(3, r), z: ev.z + Math.sin(a) * rast(3, r) }; if (durakY(v.gez.x, v.gez.z) !== GY + 1) v.gez = { x: ev.x + rast(-4, 4), z: ev.z + rast(-4, 4) }; v.mola = rast(.5, 3); }
    return ['gez', v.gez.x, v.gez.z];
  }
  bot(v, dt) {
    const A = this.ayar(v); if (v.inis) { v.vx = v.vz = 0; return; }
    if ((v.dusun -= dt) <= 0) { v.dusun = v.cozuyor ? .2 : A.tepki * rast(.8, 1.2); v.is = this.dusunce(v); if (v.mola > 0) v.mola -= A.tepki; }
    const is = v.is || ['dur'], W = SILAH[v.silah], d = v.dusman; let hiz = A.hiz * (v.takim ? this.kural.dusHiz : 1) * (v.boss ? v.boss.hiz : 1) * (v.tasiyor ? BOMBA.tasimaHizi : 1);
    if (is[0] === 'gez') hiz *= .45;
    if (v.ucus && is.length < 3 && is[0] !== 'savas') this.git(v, v.x, v.z, hiz, dt);
    else if (is[0] === 'dur' || (is[0] === 'gez' && v.mola > 0)) this.surt(v, 0, 0, dt);
    else if (is[0] === 'savas' && d && d.can > 0 && (v.ucus || durakY(d.x, d.z) < 0 || bolge(d.x) !== bolge(v.x))) this.git(v, d.x, d.z, hiz, dt, d.y);
    else if (is[0] === 'savas' && d && d.can > 0) {
      const D = uz2(v, d), iyi = W.mermi ? 9 : 1.7;
      if (D > iyi + (W.mermi ? 5 : .3) || !gorur(v.x, v.y + 1.4, v.z, d.x, d.y + 1.2, d.z)) this.git(v, d.x, d.z, hiz, dt);
      else { if ((v.yanT = (v.yanT || 0) - dt) < 0) { v.yanT = rast(.6, 1.8); v.yan = Math.random() < .5 ? -1 : 1; } const nx = (d.x - v.x) / (D || 1), nz = (d.z - v.z) / (D || 1), g = W.mermi ? (D < 6 ? -.7 : 0) : (D > 1.5 ? .6 : 0), y = v.yan * (W.mermi ? .55 : .4); let mx = (nx * g - nz * y) * hiz, mz = (nz * g + nx * y) * hiz; if (durakY(v.x + mx * .35, v.z + mz * .35) < 0) { v.yan *= -1; mx = mz = 0; } this.surt(v, mx, mz, dt); }
    } else if (is.length > 2) this.git(v, is[1], is[2], hiz, dt, is[3]); else this.surt(v, 0, 0, dt);
    if (v.fh && v.fuzeT <= 0 && v.ucus && v.fh.can > 0) { v.fuzeT = A.fuze * rast(.8, 1.3); this.fuzeAt(v, v.fh); v.fh = null; }
    this.botSaldir(v, d, A, dt);
  }
  botSaldir(v, d, A, dt) {
    const W = SILAH[v.silah], men = W.mermi ? 20 : W.menzil; if (d && d.can > 0 && !v.cozuyor && !(v.tasiyor) && uz2(v, d) < men && Math.abs(d.y - v.y) < (W.mermi ? 9 : 2)) {
      v.yon = acilas(v.yon, Math.atan2(d.x - v.x, d.z - v.z), 1 - Math.exp(-dt * (v.kalkan > 0 ? 2.2 : 10)));
      if (v.bekle <= 0) { v.bekle = A.bekleme * (v.muhafiz ? 1.35 : 1) * (W.mermi ? 1.35 : 1) * rast(.85, 1.25); const h = A.hasar * (v.gucK || 1) * (v.muhafiz ? .75 : 1) * (v.silah === 'balta' ? 1.25 : 1) * (v.takim ? 1 : 1 + this.seviye * .12);
        if (!W.mermi) { v.salla = .28; cal('salla', uz2(v, this.oyuncu) + 8); if (Math.random() < A.isabet + .12) this.hasar(d, h, v); }
        else if (gorur(v.x, v.y + 1.4, v.z, d.x, d.y + 1.2, d.z)) { v.salla = .2; const s = (1 - A.isabet) * .2, D = uz2(v, d), t = D / W.mermi * A.isabet; this.ates(v, [d.x + d.vx * t - v.x + rast(-s, s) * D, d.y + 1 - v.y - 1.35 + rast(-s, s) * D * .5, d.z + d.vz * t - v.z + rast(-s, s) * D], W, h); cal('arbalet', uz2(v, this.oyuncu) + 6); } } }
    else if (Math.hypot(v.vx, v.vz) > .5) v.yon = acilas(v.yon, Math.atan2(v.vx, v.vz), 1 - Math.exp(-dt * 9));
  }
  surt(v, x, z, dt) { const a = 1 - Math.exp(-dt * 10); v.vx += (x - v.vx) * a; v.vz += (z - v.vz) * a; }
  // Botun uçuşu: piste yürür, kalkar, uzayı geçer, karşı pistte iner ve yürümeye devam eder.
  ucGit(v, x, z, hiz, dt, y) {
    const b = bolge(x), uz = b === 2 || (y > GY + 4 && durakY(x, z) < 0), p = uz ? { x, z } : PIST[b]; let hy;
    if (uz) hy = y ?? GY + 8; else { if ((b ? v.x > ADA1 + 1.5 : v.x < ADA0 - 1.5) && Math.abs(v.z - 32.5) < 4 && v.y < GY + 7 && durakY(v.x, v.z) >= 0) { this.kanatKapat(v); v.yolT = 0; return; } hy = GY + 2.5 + Math.min(11, Math.abs(v.x - p.x) * .22); }
    const S = hiz * UCUS.bot, dx = p.x - v.x, dz = p.z + (uz ? 0 : (v.serit ??= rast(-1.6, 1.6))) - v.z, dy = hy - v.y, D = Math.hypot(dx, dz, dy) || 1, s = Math.min(S, D * 3), a = 1 - Math.exp(-dt * 4); v.kalk = (v.kalk || 0) - dt;
    let sx = 0, sy = 0, sz = 0; for (const e of this.v) if (e !== v && e.ucus && e.can > 0) { const q = Math.hypot(v.x - e.x, v.y - e.y, v.z - e.z); if (q < 2.2 && q > .01) { sx += (v.x - e.x) / q * 4; sy += (v.y - e.y) / q * 4; sz += (v.z - e.z) / q * 4; } }
    for (const k of this.dunya.kayaB) { const p = v.x - k.x, q = v.y + .9 - k.y, r = v.z - k.z, R = k.r + 3; if (p < R && p > -R && r < R && r > -R) { const L = Math.hypot(p, q, r) || 1; if (L < R) { const g = (R - L) / 3 * 11 / L; sx += p * g; sy += q * g; sz += r * g; } } }
    v.vx += (dx / D * s + sx - v.vx) * a; v.vz += (dz / D * s + sz - v.vz) * a; if (v.kalk <= 0) v.vy += (dy / D * s + sy - v.vy) * a;
    if (Math.random() < dt * 14) this.par.length < 200 && this.par.push({ x: v.x, y: v.y + .8, z: v.z, vx: 0, vy: 1, vz: 0, t: .45, renk: TAKIM[v.takim], b: .14 });
  }
  git(v, x, z, hiz, dt, y) {
    if (!v.ucus && !v.yerde && durakY(v.x, v.z) < 0 && v.y < GY + .5 && !v.ozel && !v.er) this.kanatAc(v); // boşluğa düşen bot kanat açar
    if (v.ucus) return this.ucGit(v, x, z, hiz, dt, y);
    const b0 = bolge(v.x); if (this.evre >= 1 && (bolge(x) !== b0 || (y !== undefined && durakY(x, z) < 0))) { const p = PIST[b0 === 2 ? v.takim : b0]; if (uz2(v, p) < 2.2 && v.yerde) { this.kanatAc(v); return this.ucGit(v, x, z, hiz, dt, y); } x = p.x; z = p.z; }
    v.yolT -= dt; const uzak = !v.yh || Math.hypot(v.yh[0] - x, v.yh[1] - z) > 1.5;
    if ((v.yolT <= 0 || (uzak && v.yolT < 1.6) || v.yolI >= v.yol.length && uz2(v, { x, z }) > 1.5 && v.yolT < 1.8) && this.yolHak > 0 && v.yerde) { this.yolHak--; v.yol = yolBul(v.x, v.z, x, z); v.yolI = Math.min(1, v.yol.length - 1); v.yolT = 2.4; v.yh = [x, z]; }
    while (v.yolI >= 0 && v.yolI < v.yol.length && Math.hypot(v.yol[v.yolI][0] - v.x, v.yol[v.yolI][1] - v.z) < .42) v.yolI++;
    const n = v.yol[v.yolI]; if (!n) return this.surt(v, 0, 0, dt);
    let dx = n[0] - v.x, dz = n[1] - v.z; const D = Math.hypot(dx, dz) || 1; dx /= D; dz /= D;
    for (const e of this.v) if (e !== v && e.can > 0 && e.takim === v.takim) { const a = v.x - e.x, b = v.z - e.z, q = Math.hypot(a, b); if (q < .8 && q > .01) { dx += a / q * .35; dz += b / q * .35; } } // birbirini itme
    this.surt(v, dx * hiz, dz * hiz, dt);
    if (v.engel) { if ((v.sikis += dt) > .7) { v.sikis = 0; v.yolT = 0; if (v.yerde) v.vy = 7.9; } } else v.sikis = 0;
  }

  // ---------- dünya olayları ----------
  blokDusur() { if (this.dusen.length > 14) return; const o = this.oyuncu, yk = Math.random() < .5, x = sik(yk ? o.x + rast(-9, 9) : rast(6, NX - 6), 3, NX - 3) | 0, z = sik(yk ? o.z + rast(-9, 9) : rast(8, 56), 3, NZ - 3) | 0, y = durakY(x, z); if (y >= 0) this.dusen.push({ x: x + .5, z: z + .5, y: y + rast(22, 34), h: y, d: Math.random() * 6 }); }
  dusenAdim(dt) { for (const d of this.dusen) { d.y -= 15 * dt; if (d.y <= d.h + .6) { d.bit = true; this.parla(d.x, d.h + .4, d.z, 0xa88ad8, 12, 6); cal('carpma', uz2(d, this.oyuncu)); for (const v of this.v) if (v.can > 0 && (d.hasar ? v.takim : !((sarayda || this.mod !== 'klasik') && v.takim)) && Math.hypot(v.x - d.x, v.z - d.z) < (d.hasar ? 2.2 : 1.5) && Math.abs(v.y - d.h) < 2) this.hasar(v, d.hasar || 18, null); if (d.hasar) for (const k of this.kristal) if (Math.hypot(k.x - d.x, k.z - d.z) < 3) this.kristalHasar(k, 30); } } this.dusen = this.dusen.filter(d => !d.bit); }
  kenarKopar() { for (let i = 0; i < 60; i++) { const t = Math.random() < .5 ? 0 : 1, m = MERKEZ[t], a = Math.random() * 6.28, r = rast(23, 32), x = m.x + Math.cos(a) * r | 0, z = m.z + Math.sin(a) * r | 0, y = durakY(x, z); if (y < 0 || Math.abs(z - 32) < 6 || y > GY + 4) continue; if (durakY(x + 1, z) >= 0 && durakY(x - 1, z) >= 0 && durakY(x, z + 1) >= 0 && durakY(x, z - 1) >= 0) continue; for (let q = 1; q < 14; q++) { if (!blok(x, y - q, z)) break; this.dunya.sil(x, y - q, z); } for (let q = 0; q < 5; q++) this.parla(x + .5, y - q, z + .5, t ? 0x4a3560 : 0x6b4a3c, 2, 2, .45); return; } }
  parla(x, y, z, renk, n, guc, boy = .16) { for (let i = 0; i < n && this.par.length < 260; i++) this.par.push({ x, y, z, vx: rast(-1, 1) * guc, vy: rast(.2, 1.3) * guc, vz: rast(-1, 1) * guc, t: rast(.35, .8), renk, b: boy * rast(.7, 1.4) }); }

  // ---------- görüntü ----------
  gorsel(dt) {
    const t = this.zaman, il = 1 - this.kalan / this.toplam, menu = this.durum === 'menu';
    this.yarisGorsel(); this.dunya.guncelle(this.kay, t); for (const h of this.halka) { h.t -= dt; h.m.visible = (this.evre >= 1 || !!this.halkaGor) && !h.gecti && !menu; this.yer(h.m, h.x, h.y, h.z); h.m.rotation.x = t * .7; h.m.scale.setScalar(h.t > 0 ? .55 : (this.halkaGor ? 1.45 : 1) + Math.sin(t * 3 + h.x) * .06); }
    for (const v of this.v) { if (v.can <= 0 && !v.patron) continue; this.yer(v.model.kok, v.x, v.y, v.z); v.model.kok.visible = v.x < ORTA || this.kay < 120; if (v.model.kok.visible) v.model.guncelle(v, dt, durakY(v.x, v.z)); if (v.model.mat && v.model.kok.visible && (v.isT = (v.isT || 0) - dt) <= 0) { v.isT = .12; v.isK = this.dunya.aydin(v.x, v.y + 1.2, v.z) ? 1 : .74; } if (v.model.mat) { const c = v.model.mat.color, k = c.r + ((v.isK ?? 1) - c.r) * Math.min(1, dt * 9); c.setRGB(k, k, k + (1 - k) * .35); } }
    this.cek.forEach((c, i) => { this.yer(c, MERKEZ[i].x, GY + 1, MERKEZ[i].z); c.visible = !sarayda && (!i || this.kay < 150) && !(this.kristal[i]?.can <= 0); c.kristal.rotation.y = t * .8; c.kristal.position.y = 5.2 + Math.sin(t * 1.6) * .25; const teh = this.bomba[1 - i].hal === 'kurulu' || this.kristal[i]?.can < this.kristal[i]?.canMax * .3; c.kristal.scale.setScalar(teh ? 1 + Math.sin(t * 18) * .18 : 1); });
    for (const b of this.bomba) { const k = b.hal === 'tasinan', yap = b.hal === 'yapim'; let o = 1; if (yap) o = this.evre >= 2 ? 1 - b.onarim / this.S.onarim : sik(il / (1 - this.S.bomba / this.toplam), .15, 1); if (menu) o = .8; const y = k ? 2.35 : b.hal === 'hazir' || yap ? .75 + (yap ? 0 : Math.sin(t * 2.5) * .12) : .42; const uc = k && b.tasiyan.ucus, f = uc ? 1.35 : 0; this.yer(b.m, b.x + (uc ? Math.sin(b.tasiyan.yon) * f : 0), b.y + (uc ? .75 : b.uzay ? .8 + Math.sin(t * 2) * .3 : y), b.z + (uc ? Math.cos(b.tasiyan.yon) * f : 0)); b.m.visible = this.mod === 'klasik' && !sarayda && (!b.t || this.kay < 120); if (k) b.m.rotation.set(0, b.tasiyan.yon, 0); else b.m.rotation.set(0, yap ? .4 : t * 1.2, 0); b.m.scale.setScalar(o * (b.hal === 'kurulu' ? 1.35 + Math.sin(t * (22 - b.fitil * 1.4)) * .14 : 1)); const n = b.hal === 'kurulu' ? .8 + Math.sin(t * 14) * .5 : 1; b.m.material.color.setRGB(n + .1, n, n); }
    for (const a of this.alinan) { a.m.visible = a.yok <= 0 && (a.x < ORTA || this.kay < 100); if (!a.m.visible) continue; this.yer(a.m, a.x, a.y + .55 + Math.sin(t * 2.2 + a.x) * .1, a.z); a.m.rotation.y = t * 1.4 + a.x; if (SILAH[a.tur]) a.m.rotation.x = -.5; }
    this.mm.forEach((m, i) => { const q = this.mermi[i]; m.visible = !!q; if (!q) return; this.yer(m, q.x, q.y, q.z); m.material.color.setHex(q.renk); m.scale.set(q.b || .09, q.b || .09, q.b || .7); m.lookAt(m.position.x + q.dx, m.position.y + q.dy, m.position.z + q.dz); });
    this.fm.forEach((m, i) => { const q = this.fuze[i]; m.visible = !!q; if (!q) return; this.yer(m, q.x, q.y, q.z); m.lookAt(m.position.x + q.dx, m.position.y + q.dy, m.position.z + q.dz); });
    const dp = this.patron || this.v.find(v => v.boss && v.hal === 'darbeHazir' && v.can > 0); if (dp) this.darbeH.scale.setScalar(dp.boss ? dp.menzil / 5.5 : 1); this.darbeH.visible = !!(dp && dp.hal === 'darbeHazir' && dp.can > 0); if (this.darbeH.visible) { this.darbeH.position.set(dp.x, Math.max(GY + 1, durakY(dp.x, dp.z)) + .07, dp.z); this.darbeH.material.opacity = .25 + Math.sin(t * 20) * .15; }
    if (sarayda && !menu && Math.random() < dt * 9 && this.par.length < 200) this.par.push({ x: this.oyuncu.x + rast(-9, 9), y: GY + rast(1, 7), z: this.oyuncu.z + rast(-9, 9), vx: 0, vy: 4, vz: 0, t: rast(.6, 1.2), renk: 0xd9ccff, b: .09 }); // havada süzülen ışık tozu
    const mu = this.kristal.find(k => k.muhur && k.can > 0 && (k.t ? this.oyuncu.x > ORTA : this.oyuncu.x <= ORTA)); this.kubbe.position.x = this.gx(MERKEZ[mu?.t || 0].x); this.kubbe.visible = !menu && !sarayda && (this.yapi.kalkan > 0 || !!mu); if (this.kubbe.visible) { this.kubbe.rotation.y = t * .15; this.kubbe.material.opacity = (.07 + (mu ? 2 : this.yapi.kalkan) * .07) * (this.bomba[1].hal === 'kurulu' ? 2 : 1); }
    const M = Oyun.M ??= new THREE.Matrix4(), Q = new THREE.Quaternion(), E_ = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    for (const p of this.par) { p.t -= dt; p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } this.par = this.par.filter(p => p.t > 0); this.pi.count = this.par.length;
    this.par.forEach((p, i) => { const s = p.b * Math.min(1, p.t * 4); this.pi.setMatrixAt(i, M.compose(P.set(this.gx(p.x), p.y, p.z), Q, S.set(s, s, s))); this.pi.setColorAt(i, C.setHex(p.renk)); }); if (this.par.length) { this.pi.instanceMatrix.needsUpdate = true; this.pi.instanceColor.needsUpdate = true; }
    this.di.count = this.hi.count = this.dusen.length; this.dusen.forEach((d, i) => { const k = this.gx(d.x) - d.x; Q.setFromEuler(E_.set(t * 3 + d.d, t * 2, 0)); this.di.setMatrixAt(i, M.compose(P.set(d.x + k, d.y, d.z), Q, S.set(1, 1, 1))); Q.identity(); const s = sik(1.6 - (d.y - d.h) / 30, .5, 1.3); this.hi.setMatrixAt(i, M.compose(P.set(d.x + k, d.h + .08, d.z), Q, S.set(s, 1, s))); }); this.di.instanceMatrix.needsUpdate = this.hi.instanceMatrix.needsUpdate = true;
    this.kameraAdim(dt, menu); this.gok.kizil = (this.gok.kizil || 0) + ((this.kizil && !menu ? this.geceK : 0) - (this.gok.kizil || 0)) * Math.min(1, dt * 2); this.gok.guncelle(this.kamera, menu ? .5 : il, t, menu ? 0 : this.mod === 'hayat' || this.mod === 'gkral' || this.mod === 'karanlik' ? this.geceK : sarayda ? 0 : uzayK(this.oyuncu.x)); this.hayatGorsel(); this.zeminGorsel(dt); this.saklaGorsel(); this.turnuvaGorsel(dt); this.meydanGorsel(dt); this.saranGorsel(dt);
  }
  kameraAdim(dt, menu) {
    if (this.durum === 'kur') return this.kurKamera();
    const c = this.kamera; this.sars = Math.max(0, this.sars - dt * .55);
    if (menu && this.vitrin) { // Atölye önizlemesi: model ekranın sol üçte birinde
      const w = this.vitrin, H = 2.1 * w.boy + (w.boss ? .5 : .2), d = H * 2.5; if (!this.kaide) { this.kaide = new THREE.Mesh(kutular([[0, -.15, 0, 2, .3, 2, 0x4b2f82], [0, -.4, 0, 1.5, .25, 1.5, 0x33205c]]), new THREE.MeshBasicMaterial({ vertexColors: true })); this.sahne.add(this.kaide); } this.kaide.visible = true; this.kaide.position.set(w.x, w.y, w.z); this.kaide.scale.setScalar(Math.max(1, w.boy)); this.oyuncu.model.kok.visible = false;
      if (!w.tut && !w.dur) w.yon += dt * .5; w.model.kok.position.set(w.x, w.y, w.z); w.model.guncelle(w, dt, w.y); if (c.fov !== 30) { c.fov = 30; c.updateProjectionMatrix(); } const s = d * .268 * c.aspect * .62; c.position.set(w.x - d, w.y + H * .52, w.z + s); c.lookAt(w.x, w.y + H * .46, w.z + s); return; }
    if (menu) { const a = Math.sin(this.zaman * .12) * .1, o = this.oyuncu; o.x = 50.6; o.z = 32.6; o.y = GY + 1; o.yon = -1.75; c.position.set(47.4 + a * 2, 16.7 + a * .4, 32.6 + a * 4); c.lookAt(60, 18.6, 27.6); return; }
    const o = this.oyuncu, kx = this.gx(o.x) - o.x, fv = 62 + (o.ucus ? sik((o.hizU - 10) * 1.1, 0, 20) : 0); if (Math.abs(c.fov - fv) > .1) { c.fov += (fv - c.fov) * (1 - Math.exp(-dt * 4)); c.updateProjectionMatrix(); } const sx = -Math.cos(this.yaw) * .55, sz = Math.sin(this.yaw) * .55, hx = o.x + sx, hy = o.y + 1.75 + (o.boy || 0), hz = o.z + sz, cp = Math.cos(this.pitch), d = [-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp];
    let D = .4; const enU = 5.4 + (o.boy || 0) * 2; while (D < enU && !carpar(hx + d[0] * D, hy + d[1] * D - .15, hz + d[2] * D, .18, .3)) D += .15; D = Math.max(.4, D - .15); this.kamUz = D < this.kamUz ? D : this.kamUz + (D - this.kamUz) * (1 - Math.exp(-dt * 6));
    if (o.can > 0) { this.bakY = this.bakY === undefined || Math.abs(this.bakY - hy) > 4 ? hy : this.bakY + (hy - this.bakY) * (1 - Math.exp(-dt * (o.ucus ? 40 : 14))); c.position.set(hx + kx + d[0] * this.kamUz, this.bakY + d[1] * this.kamUz, hz + d[2] * this.kamUz); o.model.kok.visible = this.kamUz > 1 + (o.boy || 0) * 2; }
    if (this.sars > 0) { const s = this.sars * this.sars * .22; c.position.x += rast(-s, s); c.position.y += rast(-s, s); c.position.z += rast(-s, s); }
    c.lookAt(c.position.x - d[0], c.position.y - d[1], c.position.z - d[2]);
  }
}
Object.assign(Oyun.prototype, sarayEkle);
let AG, AM;
