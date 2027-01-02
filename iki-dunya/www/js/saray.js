// Hiçhan'ın sarayı: salonlar, 25 muhafız, kapılar. Oyun sınıfına saray bölümünü ekler.
import { modEkle } from './modlar.js';
import { meydanEkle } from './meydan.js';
import { gecebenEkle } from './geceben.js';
import { yarisEkle } from './yaris.js';
import { ozelEkle } from './ozel.js';
import { bossEkle } from './boss.js';
import { hayatEkle } from './hayat.js';
import { kuleEkle } from './bosskule.js';
import { zeminEkle } from './zemin.js';
import { saklaEkle } from './sakla.js';
import { turnuvaEkle } from './turnuva.js';
import { geceEkle } from './gece.js';
import { saranEkle } from './saran.js';
import { SARAY, TAHT, GY, blok, durakY, carpar, sarayMod } from './dunya.js';
import { patronEkle } from './patron.js';
import { cal, evreAyar } from './ses.js';

// Her salonun dalgaları. k: kılıçlı, o: okçu, s: kalkanlı, u: uçan. Toplam 25.
export const DALGA = [['kkkoo'], ['kkos', 'kkos'], ['kkosou', 'kkssou']];
export const TOPLAM = DALGA.flat().join('').length;
const TUR = { k: { silah: 'pala', no: 0, can: 55 }, o: { silah: 'arbalet', no: 1, can: 45 }, s: { silah: 'pala', no: 2, can: 65, kalkan: 60 }, u: { silah: 'arbalet', no: 3, can: 45, havaci: true } };
const SIRA = { Kolay: 1, Normal: 2, Zor: 3 }; // aynı anda saldıran kılıçlı sayısı
const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const sarayEkle = {
  ...patronEkle, ...modEkle, ...yarisEkle, ...ozelEkle, ...bossEkle, ...hayatEkle, ...kuleEkle, ...zeminEkle, ...saklaEkle, ...turnuvaEkle, ...geceEkle, ...meydanEkle, ...gecebenEkle, ...saranEkle,
  alan() { return this.taht ? TAHT : modEkle.alan.call(this) || SARAY[this.salon]; },
  sarayBasla(silahlar) {
    if (!this.mod) this.mod = 'klasik'; this.temizle(); sarayMod(1); this.sarayda = true; this.taht = false; this.patron = null; this.dunya.kur(); this.durum = 'mac'; this.evre = 0; this.kay = 0; this.toplam = this.kalan = 600; this.sars = 0; this.bombalariSifirla();
    this.seviye = 0; this.kaynak = 0; this.kilit = null; this.kilitT = 0; this.sarjor = 3; this.dolum = 0; this.taklaT = 0; this.alT = 0; this.tehdit = 99; this.kamUz = 5.4; this.istat = { indirilen: 0, dusus: 0 }; this.ilkInsa = true;
    this.oyuncu = this.lider = null; const o = this.oyuncu = this.mod === 'lider' ? this.ekle('lider', 0, 6.5, 32.5, { oyuncu: true, can: 100, canMax: 100 }) : this.ekle('oyuncu', 0, 6.5, 32.5); o.silahlar = [...new Set(['kilic', 'arbalet', ...(silahlar || [])])]; o.silah = o.silahlar.includes('balta') ? 'balta' : 'kilic'; o.model.silah(o.silah);
    this.yaw = Math.PI / 2; this.pitch = -.16; this.salon = -1; this.salonAktif = false; this.yenilen = 0; this.salonBas = 0; this.dalga = 0; this.bitis = 0; this.kapiAcik = [true, false, false, false]; this.kapiSil = [];
    evreAyar(0); this.ui.duyuru('Neredeyiz? İleride bir saray var, içeri gir', 'uyari', 4);
  },
  sarayAdim(dt) {
    const o = this.oyuncu; this.oyuncuAdim(dt); this.fuzeAdim(dt); this.yolHak = 3;
    const m = this.v.filter(v => v.muhafiz && v.can > 0).sort((a, b) => uz(a, o) - uz(b, o)); let n = 0; for (const v of m) v.sira = v.silah === 'pala' ? n++ : 0;
    for (const v of this.v) { v.bekle -= dt; v.salla -= dt; v.isabet -= dt; v.koruma -= dt; v.takla -= dt; if (v.can <= 0) { if (v.oyuncu && (v.dogus -= dt) <= 0) this.taht ? this.tahtDon() : this.sarayDon(); } else if (!v.patron) { if (v.muhafiz) this.muhafizAdim(v, dt); this.fizik(v, dt); } }
    this.v = this.v.filter(v => { if (v.sil) v.model.sil(); return !v.sil; }); this.mermiAdim(dt); this.alinanAdim(dt); this.taht ? this.patronIsleyis(dt) : this.sarayIsleyis(m.length, dt);
  },
  sarayIsleyis(sag, dt) {
    const o = this.oyuncu, s = this.salon, n = s + 1;
    if (this.kapiSil.length && (this.kapiT = (this.kapiT || 0) - dt) < 0) { this.kapiT = .05; const [x, y, z] = this.kapiSil.shift(); this.dunya.sil(x, y, z); this.parla(x + .5, y + .5, z + .5, 0xd89a34, 3, 4); if (this.kapiSil.length % 5 === 0) cal('carpma'); }
    if (this.salonAktif) {
      const D = DALGA[s]; if (this.dalga < D.length && sag <= (this.dalga ? 1 : 0)) this.dalgaGetir(s, D[this.dalga++]);
      else if (sag === 0 && this.dalga >= D.length && o.can > 0) {
        this.salonAktif = false; this.salonBas = this.yenilen; o.can = Math.min(o.canMax, o.can + 60); cal('can'); this.kapiAcik[n] = true; const X = SARAY[s].x1; for (let y = GY + 6; y > GY; y--) for (let z = 30; z <= 34; z++) if (blok(X, y, z)) this.kapiSil.push([X, y, z]);
        this.sars = .7; cal('sarsinti'); evreAyar(0); if (n < SARAY.length) this.ui.duyuru('Salon temizlendi, kapı açılıyor', 'iyi', 3); else { this.bitis = 3.2; this.ui.duyuru('25 muhafız yenildi! Taht odası açılıyor', 'bomba', 4); }
      }
    } else if (n < SARAY.length && this.kapiAcik[n] && o.can > 0 && o.x > SARAY[n].x0 + 3 && o.y < GY + 9) { this.salon = n; this.salonAktif = true; this.dalga = 0; evreAyar(n === 2 ? 3 : 2); cal('alarm'); this.ui.duyuru(n === 0 ? 'Muhafızlar! 25 muhafızı da yen' : n === 1 ? 'Kalkanlıların arkasına geç ya da kalkanı kır' : 'Son salon: uçan muhafızlara dikkat', 'uyari', 3.5); }
    if (this.bitis > 0 && (this.bitis -= dt) <= 0) { this.durum = 'son'; this.sonTur = 'saray'; this.ui.sarayBitti(); }
    // savaş sürerken salondan çıkılmaz, kapalı kapıların üstünden aşılmaz
    if (o.can <= 0) return; const a = this.salonAktif ? SARAY[this.salon] : null, son = this.kapiAcik.lastIndexOf(true), ust = (son < SARAY.length ? SARAY[son].x1 : SARAY[SARAY.length - 1].x1) - .6;
    if (o.x > ust) { o.x = ust; o.vx = Math.min(0, o.vx); } if (a && o.x < a.x0 + 1.6) { o.x = a.x0 + 1.6; o.vx = Math.max(0, o.vx); } if (o.x > SARAY[0].x0) { const h = SARAY.find(q => o.x <= q.x1) || SARAY[SARAY.length - 1]; o.z = Math.min(h.z1 - .4, Math.max(h.z0 + 1.4, o.z)); } o.y = Math.min(o.y, GY + 16);
  },
  dalgaGetir(s, d, h = SARAY[s]) {
    const ox = this.oyuncu.x; [...d].forEach((c, i) => {
      const T = TUR[c]; let x, z, k = 0; do { x = h.x0 + 6 + Math.random() * (h.x1 - h.x0 - 8); z = h.z0 + 3 + Math.random() * (h.z1 - h.z0 - 5); } while (++k < 60 && (Math.abs(x - ox) < 7 || durakY(x, z) !== GY + 1 || carpar(x, GY + 1, z, .5, 1.7)));
      const v = this.ekle('muhafiz', 1, x, z, { no: T.no, silah: T.silah, muhafiz: true, havaci: T.havaci, kalkan: T.kalkan || 0, rol: 'muhafiz', kanatli: !!T.havaci, bekle: .8 + i * .2, aci: Math.random() * 6.28 }); v.can = v.canMax = T.can; if (T.havaci) v.y += 5; v.model.kalkan(T.kalkan > 0); this.parla(x, v.y + 1, z, 0xe4dcff, 16, 4, .22);
    });
  },
  muhafizAdim(v, dt) {
    const o = this.oyuncu, A = this.zor; if (!v.havaci) { const h = this.alan(); if (v.y > GY + 5 || v.y < GY - 2) Object.assign(v, { x: (h.x0 + h.x1) / 2 - 3, y: GY + 1.1, z: 32.5, vy: 0, yol: [] }); return this.bot(v, dt); } // duvar ya da sütun üstünde kalan muhafız salona döner
    if (o.can <= 0) { v.vx = v.vz = 0; v.vy = 0; v.ucus = true; return; }
    const h = this.alan(); v.ucus = true; v.yerde = false; v.aci += dt * .55; const R = 8.5, x = Math.min(h.x1 - 2, Math.max(h.x0 + 2, o.x + Math.cos(v.aci) * R)), z = Math.min(h.z1 - 2, Math.max(h.z0 + 2, o.z + Math.sin(v.aci) * R)), y = GY + 6 + Math.sin(v.aci * 2.3) * 1.5, a = 1 - Math.exp(-dt * 2.5), S = A.hiz * 1.5, dx = x - v.x, dy = y - v.y, dz = z - v.z, D = Math.hypot(dx, dy, dz) || 1, q = Math.min(S, D * 2);
    v.vx += (dx / D * q - v.vx) * a; v.vy += (dy / D * q - v.vy) * a; v.vz += (dz / D * q - v.vz) * a; v.dusman = o; v.is = ['uc']; this.botSaldir(v, o, A, dt);
  },
  muhafizDusun(v) { // sırası gelen saldırır, ötekiler çevrede bekler
    const o = this.oyuncu; v.dusman = null; if (o.can <= 0) return ['dur']; if (v.silah !== 'pala' || v.sira < SIRA[this.zor.ad] || uz(v, o) < 2.4) { v.dusman = o; return ['savas', o]; }
    const a = Math.atan2(v.z - o.z, v.x - o.x) + .35, h = this.alan(); return ['git', Math.min(h.x1 - 2, Math.max(h.x0 + 2, o.x + Math.cos(a) * 6.5)), Math.min(h.z1 - 2, Math.max(h.z0 + 2, o.z + Math.sin(a) * 6.5))];
  },
  muhafizOldu(e) { e.sil = true; this.yenilen++; if (Math.random() < .4) { this.koyAlinan('can', e.x, e.z); this.alinan[this.alinan.length - 1].tek = true; } },
  sarayDon() { // düşen oyuncu bulunduğu salonun kapısından yeniden dener
    const o = this.oyuncu; for (const v of this.v) if (v.muhafiz) v.sil = true; this.mermi = []; this.fuze = []; if (this.salonAktif) { this.salon--; this.salonAktif = false; } this.yenilen = this.salonBas; this.dalga = 0;
    const n = this.salon + 1; Object.assign(o, { x: n < 1 ? 6.5 : SARAY[Math.min(n, 2)].x0 - 4, z: 32.5, y: GY + 1.1, vx: 0, vy: 0, vz: 0, can: o.canMax, koruma: 2.5, savrul: null, ucus: false }); o.model.kok.visible = true; this.yaw = Math.PI / 2; this.pitch = .1; evreAyar(0); this.ui.duyuru('Yeniden kalk! Salonun başındasın', 'iyi', 2.5);
  },
};
