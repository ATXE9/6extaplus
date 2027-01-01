// Saklambaç: köyde eşya kılığına girip saklan ya da saklananları bul.
import * as THREE from '../lib/three.module.min.js';
import { bosYer, durakY, gorur, carpar, MERKEZ } from './dunya.js';
import { kutular } from './karakter.js';
import { kuralBos } from './ozel.js';
import { saat } from './hayat.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v)), sec = l => l[Math.random() * l.length | 0];
const KISI = ['Ada', 'Bulut', 'Ceviz', 'Defne', 'Ege', 'Fidan', 'Gül', 'Hazar', 'Irmak'];
const AYAR = { Kolay: { arayan: 2, hak: 3, bul: .25, islik: 30, gor: .7, hiz: 3.6, ceza: 2, iz: 7, sakli: 5 }, Normal: { arayan: 3, hak: 2, bul: .45, islik: 23, gor: 1, hiz: 4.4, ceza: 4, iz: 11, sakli: 6 }, Zor: { arayan: 4, hak: 2, bul: .65, islik: 17, gor: 1.4, hiz: 5, ceza: 6, iz: 17, sakli: 7 } };
export const KILIK = {
  fici: { ad: 'Fıçı', k: [[0, .5, 0, .8, .96, .62, 0x9a6238], [0, .5, 0, .62, .96, .8, 0x9a6238], [0, .24, 0, .84, .09, .84, 0x55506a], [0, .76, 0, .84, .09, .84, 0x55506a], [0, .97, 0, .56, .06, .56, 0x6e452d]] },
  sandik: { ad: 'Sandık', k: [[0, .42, 0, .9, .84, .9, 0xb07a4a], [0, .06, 0, .96, .12, .96, 0x7d5230], [0, .8, 0, .96, .12, .96, 0x7d5230], [.42, .42, 0, .14, .8, .96, 0x8d6038], [-.42, .42, 0, .14, .8, .96, 0x8d6038]] },
  cali: { ad: 'Çalı', k: [[0, .38, 0, .95, .7, .8, 0x3f6b56], [.12, .74, .06, .6, .36, .6, 0x5f8040], [-.28, .5, .22, .45, .5, .5, 0x4f7a4a], [.3, .48, .42, .1, .1, .06, 0xf2a65a], [-.2, .66, .47, .1, .1, .06, 0xf2a65a]] },
  saman: { ad: 'Saman', k: [[0, .4, 0, 1.05, .8, .8, 0xd9b45c], [.24, .4, 0, .08, .83, .83, 0x9a6238], [-.24, .4, 0, .08, .83, .83, 0x9a6238]] },
  kabak: { ad: 'Kabak', k: [[0, .34, 0, .8, .62, .66, 0xe8812c], [0, .34, 0, .66, .62, .8, 0xd97020], [0, .7, 0, .12, .16, .12, 0x4f7a4a]] },
  kaya: { ad: 'Kaya', k: [[0, .32, 0, .92, .64, .8, 0x77708c], [.14, .62, -.06, .5, .3, .5, 0x8f88a8], [-.32, .22, .24, .42, .42, .42, 0x67607c]] },
};
export const TIP = Object.keys(KILIK); let GEO = null; const geo = t => (GEO ??= Object.fromEntries(TIP.map(k => [k, kutular(KILIK[k].k)])))[t];

export const saklaEkle = {
  saklaOz: () => ({ ad: 'Saklambaç', taban: 'koy', renk: 0, gok: 0, kanat: 0, hedef: 'dayan', liste: [], isaret: [] }),
  saklaBasla() { // turlar, seçilen süre dolana kadar sürer
    this.butce = this.toplam; this.turUz = this.saklaSure(); Object.assign(this, { kuralT: kuralBos(this.kural), turNo: 0, turKaz: 0, puan: 0, esya: [], rol: null, supheli: 0, hak: 1, sakli: 0, sakTop: 0, turT: this.turUz, haz: 0, kilik: null });
    this.kayitYer = { x: MERKEZ[0].x + 4.5, y: 15, z: MERKEZ[0].z + .5 }; this.oyuncu = this.ekle('oyuncu', 0, this.kayitYer.x, this.kayitYer.z, { kanatli: false }); this.oyuncu.silahlar = ['kilic']; this.oyuncu.kos = 1; evreAyar(0); this.saklaSor();
  },
  saklaSure() { return this.butce < 190 ? this.butce : 150; },
  saklaSor() { this.konus(`${this.turNo + 1}. tur`, 'Bu turda ne olmak istersin?', [['Saklan', 'Eşya kılığına gir, süre bitene kadar yakalanma.'], ['Ara', 'Köyde eşya kılığındaki köylüleri bul.']], i => this.saklaTur(i ? 'ara' : 'saklan')); },
  saklaTur(rol) {
    const A = AYAR[this.zor.ad], o = this.oyuncu; this.turNo++; this.rol = rol; this.turUz = this.saklaSure(); this.v = this.v.filter(v => { if (!v.oyuncu) v.model.sil(); return v.oyuncu; }); this.esya = []; Object.assign(this, { turT: this.turUz, haz: rol === 'saklan' ? Math.min(18, this.turUz * .15) : 0, hak: A.hak, supheli: 0, islT: A.islik, tasT: 0, kilik: null, durT: 0, izT: 4, vurE: null, bulunan: 0, kacT: 0, uyS: 0 });
    Object.assign(o, { ...this.kayitYer, vx: 0, vy: 0, vz: 0, savrul: null, can: o.canMax, hizK: 1 }); o.y = Math.max(15, durakY(o.x, o.z)) + .05; this.yaw = o.yon = Math.PI / 2; this.pitch = .22; this.bakY = undefined;
    for (let i = 0; i < 44; i++) { const p = this.saklaYer(1.8); if (p) this.esya.push({ ...p, tip: TIP[i % TIP.length], yon: (Math.random() * 4 | 0) * 1.5708, sal: 0 }); }
    this.sakTop = this.sakli = rol === 'ara' ? Math.min(9, A.sakli + (this.turUz > 110 ? 2 : 0) - (this.turUz < 70 ? 2 : 0)) : 4; for (let i = 0; i < this.sakTop; i++) { const p = this.saklaYer(1.8, 7) || this.saklaYer(1); if (p) this.esya.push({ ...p, tip: sec(TIP), yon: (Math.random() * 4 | 0) * 1.5708, sal: 0, ad: KISI[i], gocT: rast(8, 16) }); else { this.sakTop--; this.sakli--; } }
    evreAyar(rol === 'ara' ? 1 : 0); this.ui.duyuru(rol === 'ara' ? 'Kıpırdayan ya da ıslık çalan eşyayı bul, yaklaşıp Vur' : 'Kılık düğmesine dokun, eşyaların arasına karış', 'iyi', 5);
  },
  saklaYer(ara, enAz = 5) { for (let i = 0; i < 12; i++) { const p = bosYer(0, enAz, 25); if (this.esya.every(e => uz(e, p) >= ara) && !carpar(p.x, p.y + .05, p.z, .45, 1)) return p; } return null; },
  saklaArayanlar() { const A = AYAR[this.zor.ad]; for (let i = 0; i < (this.mod === 'turnuva' ? 7 : A.arayan); i++) { const v = this.ekle('muhafiz', 1, MERKEZ[0].x - 3 + i * 2, MERKEZ[0].z + 3, { no: i, silah: 'pala', ozel: 'a', ara: true, kanatli: false, koruma: Infinity, hal: 'gez', bakT: 0 }); v.yer = null; } cal('alarm'); evreAyar(2); this.ui.duyuru('Arayıcılar geldi! Kıpırdama', 'uyari', 3); },
  saklaGiris(dt) {
    const o = this.oyuncu, A = AYAR[this.zor.ad]; if (this.rol !== 'saklan') { giris.fuzeBas = giris.bombaBas = false; return; } giris.vur = giris.vurBas = false; const yuruyor = Math.hypot(giris.x, giris.y) > .16 || !o.yerde; this.durT = yuruyor ? 0 : this.durT + dt; o.hizK = this.kilik && this.kacT <= 0 ? .78 : 1; this.kacT -= dt;
    if (giris.fuzeBas) { giris.fuzeBas = false; this.kilik = TIP[(TIP.indexOf(this.kilik) + 1) % TIP.length]; this.parla(o.x, o.y + .6, o.z, 0xfff0b0, 14, 4); cal('al'); }
    this.tasT -= dt; if (giris.bombaBas) { giris.bombaBas = false; if (this.tasT > 0) return; this.tasT = 14; const f = [Math.sin(this.yaw), Math.cos(this.yaw)]; let x = o.x, z = o.z; for (let u = 4; u <= 15; u++) { const X = o.x + f[0] * u, Z = o.z + f[1] * u; if (durakY(X, Z) >= 0) { x = X; z = Z; } } const y = durakY(x, z); this.parla(x, y + .3, z, 0xb9b2d0, 18, 5); cal('carpma'); for (const v of this.v) if (v.ara && v.hal !== 'kova' && Math.hypot(v.x - x, v.z - z) < 24) { v.hal = 'ses'; v.yer = { x: x + rast(-1.5, 1.5), z: z + rast(-1.5, 1.5) }; } this.ui.duyuru('Taş attın, sese gidiyorlar', 'iyi', 1.8); } void A;
  },
  aramaBot(v, dt) { // köyü gezer, eşyalara bakar, sese gider, gördüğünü kovalar
    const A = AYAR[this.zor.ad], o = this.oyuncu, D = Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z), hiz = A.hiz * this.kural.dusHiz, on = Math.cos(Math.atan2(o.x - v.x, o.z - v.z) - v.yon) > .25 || D < 2.5, gorur_ = o.can > 0 && D < 17 && on && gorur(v.x, v.y + 1.5, v.z, o.x, o.y + .6, o.z), sabit = this.kilik && this.durT > .35;
    v.goruyor = gorur_ && !sabit; if (gorur_ && this.kacT <= 0) this.supheEk = Math.max(this.supheEk, (sabit ? D < 2 ? .1 : 0 : this.kilik ? .85 * (1.1 - D / 17) : 2.2 * (1.15 - D / 17)) * A.gor);
    if (this.supheli >= 1 && gorur_ && v.hal !== 'kova') { v.hal = 'kova'; v.kayT = 0; cal('ikaz'); this.ui.duyuru('Seni gördü! Kaç', 'uyari', 2); }
    if (v.hal === 'kova') { if (D < 1.7 && this.kacT <= 0) return this.saklaYakala(v); v.kayT = gorur_ && !(sabit && D > 6) ? 0 : v.kayT + dt; if (gorur_ || v.kayT < .8) v.yer = { x: o.x, z: o.z }; if (v.kayT > 3.5) { v.hal = 'gez'; v.yer = null; this.supheli = Math.min(this.supheli, .4); } else this.git(v, v.yer.x, v.yer.z, hiz * 1.12, dt); return this.aramaYon(v, dt); }
    if (v.hal === 'bak') { this.surt(v, 0, 0, dt); const y = v.yer; if (y) v.yon = Math.atan2(y.x - v.x, y.z - v.z); if ((v.bakT -= dt) > 0) return; v.salla = .28; cal('salla', D); if (y?.e) { y.e.sal = .5; if (y.e.ad && Math.random() < (this.mod === 'turnuva' ? .95 : .3)) this.saklaBul(y.e, v); } if (uz(o, y || v) < 1.5 && Math.abs(o.y - v.y) < 2.5 && this.kilik && this.kacT <= 0 && Math.random() < A.bul) return this.saklaYakala(v); v.hal = 'gez'; v.yer = null; return; }
    if (!v.yer) { const l = this.esya.filter(e => uz(e, v) < 18 && uz(e, v) > 2 && e !== v.once), e = sec(l.length ? l : this.esya); if (this.kilik && o.yerde && uz(o, v) < 16 && Math.random() < 1.6 / (l.length + 2)) v.yer = { x: o.x, z: o.z }; else if (e) { v.yer = { x: e.x, z: e.z, e }; v.once = e; } else v.yer = { x: MERKEZ[0].x, z: MERKEZ[0].z }; v.yerT = 0; }
    v.yerT = (v.yerT || 0) + dt; if (uz(v, v.yer) < 1.35 || v.yerT > 12) { if (v.yerT > 12) { v.yer = null; v.hal = 'gez'; return; } v.bakT = v.hal === 'ses' ? 1.8 : this.mod === 'turnuva' ? .6 : 1; v.hal = 'bak'; v.yerT = 0; return; } this.git(v, v.yer.x, v.yer.z, hiz * (v.hal === 'ses' ? .95 : .7), dt); this.aramaYon(v, dt);
  },
  aramaYon(v, dt) { if (Math.hypot(v.vx, v.vz) > .5) { let d = (Math.atan2(v.vx, v.vz) - v.yon) % 6.283; if (d > 3.1416) d -= 6.283; if (d < -3.1416) d += 6.283; v.yon += d * Math.min(1, dt * 8); } },
  saklaYakala(v) {
    const o = this.oyuncu; cal('yandim'); this.sars = .6; this.ui.vuruldu(); this.parla(o.x, o.y + 1, o.z, 0xff7a59, 22, 6); this.supheli = 0; if (--this.hak <= 0) return this.saklaBitti(false);
    this.kacT = 4; for (const q of this.v) if (q.ara) { q.hal = 'gez'; q.yer = null; } v.hal = 'bak'; v.yer = { x: v.x, z: v.z }; v.bakT = 2.5; this.ui.duyuru(`Yakalandın! ${this.hak} hakkın kaldı, 4 saniye kaç`, 'uyari', 3);
  },
  saklaBul(e, kim) { this.esya = this.esya.filter(q => q !== e); if (e.kim) { this.parla(e.x, e.y + .7, e.z, 0xffd23f, 16, 6); cal('dustu', uz(e, this.oyuncu)); return this.turElen(e.kim); } this.sakli--; this.parla(e.x, e.y + .7, e.z, 0xffd23f, 26, 6); const v = this.ekle('biz', 0, e.x, e.z, { y: e.y + .05, no: this.sakli % 5, sabitD: true, kanatli: false, koruma: Infinity }); v.vy = 6; v.omur = 3; cal(kim.oyuncu ? 'seviye' : 'dustu'); if (kim.oyuncu) this.bulunan++; this.ui.duyuru(kim.oyuncu ? `Buldun! ${KILIK[e.tip].ad} ${e.ad} çıktı` : `${e.ad} yakalandı`, kim.oyuncu ? 'bomba' : 'iyi', 2.2); if (kim.oyuncu) this.buldumSeri(); },
  saklaVur() { const e = this.vurE, A = AYAR[this.zor.ad]; if (!e) return; if (e.ad) return this.saklaBul(e, this.oyuncu); this.esya = this.esya.filter(q => q !== e); this.parla(e.x, e.y + .5, e.z, 0xd9b48a, 20, 5); cal('carpma'); this.turT = Math.max(.1, this.turT - A.ceza); this.ui.duyuru(`Bu gerçek ${KILIK[e.tip].ad.toLocaleLowerCase('tr')}! ${A.ceza} saniye gitti`, 'uyari', 1.8); },
  saklaBitti(k) {
    if (this.mod === 'turnuva') return this.turSaklaBitti(k);
    const ara = this.rol === 'ara', gecen = this.turUz - this.turT, p = ara ? this.bulunan * 5 + (k ? Math.ceil(this.turT / 5) : 0) : Math.round(Math.max(0, gecen - 5) / 10) + (k ? 20 : 0); this.puan += p; if (k) this.turKaz++; cal(k ? 'seviye' : 'oldum'); this.butce -= gecen; const son = this.butce < 40; this.turTop = this.turNo; this.kilik = null; this.supheli = 0;
    this.konus(k ? ara ? 'Hepsini buldun!' : 'Seni bulamadılar!' : ara ? 'Süre doldu' : 'Yakalandın', `${ara ? `${this.bulunan}/${this.sakTop} köylü buldun. ` : ''}Bu turdan ${p} puan aldın, toplam ${this.puan}.`, [son ? 'Sonucu gör' : 'Sonraki tur'], () => son ? this.modBitir(this.turKaz * 2 >= this.turTop, 'sakla') : this.saklaSor());
  },
  saklaIsle(dt, vurdu) {
    if (!this.rol) return; const o = this.oyuncu, A = AYAR[this.zor.ad]; if (o.can <= 0) this.kilik = null; for (const e of this.esya) e.sal = Math.max(0, e.sal - dt); for (const v of this.v) if (v.omur && (v.omur -= dt) <= 0) { v.sil = true; this.parla(v.x, v.y + 1, v.z, 0xe4dcff, 10, 4); }
    if (this.haz > 0) { if ((this.haz -= dt) <= 0) this.saklaArayanlar(); this.kalan = Math.max(.01, this.butce - this.turUz + this.turT); return; }
    this.turT = Math.max(0, this.turT - dt); this.kalan = Math.max(.01, this.butce - this.turUz + this.turT); if (this.turT < 30 && !this.uyS && this.turUz > 60) { this.uyS = 1; this.ui.duyuru('Son 30 saniye!', 'uyari', 2); }
    if (this.rol === 'saklan') {
      this.supheli = sik(this.supheli + (this.supheEk > 0 ? this.supheEk : -.22) * dt, 0, 1); this.supheEk = 0;
      if ((this.islT -= dt) <= 0) { this.islT = A.islik; cal('halka'); this.parla(o.x, o.y + 1.3, o.z, 0x8ff6ff, 12, 4); for (const v of this.v.filter(v => v.ara && v.hal !== 'kova' && uz(v, o) < 26).sort((a, b) => uz(a, o) - uz(b, o)).slice(0, 2)) { v.hal = 'ses'; v.yer = { x: o.x + rast(-4, 4), z: o.z + rast(-4, 4) }; v.yerT = 0; } this.ui.duyuru('Islık çaldın! Yakındakiler duydu', 'uyari', 2.2); }
      if (this.turT <= 0) this.saklaBitti(true); return;
    }
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)]; let en = null, m = 3; for (const e of this.esya) { const dx = e.x - o.x, dz = e.z - o.z, D = Math.hypot(dx, dz); if (D > 2.9 || Math.abs(e.y - o.y) > 2) continue; const c = D < .6 ? 1 : (dx * f[0] + dz * f[1]) / D; if (c < .45) continue; const p = D + (1 - c) * 2.5; if (p < m) { m = p; en = e; } } this.vurE = en; if (vurdu) this.saklaVur();
    const S = this.esya.filter(e => e.ad); if ((this.izT -= dt) <= 0 && S.length) { this.izT = A.iz; const e = S.sort((a, b) => uz(a, o) - uz(b, o))[Math.min(S.length - 1, Math.random() < .7 ? 0 : 1)]; e.sal = .9; this.parla(e.x, e.y + 1.2, e.z, 0x8ff6ff, 9, 4); cal('halka', uz(e, o)); }
    for (const e of S) if ((e.gocT -= dt) <= 0) { e.gocT = rast(9, 16); const D = uz(e, o), on = ((e.x - o.x) * f[0] + (e.z - o.z) * f[1]) / (D || 1); if (this.zor.ad !== 'Kolay' && D > 9 && on < .2) { const p = this.saklaYer(1.8); if (p && uz(p, o) > 8) Object.assign(e, p); } } // bakmadığın köylü yer değiştirir
    if (!this.sakli) this.saklaBitti(true); else if (this.turT <= 0) this.saklaBitti(false);
  },
  saklaOldu(e) { if (!e.ara) { e.sil = true; return; } const p = bosYer(0, 3, 10); Object.assign(e, { ...p, can: e.canMax, vx: 0, vy: 0, vz: 0, hal: 'gez', yer: null, ucus: false }); e.model.kok.visible = true; },
  saklaHud(r) {
    const o = this.oyuncu, l = r.hedef, t = `<b>Süre</b> ${saat(this.haz > 0 ? this.haz : this.turT)}`; r.sure = this.haz > 0 ? this.haz : this.turT; r.evre = `Tur ${Math.max(1, this.turNo)}, toplam ${saat(this.kalan)}`; if (!this.rol) { r.yazi = ''; return; }
    if (this.rol === 'saklan') { if (this.haz > 0) { r.evre = 'Saklan! Arayıcılar geliyor'; r.yazi = `<b>Hak</b> ${this.hak}`; return; } r.bar = { ad: this.supheli >= 1 ? 'Kaç!' : 'Şüphe', k: this.supheli }; r.yazi = `${t}<br><b>Islık</b> ${Math.ceil(this.islT)} sn<br><b class="r">Hak</b> ${this.hak}`; for (const v of this.v.filter(v => v.ara).sort((a, b) => uz(a, o) - uz(b, o)).slice(0, 2)) l.push({ x: v.x, y: v.y + 2.6, z: v.z, r: v.hal === 'kova' ? '#ff5a3c' : '#ff6fce', ad: v.hal === 'kova' ? 'Kovalıyor' : 'Arayıcı' }); return; }
    const D = Math.min(40, ...this.esya.filter(e => e.ad).map(e => uz(e, o))); r.bar = { ad: D < 5 ? 'Çok sıcak' : D < 10 ? 'Sıcak' : D < 18 ? 'Ilık' : 'Soğuk', k: sik(1 - D / 30, .04, 1) }; r.yazi = `${t}<br><b>Bulunan</b> ${this.bulunan}/${this.sakTop}`;
  },
  saklaGorsel() {
    const ac = this.alt() === 'sakla' && this.rol && this.durum !== 'menu'; if (!ac) { if (this.esM) for (const k of TIP) this.esM[k].visible = this.kiM.visible = this.esC.visible = false; return; }
    if (!this.esM) { const mt = new THREE.MeshBasicMaterial({ vertexColors: true }); this.esM = {}; for (const k of TIP) { const m = this.esM[k] = new THREE.InstancedMesh(geo(k), mt, 20); m.frustumCulled = false; this.sahne.add(m); } this.kiM = new THREE.Mesh(geo('fici'), mt); this.esC = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 1.05, 1.1)), new THREE.LineBasicMaterial({ color: 0xffffff, fog: false })); this.sahne.add(this.kiM, this.esC); }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), n = {}, t = this.zaman; for (const e of this.esya) { const i = n[e.tip] = (n[e.tip] ?? -1) + 1; if (i >= 20) continue; Q.setFromEuler(E.set(0, e.yon + (e.sal > 0 ? Math.sin(t * 30) * .25 * e.sal : 0), e.sal > 0 ? Math.sin(t * 24) * .16 * e.sal : 0)); this.esM[e.tip].setMatrixAt(i, M.compose(P.set(e.x, e.y, e.z), Q, S)); }
    for (const k of TIP) { const m = this.esM[k]; m.visible = true; m.count = Math.min(20, (n[k] ?? -1) + 1); m.instanceMatrix.needsUpdate = true; }
    const o = this.oyuncu, k = this.kiM; k.visible = !!this.kilik && o.can > 0; if (k.visible) { o.model.kok.visible = false; k.geometry = geo(this.kilik); k.position.set(o.x, o.y + (this.durT > .1 ? 0 : Math.abs(Math.sin(t * 11)) * .16), o.z); k.rotation.y = o.yon; } const v = this.rol === 'ara' && this.vurE; this.esC.visible = !!v; if (v) this.esC.position.set(v.x, v.y + .5, v.z);
  },
};

