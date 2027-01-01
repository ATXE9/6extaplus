// Mini oyun: Halka Yarışı. Kanatlarla sıradaki halkadan geç, seri yap, üç rakibi geride bırak.
import * as THREE from '../lib/three.module.min.js';
import { PARKUR, GY, sarayMod, durakY } from './dunya.js';
import { OYUNCU, UCUS } from './ayarlar.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';

const N = PARKUR.length, YC = { Kolay: { r: 4.4, hiz: 13, kay: .4 }, Normal: { r: 3.6, hiz: 16, kay: .7 }, Zor: { r: 2.9, hiz: 18.5, kay: 1 } }, sik = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (i, n) => ((i % n) + n) % n;
export const yarisEkle = {
  // i: baştan beri sayılan halka numarası. Her turda halkalar küçülür ve kaymaya başlar.
  halkaYer(i) {
    const K = this.halkaP || PARKUR, N = K.length, p = K[mod(i, N)], q = K[mod(i + 1, N)], b = K[mod(i - 1, N)], tur = Math.floor(i / N), A = this.yA, nx = q[0] - b[0], nz = q[2] - b[2], L = Math.hypot(nx, nz) || 1, s = p[3] ? 0 : Math.min(2.4, tur * A.kay), f = this.zaman * .9 + i * 1.7;
    return { x: p[0] - nz / L * Math.sin(f) * s, y: p[1] + Math.cos(f * .8) * s * .5, z: p[2] + nx / L * Math.sin(f) * s, nx: nx / L, nz: nz / L, r: Math.max(2.3, A.r - tur * .15), altin: i % 6 === 5 };
  },
  halkaBasla() {
    sarayMod(4); this.halkaP = null; this.sarayda = true; this.dunya.kur(); this.yA = YC[this.zor.ad]; for (const h of this.halka) h.t = 1e9; const [x, , z] = PARKUR[N - 1];
    const o = this.oyuncu = this.ekle('oyuncu', 0, 12.5, 32.5, { can: OYUNCU.can }); o.silahlar = ['kilic']; this.yaw = Math.PI / 2; this.pitch = .1;
    this.yaris = { i: 0, puan: 0, seri: 0, enSeri: 0, gecilen: 0, kacan: 0, geri: 3.2, son: 4, bekle: 0, yerde: 0, d: null, turbo: 0 };
    this.rakipler = ['lider', 'biz', 'rakip'].map((t, k) => { const v = this.ekle(t, 0, 12.5, [29.5, 35.5, 26.5][k], { no: k + 1, yarisci: true, oyuncu: false, ad: ['Başkan', 'Köylü', 'Çayırlı'][k], yol2: 0, hizK2: [1.06, .97, .88][k], ofs: [1.1, -1.1, 0][k] }); return v; });
    if (!this.yh) this.yh = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .1, 4, 12).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false, transparent: true })); m.visible = false; this.sahne.add(m); return m; });
    evreAyar(1); this.ui.duyuru('En çok halkadan geçen kazanır. Hızlan basılıyken hızlanırsın', 'iyi', 3);
  },
  yarisYer() { // son geçilen halkadan havada yeniden başlat
    const Y = this.yaris, o = this.oyuncu, a = Y.i ? this.halkaYer(Y.i - 1) : { x: 14, y: 26, z: 32 }, b = this.halkaYer(Y.i); Object.assign(o, { x: a.x, y: a.y - .8, z: a.z, vx: 0, vy: 0, vz: 0, savrul: null, ucus: true, yerde: false, hizU: 15, kalk: 0, can: o.canMax }); o.model.kok.visible = true;
    this.yaw = Math.atan2(b.x - o.x, b.z - o.z); this.pitch = .16 - Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)); Y.d = null; Y.bekle = Y.yerde = Y.turbo = 0; Y.seri = 0;
  },
  yarisSira() { const b = this.yaris.gecilen; return 1 + this.rakipler.filter(v => Math.floor(v.yol2) > b).length; /* sıra, geçilen halka sayısına göre */ },
  halkaIsle(dt) {
    const Y = this.yaris, o = this.oyuncu; giris.vur = giris.vurBas = giris.fuzeBas = giris.bombaBas = false;
    if (Y.geri > 0) { Y.geri -= dt; o.x = 12.5; o.z = 32.5; o.vx = o.vz = 0; const s = Math.ceil(Y.geri); if (s < Y.son && s > 0 && s < 4) { Y.son = s; cal('ikaz'); this.ui.duyuru(String(s), 'bomba', .8); } if (Y.geri <= 0) { cal('kilit'); this.ui.duyuru('Uç!', 'bomba', 1.2); o.y += .3; this.kanatAc(o, [1, 0]); o.hizU = 18; this.yaw = Math.PI / 2; this.pitch = 0; for (const v of this.rakipler) { v.ucus = true; v.yerde = false; } } return; }
    for (const v of this.rakipler) this.yarisciAdim(v, dt); if (Y.turbo > 0) { Y.turbo -= dt; o.hizU = Math.min(UCUS.enCok, o.hizU + 14 * dt); if (Math.random() < dt * 30 && this.par.length < 200) this.par.push({ x: o.x, y: o.y + .8, z: o.z, vx: 0, vy: 1, vz: 0, t: .5, renk: Math.random() < .5 ? 0xffd23f : 0xff7a2a, b: .18 }); }
    if ((this.kalan -= dt) <= 0) { this.kalan = 0; this.sira = this.yarisSira(); return this.modBitir(this.sira === 1, 'halka'); }
    const s = Math.ceil(this.kalan); if (s === 10 && Y.on !== 10) { Y.on = 10; this.ui.duyuru('Son 10 saniye!', 'uyari', 1.6); }
    if (!o.ucus) Y.yerde += dt; else Y.yerde = 0; Y.bekle += dt; if (o.y < 3 || Y.yerde > 1.2 || o.can <= 0 || Y.bekle > 14) { this.ui.duyuru('Düştün! Son halkadan devam', 'uyari', 1.6); cal('dustu'); return this.yarisYer(); }
    const h = this.halkaYer(Y.i), dx = o.x - h.x, dy = o.y + .8 - h.y, dz = o.z - h.z, d = dx * h.nx + dz * h.nz, yan = dx * -h.nz + dz * h.nx, R = Math.hypot(yan, dy);
    if (Y.d !== null && Y.d < 0 && d >= 0 && R < 22) {
      Y.i++; Y.bekle = 0; Y.d = null; if (R < h.r + .3) {
        Y.gecilen++; Y.seri++; Y.enSeri = Math.max(Y.enSeri, Y.seri); const k = Math.min(5, 1 + (Y.seri / 5 | 0)), tam = R < 1.1, p = ((h.altin ? 30 : 10) + (tam ? 5 : 0)) * k * (Y.turbo > 0 ? 2 : 1); Y.puan += p; o.hizU = Math.min(UCUS.enCok, o.hizU + (h.altin ? 14 : 6)); cal(h.altin ? 'seviye' : 'halka'); this.parla(h.x, h.y, h.z, h.altin ? 0xffd23f : 0x8ff6ff, h.altin ? 26 : 14, 7);
        if (Y.seri % 10 === 0) { Y.turbo = 7; cal('seri6'); this.ui.duyuru(`${Y.seri} halka üst üste! Turbo, puanlar iki kat`, 'bomba', 2); } else if (Y.i % N === 0) { this.ui.duyuru(`${Y.i / N + 1}. tur! Halkalar küçülüyor ve kayıyor`, 'bomba', 2.4); } else if (Y.seri % 5 === 0 && k <= 5 && Y.seri <= 20) this.ui.duyuru(`${Y.seri} halka üst üste! Puan x${k}`, 'iyi', 1.5); else if (tam || h.altin) this.ui.duyuru(h.altin ? `Altın halka! +${p}` : `Tam ortadan! +${p}`, 'iyi', .9);
      } else { Y.kacan++; Y.seri = 0; Y.turbo = 0; cal('carpma'); this.ui.duyuru('Halkayı kaçırdın', 'uyari', 1); if (Y.i % N === 0) this.ui.duyuru(`${Y.i / N + 1}. tur`, 'bomba', 1.6); }
    } else Y.d = d;
  },
  yarisciAdim(v, dt) { // rakip: halkalar arasında yumuşak bir eğri üstünde uçar
    const V = this.yA.hiz * v.hizK2 * (1 + .1 * Math.sin(this.zaman * .5 + v.ofs * 3)); const i = Math.floor(v.yol2), f = v.yol2 - i, P = k => k < 0 && !this.halkaP ? { x: 12.5, y: 22, z: 32.5 } : this.halkaYer(k), a = P(i - 2), b = P(i - 1), c = P(i), d = P(i + 1), L = Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z) || 1; v.yol2 += V * dt / L;
    const e = k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f), x = e('x') + v.ofs * c.nz, y = e('y') - .8 + v.ofs * .4, z = e('z') - v.ofs * c.nx, g = Math.min(1, dt * 6);
    v.vx = (x - v.x) * 6; v.vy = (y - v.y) * 6; v.vz = (z - v.z) * 6; v.x += (x - v.x) * g; v.y += (y - v.y) * g; v.z += (z - v.z) * g; v.yon = Math.atan2(v.vx, v.vz); v.hizU = V; v.ucus = true; if (!v.kal && Math.random() < dt * 14 && this.par.length < 200) this.par.push({ x: v.x, y: v.y + .8, z: v.z, vx: 0, vy: 1, vz: 0, t: .5, renk: [0xff6fce, 0x7fe08a, 0xb85ae0][this.rakipler.indexOf(v)], b: .14 });
  },
  yarisGorsel() {
    if (!this.yh) return; const a = this.mod === 'halka' && this.durum !== 'menu' && this.yaris; this.yh.forEach((m, k) => { m.visible = !!a; if (!a) return; const h = this.halkaYer(this.yaris.i + k); m.position.set(h.x, h.y, h.z); m.rotation.y = Math.atan2(-h.nz, h.nx); m.scale.setScalar(h.r * (k ? 1 : 1 + Math.sin(this.zaman * 5) * .04)); m.material.color.setHex(h.altin ? 0xffd23f : k ? 0x6fd8f0 : 0xff9a3c); m.material.opacity = [1, .75, .5, .3][k]; });
  },
  yarisHud(r) {
    const Y = this.yaris, h = this.halkaYer(Y.i), k = Math.min(5, 1 + (Y.seri / 5 | 0)); r.evre = `${Math.floor(Y.i / N) + 1}. tur, ${this.yarisSira()}. sıradasın`; r.yazi = `<b>${Y.puan}</b> puan${k > 1 ? ` x${k}` : ''}<br>Seri ${Y.seri}`; r.hedef.push({ x: h.x, y: h.y, z: h.z, r: h.altin ? '#ffd23f' : '#ff9a3c', ad: h.altin ? 'Altın' : 'Halka' }); return r;
  },
};
