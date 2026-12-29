// Taht odası: imparator Hiçhan ile son savaş. Üç aşama: parçalar, çekim, gökyüzü.
import { TAHT, GY, durakY, carpar } from './dunya.js';
import { cal, evreAyar } from './ses.js';

const AY = { Kolay: { can: 800, hasar: .6, ara: 1.5 }, Normal: { can: 1150, hasar: .85, ara: 1.05 }, Zor: { can: 1800, hasar: 1.45, ara: .6 } };
const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), sik = (v, a, b) => Math.max(a, Math.min(b, v)), rast = (a, b) => a + Math.random() * (b - a);
const DARBE = 5.5;

export const patronEkle = {
  tahtBasla(silahlar) {
    if (!this.sarayda || silahlar) this.sarayBasla(silahlar || this.oyuncu.silahlar); else for (const v of this.v) if (v.muhafiz) v.sil = true;
    this.taht = true; this.durum = 'mac'; this.salonAktif = false; this.bitis = 0; this.kapiSil = []; this.mermi = []; this.fuze = []; this.dusen = [];
    this.pAlan = null; this.patronKur(130.5, 32.5, 1); this.oyuncu.can = this.oyuncu.canMax; this.tahtYer(); evreAyar(3); cal('alarm'); this.ui.duyuru('Hiçhan: Senin evrenin de artık benim!', 'uyari', 3.5);
  },
  patronKur(x, z, k) { const A = this.pAy = AY[this.zor.ad], c = A.can * k; this.patron = this.ekle('imparator', 1, x, z, { patron: true, kanatli: false, silah: 'pala' }); this.bitis = 0; return Object.assign(this.patron, { can: c, canMax: c, faz: 1, hal: 'dur', ht: 2.6, sayi: 0 }); },
  tahtYer() { const o = this.oyuncu; Object.assign(o, { x: 110.5, z: 32.5, y: GY + 1.1, vx: 0, vy: 0, vz: 0, koruma: 2.5, savrul: null, ucus: false }); o.model.kok.visible = true; this.yaw = Math.PI / 2; this.pitch = .05; },
  tahtDon() { // düşünce bulunulan aşamanın başından devam
    const p = this.patron, o = this.oyuncu; for (const v of this.v) if (v.muhafiz) v.sil = true; this.mermi = []; this.fuze = []; this.dusen = []; p.can = p.canMax * [1, .66, .33][p.faz - 1]; p.hal = 'dur'; p.ht = 2.4; p.sayi = 0; p.x = 130.5; p.z = 32.5; o.can = o.canMax; this.tahtYer(); this.ui.duyuru(`${p.faz}. aşamadan devam. Kalk!`, 'iyi', 2.5);
  },
  patronIsleyis(dt) {
    const p = this.patron, o = this.oyuncu; this.dusenAdim(dt); if (!p) return;
    if (p.can <= 0) { // yenilgi: diz çöker, parçalanması zafer videosunda
      if ((this.bitis -= dt) > 0) { p.y += (Math.max(GY + 1, durakY(p.x, p.z)) - p.y) * (1 - Math.exp(-dt * 4)); if (Math.random() < dt * 20) this.parla(p.x, p.y + 2, p.z, 0xe4dcff, 1, 4, .2); } else this.patronBitti(); return; }
    const L = this.pAlan || { x0: 112, x1: 135, z0: 21, z1: 44 }, dost = this.v.find(v => v.dost && v.can > 0);
    if (this.taht && o.can > 0) { o.x = sik(o.x, TAHT.x0 + 1.6, TAHT.x1 - 1.6); o.z = sik(o.z, TAHT.z0 + 1.6, TAHT.z1 - .6); o.y = Math.min(o.y, GY + 15); }
    const f = p.can > p.canMax * .66 ? 1 : p.can > p.canMax * .33 ? 2 : 3; if (f > p.faz) { p.faz = f; p.hal = 'dur'; p.ht = 2; p.sayi = 0; p.koruma = 2; this.sars = 1; cal('patla'); this.parla(p.x, p.y + 2, p.z, 0xe4dcff, 40, 9, .3); this.ui.duyuru(f === 2 ? 'Hiçhan parçaları çekiyor! Uzaklaş, yerdeki işaretlerden kaç' : 'Hiçhan havalandı! Uç ya da arbalet kullan', 'uyari', 3.5); this.taht ? this.dalgaGetir(0, f === 2 ? 'kko' : 'ko', TAHT) : this.gelen.push(...(f === 2 ? 'kko' : 'ko')); }
    p.ht -= dt; const D = uz(p, o), yer = Math.max(GY + 1, durakY(p.x, p.z)) + .35, hedefY = p.faz === 3 && p.hal !== 'yorgun' ? GY + 7.5 + Math.sin(this.zaman * 1.3) : yer + Math.sin(this.zaman * 2) * .12; p.y += (hedefY - p.y) * (1 - Math.exp(-dt * 2.6));
    if (p.hal !== 'yorgun' && o.can > 0) { const h = Math.atan2(o.x - p.x, o.z - p.z); let d = (h - p.yon) % 6.283; if (d > 3.1416) d -= 6.283; if (d < -3.1416) d += 6.283; p.yon += d * (1 - Math.exp(-dt * 4)); }
    let hx = 0, hz = 0; if (p.hal === 'dur' && o.can > 0) { const g = p.faz === 3 ? 9 : 3.4, S = (p.faz === 3 ? 4.6 : 2.7) * (D > g ? 1 : D < g - 1.5 ? -.5 : 0); hx = (o.x - p.x) / (D || 1) * S; hz = (o.z - p.z) / (D || 1) * S; }
    p.vx += (hx - p.vx) * Math.min(1, dt * 3); p.vz += (hz - p.vz) * Math.min(1, dt * 3); p.x = sik(p.x + p.vx * dt, L.x0, L.x1); p.z = sik(p.z + p.vz * dt, L.z0, L.z1);
    if (p.hal === 'cek' && o.can > 0 && D > 2.5) { const s = 3 * dt, x = o.x + (p.x - o.x) / D * s, z = o.z + (p.z - o.z) / D * s; if (!carpar(x, o.y + .05, z, .3, 1.7)) { o.x = x; o.z = z; } if (Math.random() < dt * 60) this.par.push({ x: p.x + rast(-9, 9), y: p.y + rast(1, 7), z: p.z + rast(-9, 9), vx: 0, vy: 2, vz: 0, t: .6, renk: 0xcdb8ff, b: .2 }); }
    if (p.hal === 'firlat') { p.at -= dt; if (p.at <= 0 && p.kalan > 0 && o.can > 0) { p.at = .24; p.kalan--; this.parcaAt(p, dost && Math.random() < .35 ? dost : o); } }
    if (p.hal === 'yagmur' || p.hal === 'cek') { p.at -= dt; if (p.at <= 0 && this.dusen.length < 14) { p.at = p.hal === 'cek' ? .34 : .2; const y = Math.random() < .45, x = sik(y ? o.x : o.x + rast(-9, 9), L.x0 - 3, L.x1 + 1), z = sik(y ? o.z : o.z + rast(-9, 9), L.z0 - 6, L.z1 + 5), h = durakY(x, z); if (h >= 0 && h < GY + 5) this.dusen.push({ x, z, y: h + 17, h, d: Math.random() * 6 }); } }
    if (p.ht > 0) return;
    const bas = (h, t, o2) => { p.hal = h; p.ht = t; Object.assign(p, { at: .5 }, o2); }, H = this.pAy.hasar;
    if (p.hal === 'darbeHazir') { cal('patla', D); this.sars = .7; this.parla(p.x, p.y + .3, p.z, 0xe4dcff, 40, 9, .28); if (D < DARBE && o.y < p.y + 2.2 && o.can > 0) { this.hasar(o, 30 * H, p); o.savrul = [(o.x - p.x) / (D || 1) * 7, (o.z - p.z) / (D || 1) * 7]; } return bas('dur', this.pAy.ara); }
    if (p.hal === 'halka') { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; this.parcaAt(p, { x: p.x + Math.cos(a) * 9, y: o.y, z: p.z + Math.sin(a) * 9, vx: 0, vz: 0 }, 11); } cal('kristal'); return bas('dur', this.pAy.ara); }
    if (p.hal === 'fuze') { if (o.can > 0) { this.fuzeAt(p, o); } return bas('dur', this.pAy.ara * 1.3); }
    if (p.hal !== 'dur') return bas('dur', this.pAy.ara * (p.hal === 'yorgun' ? .6 : 1));
    if (o.can <= 0) { p.ht = .5; return; }
    if (++p.sayi % (p.faz === 3 ? 4 : 5) === 0) { this.ui.duyuru('Yoruldu! Şimdi vur', 'iyi', 2.2); cal('cozuldu'); return bas('yorgun', p.faz === 3 ? 6 : 3.2); }
    if (D < DARBE - .8 && p.faz < 3) { cal('ikaz'); return bas('darbeHazir', p.faz === 1 ? 1.05 : .9); }
    const r = Math.random(); if (p.faz === 1) return bas('firlat', 2.1, { kalan: 5 }); if (p.faz === 2) return r < .5 ? bas('cek', 3.4) : r < .8 ? bas('firlat', 2.4, { kalan: 7 }) : bas('halka', .9);
    return r < .35 ? bas('yagmur', 2.6) : r < .65 ? bas('firlat', 2.4, { kalan: 8 }) : r < .85 ? bas('halka', .9) : bas('fuze', .9);
  },
  parcaAt(p, h, hiz = 17) { if (this.mermi.length >= 36) return; const x = p.x, y = p.y + 2.3, z = p.z, t = Math.hypot(h.x - x, h.z - z) / hiz * .55, dx = h.x + h.vx * t - x, dy = h.y + 1 - y, dz = h.z + h.vz * t - z, L = Math.hypot(dx, dy, dz) || 1; this.mermi.push({ x: x + dx / L, y, z: z + dz / L, dx: dx / L * hiz, dy: dy / L * hiz, dz: dz / L * hiz, t: 2.6, takim: 1, hasar: 13 * this.pAy.hasar, v: p, b: .42, renk: [0xd9a6ee, 0x8aa2f0, 0xe9e2ff, 0xb98adf, 0xffc24a][Math.random() * 5 | 0] }); cal('salla', uz(p, h)); },
  patronOldu(p) { p.can = 0; p.hal = 'yorgun'; this.bitis = 2; this.mermi = []; this.fuze = []; this.dusen = []; for (const v of this.v) if (v.muhafiz) { v.sil = true; this.parla(v.x, v.y + 1, v.z, 0xe4dcff, 10, 5); } this.oyuncu.koruma = 99; cal('patla'); this.sars = 1.3; evreAyar(0); this.ui.duyuru('Hiçhan yenildi! Evrenler özgür', 'bomba', 4); },
};
export { DARBE };
