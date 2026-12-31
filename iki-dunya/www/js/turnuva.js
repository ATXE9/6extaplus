// Büyük Turnuva: 30'ar kişilik iki takım, her tur başka bir mini oyun. Elenenler çıkar, hayatta kalan son kişi birinci olur.
import * as THREE from '../lib/three.module.min.js';
import { GY, ZEMIN, blok, durakY } from './dunya.js';
import { kalabalikGeo, bombaGeo, kutular } from './karakter.js';
import { kuralBos } from './ozel.js';
import { cal, evreAyar } from './ses.js';
import { TIP } from './sakla.js';
import { EFENDI } from './bosskule.js';

const rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v)), sec = l => l[Math.random() * l.length | 0], karistir = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), O = 32, TEPE = GY + 1.05; // O: arenaların ortası
const TURSAY = { 1: 2, 2: 3, 3: 4, 5: 6, 10: 10, 15: 14, 20: 18 };
export const TAKIMAD = ['Bizim Dünya', 'Öbür Dünya'];
const AD = ['Çakıl', 'Fındık', 'Zıpzıp', 'Boncuk', 'Tırtıl', 'Kıvılcım', 'Pıtır', 'Ceviz', 'Karamel', 'Şimşek', 'Badem', 'Poyraz', 'Tosbağa', 'Lokum', 'Minik', 'Kaplan', 'Zeytin', 'Bıdık', 'Fırtına', 'Kurabiye', 'Çekirge', 'Pamuk', 'Roket', 'Turşu', 'Kirpi', 'Limon', 'Yumak', 'Serçe', 'Gofret', 'Paytak', 'Sincap', 'Biber', 'Topaç', 'Yıldız', 'Köpük', 'Marul', 'Atmaca', 'Pusula', 'Simit', 'Bulut', 'Kestane', 'Ufaklık', 'Dinamit', 'Leblebi', 'Tilki', 'Meltem', 'Kaktüs', 'Düğme', 'Çilek', 'Panda', 'Nohut', 'Volkan', 'Mısır', 'Kartal', 'Vişne', 'Gümüş', 'Patik', 'Zıpkın', 'Ayaz'];
const ZOR = { Kolay: { hiz: 4.2, tepki: .5, atla: .78, it: .35, ucus: 13, can: 3 }, Normal: { hiz: 4.8, tepki: .34, atla: .86, it: .6, ucus: 15, can: 2 }, Zor: { hiz: 5.3, tepki: .2, atla: .92, it: .85, ucus: 17, can: 2 } };
const HALKALAR = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return [36 - Math.cos(a) * 26, 25 + Math.sin(a * 3) * 3.5, 32 + Math.sin(a) * 42]; });
const disk = (r, o = {}) => ({ taban: 'disk', r, duvar: 0, tema: 0, gok: 2, ...o });

// Her oyun: harita, nasıl oynandığı, kurulum, adım ve botun aklı
export const OYUN = {
  zemin: { ad: 'Zemin Çöküyor', yazi: 'Bastığın blok düşer. Hiç durma, en alttan düşen elenir.', dk: 80, son: 1,
    oz: () => ({ taban: 'zemin', r: 22, genis: 1, kat: 4, tema: Math.random() * 3 | 0, gok: 3 }), y: ZEMIN[0] + 1.05, r: 19,
    kur(g) { g.catlakKur(); for (const v of g.v) { v.zem = !v.oyuncu; v.karT = rast(0, .3); v.itT = rast(2, 5); } },
    isle(g, dt) { g.zeminCok(dt, 1 - g.turT / g.turUz); } },
  itis: { ad: 'İtiş Kakış', yazi: 'Vur düğmesiyle rakipleri kenardan aşağı it. Arena giderek küçülür.', dk: 70, son: 1,
    oz: () => disk(18, { tema: 4, gok: 0, ince: 1 }), r: 15,
    kur(g) { g.catlakKur(); g.daR = 18; g.daT = 6; },
    isle(g, dt) { if ((g.daT -= dt) <= 0 && g.daR > 0) { g.daR--; g.daT = g.turUz * .8 / 18; for (let x = 8; x < 57; x++) for (let z = 8; z < 57; z++) if (blok(x, GY, z) && Math.hypot(x - 32, z - 32) >= g.daR) g.catlat(x, GY, z, 1.3); } g.catlakAdim(dt); },
    bot(g, v, dt, A) {
      const R = Math.max(1.5, g.daR), M = Math.hypot(v.x - O, v.z - O); if ((v.karT -= dt) <= 0) { v.karT = A.tepki * rast(.6, 1.3); const e = g.yakinT(v, 99); if (M > R - 2.6 || !e) v.aci = Math.atan2(O - v.x, O - v.z) + rast(-.4, .4); else { const E = Math.hypot(e.x - O, e.z - O) || 1; v.aci = Math.atan2(e.x + (O - e.x) / E * 1.2 - v.x, e.z + (O - e.z) / E * 1.2 - v.z) + rast(-.3, .3); } }
      g.kosT(v, A.hiz, dt); g.botIt(v, dt, A);
    } },
  bomba: { ad: 'Sıcak Bomba', yazi: 'Bomba sendeyse birine değ ve ona geçir. Fitil bitince bombası olan elenir.', dk: 80, son: 1,
    oz: () => disk(20, { duvar: 1, engel: 1, tema: 0 }), r: 17,
    kur(g) { g.dalgaB = 0; g.bombaDagit(); },
    isle(g, dt) {
      for (const v of g.v) { v.bagT = (v.bagT || 0) - dt; v.verT = (v.verT || 0) - dt; }
      for (const c of g.v) if (c.bomb && c.verT <= 0) { const e = g.v.find(e => e.tk && !e.bomb && e.bagT <= 0 && Math.abs(e.y - c.y) < 1.6 && uz(e, c) < 1.15); if (e) g.bombaVer(c, e); }
      const n = Math.ceil(g.fitT); g.fitT -= dt; if (g.fitT > 0 && Math.ceil(g.fitT) < n && n <= 5) cal('tik'); if (g.fitT > 0) return;
      cal('patla'); g.sars = 1; for (const c of g.v.filter(v => v.bomb)) { g.parla(c.x, c.y + 1, c.z, 0xff7a2a, 12, 8, .28); g.turElen(c.tk); if (g.turSon) return; } g.bombaDagit();
    },
    bot(g, v, dt, A) {
      if ((v.karT -= dt) <= 0 || v.engel) { v.karT = A.tepki * rast(.7, 1.4); if (v.bomb) { const e = g.yakinT(v, 99, e => !e.bomb && e.bagT <= 0); if (e) v.aci = Math.atan2(e.x - v.x, e.z - v.z) + (v.engel ? rast(-1.4, 1.4) : 0); } else { const e = g.yakinT(v, 8, e => e.bomb); v.aci = e && !v.engel ? Math.atan2(v.x - e.x, v.z - e.z) + rast(-.7, .7) : v.aci + rast(-.8, .8) * (v.engel ? 3 : 1); } }
      g.kosT(v, A.hiz * (v.bomb ? 1.14 : g.fitT < 6 ? 1 : .75), dt);
    } },
  kristal: { ad: 'Kristal Kapma', yazi: 'Takım oyunu. Kristal topla, Vur\'la rakibinkini kap. Kaybeden takımda en az toplayanlar elenir.', dk: 45, takim: 1,
    oz: () => disk(22, { duvar: 1, engel: 1, tema: 1, gok: 3 }), r: 19,
    kur(g) { g.tp = [0, 0]; for (const v of g.v) v.ks = 0; g.krs = Array.from({ length: 18 }, () => g.kristalYer({ t: 0 })); },
    isle(g, dt) { for (const k of g.krs) { if (k.t > 0) { k.t -= dt; continue; } const e = g.v.find(e => e.tk && uz(e, k) < 1.15 && e.y < k.y + 2); if (!e) continue; e.ks++; g.tp[e.tk.grup]++; if (e.oyuncu) cal('al'); g.parla(k.x, k.y + .6, k.z, 0x8ff6ff, e.oyuncu ? 10 : 3, 4); g.kristalYer(k); } },
    bitti(g) { const kay = g.tp[0] === g.tp[1] ? (Math.random() * 2 | 0) : g.tp[0] < g.tp[1] ? 0 : 1; g.kaybeden = kay; const l = g.sag().sort((a, b) => (b.grup === kay) - (a.grup === kay) || a.v.ks - b.v.ks || !!a.ben - !!b.ben); for (const t of l.slice(0, l.length - g.hedef)) { g.turElen(t); if (g.turSon) return; } },
    bot(g, v, dt, A) {
      if (!v.kh || v.kh.t > 0 || (v.karT -= dt) <= 0) { v.karT = rast(1.5, 3); let m = 1e9; for (const k of g.krs) if (k.t <= 0) { const d = uz(k, v) + rast(0, 9); if (d < m) { m = d; v.kh = k; } } }
      if (v.kh) v.aci = Math.atan2(v.kh.x - v.x, v.kh.z - v.z); if (v.engel) v.sap = .5; if ((v.sap = (v.sap || 0) - dt) > 0) v.aci += 1.3; g.kosT(v, v.kh && v.kh.t <= 0 ? A.hiz * .9 : 0, dt); g.botIt(v, dt, A, .5);
    } },
  boss: { ad: 'Boss Dalgası', yazi: 'Kule Efendisi yere vurur, ışık dalgası yayılır. Dalga gelince Zıpla. Canı biten ya da düşen elenir.', dk: 75,
    oz: () => disk(19, { tema: 3, gok: 4 }), r: 15, ic: 6,
    kur(g, A) { g.dalgaH = []; g.dalT = 2; g.dalS = 0; for (const v of g.v) v.kalp = A.can; const v = g.bossV = g.ekle('boss', 1, O, O, { y: TEPE, no: EFENDI, boss: EFENDI, silah: 'balta', sabitD: true, oyuncu: false, hal: 'dur', boyK: 2.4, koruma: Infinity }); v.model.kok.scale.setScalar(2.4); },
    isle(g, dt, A) {
      const b = g.bossV, k = 1 - g.turT / g.turUz; b.koruma = 0; b.yon += dt * .7; b.x = b.z = O; b.vx = b.vz = 0; b.hal = g.dalT < .7 ? 'cek' : 'dur';
      if ((g.dalT -= dt) <= 0) { g.dalS++; g.dalT = 3 - k * 1.7; if (g.dalgaH.length < 4) g.dalgaH.push({ r: 1.5, h: 6.5 + k * 6, var: new Set(), kar: new Set() }); cal('carpma'); g.sars = Math.max(g.sars, .4); }
      for (const d of g.dalgaH) { d.r += d.h * dt; for (const v of g.v) if (v.tk && !d.var.has(v)) { const D = Math.hypot(v.x - O, v.z - O); if (D > d.r + .4) continue; d.var.add(v); if (D < d.r - 1 || v.y > TEPE + .5) continue; const L = D || 1; v.savrul = [(v.x - O) / L * 2, (v.z - O) / L * 2]; v.vy = 4; v.yerde = false; v.isabet = .2; if (v.oyuncu) { cal('yandim'); g.sars = .6; g.ui.vuruldu(); } if (--v.kalp <= 0) { g.turElen(v.tk); if (g.turSon) return; } } } g.dalgaH = g.dalgaH.filter(d => d.r < 21);
    },
    bot(g, v, dt, A) {
      const M = Math.hypot(v.x - O, v.z - O); if ((v.karT -= dt) <= 0) { v.karT = rast(.6, 1.8); v.aci = M > 15 ? Math.atan2(O - v.x, O - v.z) + rast(-.6, .6) : M < 5 ? Math.atan2(v.x - O, v.z - O) : rast(0, 6.28); v.dur = Math.random() < .4; }
      if (M > 16.5) { v.aci = Math.atan2(O - v.x, O - v.z); v.dur = false; } else if (M < 3.5) { v.aci = Math.atan2(v.x - O, v.z - O); v.dur = false; } for (const d of g.dalgaH) if (!d.kar.has(v) && M - d.r < d.h * .27 && M > d.r) { d.kar.add(v); if (v.yerde && Math.random() < A.atla) { v.vy = 8.6; v.yerde = false; } } g.kosT(v, v.dur ? 0 : A.hiz * .6, dt);
    } },
  gece: { ad: 'Gölge Gecesi', yazi: 'Gölgeler kovalıyor, dokundukları elenir. Kaç! Sıkışırsan Vur, gölge bir an donar.', dk: 70,
    oz: () => disk(22, { duvar: 1, engel: 1, tema: 3, gok: 5, fener: 1 }), r: 18,
    kur(g) { g.golT = 0; g.golS = 0; },
    isle(g, dt) {
      if ((g.golT -= dt) <= 0 && g.golS < 9) { g.golT = g.golS < 2 ? .5 : g.turUz / 14; const a = rast(0, 6.28); g.golS++; const v = g.ekle('avci', 1, O + Math.cos(a) * 3, O + Math.sin(a) * 3, { y: TEPE, avT: true, silah: 'pala', kanatli: false, don: .8, karT: 0, aci: a, doy: 0 }); g.parla(v.x, v.y + 1, v.z, 0x5fe0a0, 16, 5); cal('ikaz', uz(v, g.oyuncu)); }
      for (const v of g.v) if (v.avT && !(v.don > 0) && (v.doy -= dt) <= 0) { const e = g.v.find(e => e.tk && uz(e, v) < 1.1 && Math.abs(e.y - v.y) < 1.4); if (e) { v.doy = 1.6; v.salla = .28; g.turElen(e.tk); if (g.turSon) return; } }
    },
    bot(g, v, dt, A) { if ((v.karT -= dt) <= 0 || v.engel) { v.karT = A.tepki * rast(.7, 1.3); const e = g.yakinT(v, 9, e => e.avT); v.aci = e && !v.engel ? Math.atan2(v.x - e.x, v.z - e.z) + rast(-.6, .6) : v.aci + rast(-.7, .7) * (v.engel ? 3 : 1); v.kac = !!e; } g.kosT(v, A.hiz * (v.kac ? 1 : .55), dt); } },
  halka: { ad: 'Halka Yarışı', yazi: 'Kanatlarla halkalardan geç. Bitişe ilk varanlar turu geçer.', dk: 75, bitis: 1,
    oz: () => ({ taban: 'ucus', gok: 3, kanat: 1 }), y: 23.05,
    kur(g, A) {
      g.halkaP = HALKALAR; g.yA = { r: 4.6, hiz: A.ucus, kay: 0 }; g.hedefH = sik(Math.round(g.turUz * .85 * A.ucus / 16.5), 14, 56); g.biten = 0; g.yaris = { i: 1, d: null, bekle: 0, yerde: 0, seri: 0, gecilen: 0 }; const o = g.oyuncu; Object.assign(o, { x: 9.5, z: 32.5 }); g.yaw = o.yon = 0; g.pitch = .12;
      for (const v of g.v) if (!v.oyuncu) Object.assign(v, { yarisci: true, yol2: rast(.45, .98), hizK2: rast(.8, 1.07), ofs: rast(-2.6, 2.6), kac: 0 });
    },
    isle(g, dt) {
      const Y = g.yaris, o = g.oyuncu; Y.t = (Y.t || 0) + dt; if (Y.t === dt) { o.y += .3; g.kanatAc(o, [0, 1]); o.hizU = 17; for (const v of g.v) if (!v.oyuncu) { v.ucus = true; v.yerde = false; } }
      const bit = t => { t.bitti = ++g.biten; if (t.ben) { cal('seviye'); return g.yarisSon(); } if (g.biten >= g.hedef) g.yarisSon(); };
      for (const v of g.v) if (!v.oyuncu) { g.yarisciAdim(v, dt); if (!v.tk.bitti && v.yol2 >= g.hedefH + 1) { bit(v.tk); if (g.turSon) return; } }
      if (o.ucus) Y.yerde = 0; else Y.yerde += dt; Y.bekle += dt; if (o.y < 3 || Y.yerde > 1.2 || Y.bekle > 9) { g.ui.duyuru('Son halkadan devam', 'uyari', 1.4); cal('dustu'); return g.yarisYer(); }
      const h = g.halkaYer(Y.i), dx = o.x - h.x, dy = o.y + .8 - h.y, dz = o.z - h.z, d = dx * h.nx + dz * h.nz, R = Math.hypot(dx * -h.nz + dz * h.nx, dy);
      if (Y.d !== null && Y.d < 0 && d >= 0 && R < h.r + .5) { Y.i++; Y.gecilen++; Y.bekle = 0; Y.d = null; o.hizU = Math.min(30, o.hizU + 5); cal('halka'); g.parla(h.x, h.y, h.z, 0x8ff6ff, 14, 7); if (Y.i > g.hedefH) bit(o.tk); } else Y.d = d;
    } },
  sakla: { ad: 'Saklambaç', yazi: 'Kılık düğmesiyle eşya ol, kıpırdama. Arayıcıların bulduğu elenir.', dk: 80,
    oz: () => ({ taban: 'koy', gok: 0 }),
    kur(g) {
      const o = g.oyuncu; g.kayitYer = { x: 37, y: 15, z: 33 }; Object.assign(o, g.kayitYer); o.y = Math.max(GY + 1, durakY(o.x, o.z)) + .05; g.yaw = o.yon = Math.PI / 2; g.pitch = .22; g.butce = g.turUz; g.esya = [];
      Object.assign(g, { rol: 'saklan', haz: sik(g.turUz * .2, 9, 12), hak: { Kolay: 3, Normal: 2, Zor: 1 }[g.zor.ad], supheli: 0, supheEk: 0, islT: 24, tasT: 0, kilik: null, durT: 0, izT: 4, vurE: null, bulunan: 0, kacT: 0, uyS: 1 });
      let n = 0; for (const k of [...g.sag().filter(t => !t.ben), ...Array(40).fill(null)]) { const p = g.saklaYer(n < 60 ? 1.5 : 1) || (k && g.saklaYer(.6)); if (!p && !k) continue; g.esya.push({ ...(p || { x: 32.5 + rast(-6, 6), y: GY + 1, z: 32.5 + rast(-6, 6) }), tip: TIP[n++ % TIP.length], yon: (Math.random() * 4 | 0) * 1.5708, sal: 0, ad: k?.ad, kim: k }); } g.sakli = 1;
    },
    isle(g, dt) { if (g.haz > 0) g.turT = g.turUz; g.saklaIsle(dt, false); g.saklaT = (g.saklaT || 0) - dt; if (!g.turSon && g.saklaT <= 0 && Math.random() < .5) { g.saklaT = 1.5; const e = sec(g.esya.filter(e => e.kim)); if (e) e.sal = .6; } } },
};

export const turnuvaEkle = {
  alt() { return this.mod === 'turnuva' ? this.oyunT : this.mod; }, // oynanan mini oyun
  sag() { return this.tkl.filter(t => !t.out); },
  turnuvaOz: () => ({ ad: 'Büyük Turnuva', renk: 0, kanat: 0, hedef: 'dayan', liste: [], isaret: [], ...disk(20) }),
  turnuvaBasla(dk) {
    const l = karistir([...AD]); this.tkl = [{ ad: 'Sen', ben: true, grup: 0 }, ...l.map((ad, i) => ({ ad, grup: i < 29 ? 0 : 1 }))]; this.turTop = TURSAY[dk] || 10; Object.assign(this, { kuralT: kuralBos(this.kural), turNo: 0, torba: [], birinci: null, oyunT: 'itis', benimYer: 60, rol: null, esya: [], kilik: null });
    const o = this.oyuncu = this.ekle('oyuncu', 0, O, O, { y: TEPE, kanatli: false }); o.silahlar = ['kilic']; o.tk = this.tkl[0]; o.tk.v = o; this.turKur('Büyük Turnuva', '60 kişi, iki takım. Her turda elenenler çıkar, hayatta kalan son kişi birinci olur. ');
  },
  turKur(bas, yazi) {
    const son = ++this.turNo >= this.turTop, sag = this.sag(), n = sag.length, T = this.turTop, F = T < 3 ? 20 : 9; this.finalT = son; this.hedef = son ? 1 : sik(Math.round(60 * (F / 60) ** (this.turNo / (T - 1))), 2, n - 1);
    const olur = k => (!son || OYUN[k].son) && (!OYUN[k].takim || [0, 1].every(g => sag.filter(t => t.grup === g).length > 2)) && k !== this.oyunT; let i = this.torba.findIndex(olur); if (i < 0) { this.torba = karistir(Object.keys(OYUN)); i = this.torba.findIndex(olur); } this.oyunT = this.torba.splice(i, 1)[0];
    const G = OYUN[this.oyunT], A = ZOR[this.zor.ad], o = this.oyuncu; this.v = this.v.filter(v => { if (!v.oyuncu) v.model.sil(); return v.oyuncu; }); Object.assign(this.oz, { kanat: 0, tema: 0, fener: 0, ince: 0, engel: 0, ...G.oz() }); this.dunya.kur();
    Object.assign(this, { turUz: sik(this.toplam / T, 25, G.dk), geriT: 3, sonTik: 4, turSon: false, gecB: 0, halkaP: null, yaris: null, catlak: null, parcaD: [], krs: [], dalgaH: [], par: [], rol: null, kilik: null, esya: [], bossV: null }); this.turT = this.turUz; this.kalan = this.toplam * (1 - .69 * (this.turNo - 1) / T);
    Object.assign(o, { vx: 0, vy: 0, vz: 0, savrul: null, ucus: false, yatis: 0, inis: false, can: o.canMax, hizK: 1, bomb: false, bagT: 0, verT: 0, don: 0, itK: 0, ks: 0, kalp: 0 });
    if (this.oyunT !== 'sakla') { karistir(sag); const ic = G.ic || 0, R = G.r || 5; sag.forEach((t, i) => { const a = i * 2.39996, r = ic + (R - ic) * Math.sqrt((i + .5) / n), x = O + Math.cos(a) * r, z = O + Math.sin(a) * r, y = G.y || TEPE; t.bitti = 0; const v = t.ben ? o : this.kalabalikEkle(t); Object.assign(v, G.bitis ? { x: rast(5, 14), y, z: rast(27, 36) } : { x, y, z }); if (this.oyunT === 'zemin' || !blok(Math.floor(x), Math.floor(y), Math.floor(z))) return; Object.assign(v, { x: x + 2, z: z + 2 }); }); for (const v of this.v) v.yon = v.aci = Math.atan2(O - v.x, O - v.z); this.yaw = o.yon; this.pitch = .3; } G.kur(this, A); this.bakY = undefined; evreAyar(Math.min(3, son ? 3 : 1 + (this.turNo * 2 / T | 0)));
    this.konus(bas, `${yazi}${son ? 'FİNAL' : `${this.turNo}. tur`}: ${G.ad}. ${G.yazi} ${son ? `${n} kişiden tek kişi kalacak.` : `${n} kişi başlar, ${this.hedef} kişi geçer.`}`, ['Hazırım'], () => {});
  },
  kalabalikEkle(t) { // toplu çizilen bot: kendi modeli yok
    const v = { tur: 'kal', kal: true, tk: t, takim: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yon: 0, aci: 0, can: 60, canMax: 60, oyuncu: false, bekle: 0, salla: 0, isabet: 0, koruma: 0, takla: 0, fuzeT: 9, yol: [], yolI: 0, yolT: 0, sikis: 0, silah: 'kilic', karT: rast(0, .4), itT: rast(.5, 3), faz: rast(0, 6), ton: rast(.82, 1.12), bagT: 0, verT: 0, model: { kok: new THREE.Object3D(), guncelle() {}, sil() {}, silah() {}, kalkan() {} } }; t.v = v; this.v.push(v); return v;
  },
  // ---- botların ortak hareketleri ----
  yakinT(v, r, sart) { let e = null, m = r; for (const q of this.v) if (q !== v && (sart ? sart(q) : q.tk) && !q.sil) { const d = uz(q, v); if (d < m) { m = d; e = q; } } return e; },
  kosT(v, h, dt) { h *= this.kural.dusHiz; this.surt(v, Math.sin(v.aci) * h, Math.cos(v.aci) * h, dt); if (h) v.yon = v.aci; },
  botIt(v, dt, A, k = 1) { if ((v.itT -= dt) > 0) return; v.itT = rast(.5, 1.4); if (Math.random() > A.it * k) return; const e = this.yakinT(v, 2.1, e => e.tk && Math.abs(e.y - v.y) < 1.5 && !(this.oyunT === 'kristal' && e.tk.grup === v.tk.grup)); if (e) { v.salla = .28; this.turIt(e, v); } },
  turBot(v, dt) { if (this.geriT > 0 || this.turSon) return this.surt(v, 0, 0, dt); if (v.zem) return this.zeminBot(v, dt); OYUN[this.oyunT].bot?.(this, v, dt, ZOR[this.zor.ad]); },
  turAvci(v, dt) { if ((v.karT -= dt) <= 0) { v.karT = .15; const e = v.doy > .4 ? null : this.yakinT(v, 99, e => e.tk); if (e) v.aci = Math.atan2(e.x - v.x, e.z - v.z); if (v.engel) v.sap = .45; } const a = v.aci; if ((v.sap = (v.sap || 0) - dt) > 0) v.aci += 1.3; this.kosT(v, v.doy > .4 ? 0 : ZOR[this.zor.ad].hiz + .25, dt); v.aci = a; },
  turIt(e, kim) { // Vur: hasar yok, iter
    if (!kim || this.geriT > 0 || this.turSon || e.boss || e.ara || e.yarisci || this.durum !== 'mac') return; if (e.avT) { if (!(e.don > 0)) { e.don = 1.6; this.parla(e.x, e.y + 1.2, e.z, 0x9ff0ff, 14, 5); cal('kristal', uz(e, this.oyuncu)); } return; } if (!e.tk) return;
    if (kim.bomb && !e.bomb && e.bagT <= 0) this.bombaVer(kim, e); if (this.oyunT === 'kristal' && kim.tk && kim.tk.grup !== e.tk.grup && e.ks > 0) { e.ks--; kim.ks++; this.tp[e.tk.grup]--; this.tp[kim.tk.grup]++; if (kim.oyuncu) cal('al'); if (e.oyuncu) this.ui.duyuru('Kristalini kaptılar!', 'uyari', 1.2); }
    if ((e.itK || 0) > this.zaman) return; e.itK = this.zaman + .55; this.zeminIt(e, kim); if (this.oyunT === 'itis' && e.savrul) e.savrul = e.savrul.map(s => s * 1.7);
  },
  bombaDagit() { const l = karistir(this.v.filter(v => v.tk)), kal = l.length - this.hedef, W = Math.max(1, 5 - this.dalgaB++), n = Math.max(1, Math.min(kal, this.finalT ? Math.ceil(l.length * .3) : Math.ceil(kal / W))); for (const v of l) v.bomb = false; for (const v of l.slice(0, n)) { v.bomb = true; v.verT = .6; } this.fitTop = this.fitT = sik(this.turUz / 5, 9, 14); cal('alarm'); if (this.oyuncu.bomb) this.ui.duyuru('Bomba sende! Birine değ', 'uyari', 2); },
  bombaVer(a, b) { a.bomb = false; b.bomb = true; a.bagT = 1.2; b.verT = .5; this.parla(b.x, b.y + 2, b.z, 0xffb08a, 5, 3); if (a.oyuncu) { cal('cozuldu'); this.ui.duyuru('Bombayı verdin, kaç!', 'iyi', 1.4); } if (b.oyuncu) { cal('bombaAl'); this.ui.duyuru('Bomba sende! Birine değ', 'uyari', 2); this.sars = .4; } },
  kristalYer(k) { for (let i = 0; i < 20; i++) { const a = rast(0, 6.28), r = 20 * Math.sqrt(Math.random()), x = O + Math.cos(a) * r, z = O + Math.sin(a) * r; if (durakY(x, z) !== GY + 1) continue; Object.assign(k, { x, y: GY + 1, z }); break; } k.t = k.t === 0 && !k.var ? 0 : rast(.6, 1.6); k.var = 1; k.x ??= O; k.z ??= O; k.y ??= GY + 1; return k; },
  yarisSon() { // geçecek sayı dolunca ya da sen bitirince kalanlar yoldaki yerlerine göre sıralanır
    const ilerle = t => t.bitti ? 1e6 - t.bitti : t.ben ? this.yaris.i : t.v.yol2; const l = this.sag().sort((a, b) => ilerle(a) - ilerle(b)); for (const t of l.slice(0, l.length - this.hedef)) { this.turElen(t); if (this.turSon) return; }
  },
  // ---- tur akışı ----
  turElen(t) {
    if (this.turSon || t.out) return; const n = this.sag().length; t.out = true; t.yer = n; const v = t.v; if (v && !t.ben) { v.sil = true; this.parla(v.x, v.y + 1, v.z, t.grup ? 0xb98cff : 0xffa63d, 7, 5); cal('dustu', uz(v, this.oyuncu)); }
    if (t.ben) { this.turSon = true; this.benimYer = n; this.kilik = null; cal('oldum'); this.birinci = sec(this.sag()); const r = this.finalT ? 'finalde' : `${this.turNo}. turda`; return this.konus(`${n}. oldun`, `${OYUN[this.oyunT].ad} oyununda, ${r} elendin. Geriye ${n - 1} kişi kaldı.${n < 31 ? ' Yarıdan fazlasını geride bıraktın.' : ''}`, ['Sonucu gör'], () => this.modBitir(false, 'turnuva')); }
    if (n - 1 <= this.hedef) this.turGecti();
  },
  turGecti() {
    if (this.turSon) return; this.turSon = true; this.kilik = null; const l = this.sag(); cal('seviye'); this.oyuncu.bomb = false; this.gecB = 1.8; this.ui.duyuru(l.length === 1 ? 'Son kalan sensin!' : 'Turu geçtin!', 'bomba', 1.8);
  },
  turSonra() {
    const l = this.sag(), a = l.filter(t => !t.grup).length; if (l.length === 1) { this.birinci = l[0]; this.benimYer = 1; return this.modBitir(true, 'turnuva'); }
    this.turKur('Turu geçtin!', `Kalan: ${TAKIMAD[0]} ${a}, ${TAKIMAD[1]} ${l.length - a}. `);
  },
  turSaklaBitti(k) { if (k) this.turGecti(); else this.turElen(this.tkl[0]); },
  turnuvaIsle(dt) {
    const G = OYUN[this.oyunT], o = this.oyuncu; if (this.turSon) { if (this.gecB > 0 && (this.gecB -= dt) <= 0) this.turSonra(); return; }
    if (this.geriT > 0) { this.geriT -= dt; if (G.bitis) { o.x = 9.5; o.z = 32.5; o.vx = o.vz = 0; } const n = Math.ceil(this.geriT); if (n < this.sonTik) { this.sonTik = n; if (n > 0) cal('tik'); else { cal('alarm'); this.ui.duyuru('Başla!', 'bomba', 1.2); } } return; }
    this.turT = Math.max(0, this.turT - dt); G.isle(this, dt, ZOR[this.zor.ad]); if (this.turSon || this.durum !== 'mac') return;
    const alt = this.oyunT === 'zemin' ? ZEMIN[3] - 5 : G.bitis || this.oyunT === 'sakla' ? -20 : GY - 5; for (const v of this.v) if (v.tk && !v.sil && v.y < alt) { this.turElen(v.tk); if (this.turSon) return; }
    if (this.turT <= 0 && !this.turSon) { if (G.bitti) G.bitti(this); else if (G.bitis) this.yarisSon(); else if (!this.finalT) this.turGecti(); }
  },
  turnuvaOldu(e) { if (e.tk) this.turElen(e.tk); else e.sil = true; },
  turnuvaHud(r) {
    const G = OYUN[this.oyunT], o = this.oyuncu, l = this.sag(), a = l.filter(t => !t.grup).length; if (this.oyunT === 'sakla' && this.rol) this.saklaHud(r); r.sure = this.geriT > 0 ? this.geriT : this.oyunT === 'sakla' && this.haz > 0 ? this.haz : this.turT; if (this.finalT && this.turT <= 0) r.sure = null;
    r.evre = this.geriT > 0 ? 'Hazır ol' : `${this.finalT ? 'Final' : `Tur ${this.turNo}/${this.turTop}`}, ${G.ad}`; r.yazi = `<b>Kalan</b> ${l.length}, geçecek ${this.hedef}<br><b>${TAKIMAD[0]}</b> ${a}<br><b class="r">${TAKIMAD[1]}</b> ${l.length - a}`;
    if (this.oyunT === 'bomba') r.sure = this.geriT > 0 ? this.geriT : this.fitT; if (this.oyunT === 'boss') r.yazi += `<br>Can ${'■'.repeat(Math.max(0, o.kalp))}`; if (this.oyunT === 'kristal') r.yazi = `<b>${TAKIMAD[0]}</b> ${this.tp[0]}<br><b class="r">${TAKIMAD[1]}</b> ${this.tp[1]}<br>Senin kristalin ${o.ks}`; if (this.oyunT === 'sakla') r.yazi += `<br>Islık ${Math.ceil(this.islT)} sn`;
    if (this.oyunT === 'halka' && this.yaris) { const Y = this.yaris, h = this.halkaYer(Y.i), s = 1 + this.v.filter(v => v.kal && v.yol2 > Y.i).length; r.yazi = `<b>Sıran</b> ${s}, geçecek ${this.hedef}<br><b>Halka</b> ${Y.gecilen}/${this.hedefH}`; r.hedef.push({ x: h.x, y: h.y, z: h.z, r: '#ff9a3c', ad: 'Halka' }); }
    if (this.oyunT === 'gece') for (const v of this.v.filter(v => v.avT).sort((a, b) => uz(a, o) - uz(b, o)).slice(0, 2)) r.hedef.push({ x: v.x, y: v.y + 2.6, z: v.z, r: '#5fe0a0', ad: 'Gölge' });
  },
  // ---- görüntü: 59 karakter toplam 14 çizimle ----
  turnuvaGorsel(dt) {
    const ac = this.mod === 'turnuva' && this.durum !== 'menu', K = this.kalM; if (!ac) { if (K) for (const m of [...K.hepsi, ...K.dal, ...K.hal]) m.visible = false; return; } if (!K) this.kalabalikKur(); const { par, bom, kri, dal, hal } = this.kalM;
    const M = kalabalikM.M, B = kalabalikM.B, L = kalabalikM.L, Q = kalabalikM.Q, E = kalabalikM.E, P = kalabalikM.P, S = kalabalikM.S, C = kalabalikM.C, n = [0, 0], t = this.zaman; let nb = 0;
    for (const v of this.v) {
      if (v.bomb) { bom.setMatrixAt(nb++, M.compose(P.set(v.x, v.y + 2.35, v.z), Q.setFromEuler(E.set(0, t * 2, 0)), S.setScalar(.75 + Math.sin(t * (26 - this.fitT)) * .1))); } if (!v.kal || v.sil) continue; const g = v.tk.grup, i = n[g]++, h = Math.hypot(v.vx, v.vz); v.faz += dt * h * 2.3; const s = Math.sin(v.faz) * Math.min(1, h / 3) * .85, uc = v.ucus ? 1.35 - Math.atan2(v.vy, Math.max(4, h)) * .8 : 0;
      B.compose(P.set(v.x, v.y + (uc ? .7 : 0), v.z), Q.setFromEuler(E.set(uc, v.yon, 0, 'YXZ')), S.setScalar(1)); const k = (p, j, x, y, z, a) => { L.makeRotationX(a); L.setPosition(x, y, z); par[g][p].setMatrixAt(j, M.multiplyMatrices(B, L)); }, vur = Math.max(0, v.salla) / .28;
      k('govde', i, 0, .7, 0, 0); k('bas', i, 0, 1.34, 0, uc ? -.8 : 0); k('kol', i * 2, .38, 1.28, 0, v.bomb ? -2.9 : uc ? .5 : v.yerde ? -s * .8 : -2.2); k('kol', i * 2 + 1, -.38, 1.28, 0, v.bomb ? -2.9 : uc ? .5 : vur > 0 ? -1.5 : v.yerde ? s * .8 : -2.2); k('bacak', i * 2, .14, .7, 0, uc ? .12 : v.yerde ? s : .5); k('bacak', i * 2 + 1, -.14, .7, 0, uc ? -.05 : v.yerde ? -s : -.4); if (uc) k('kanat', i, 0, 1.22, -.24, .12);
      if (v.isabet > 0) C.setRGB(1.7, .6, .6); else C.setScalar(v.ton); par[g].govde.setColorAt(i, C); par[g].kol.setColorAt(i * 2, C); par[g].kol.setColorAt(i * 2 + 1, C);
    }
    for (let g = 0; g < 2; g++) for (const k in par[g]) { const m = par[g][k], c = n[g] * (k === 'kol' || k === 'bacak' ? 2 : 1); m.count = k === 'kanat' && this.oyunT !== 'halka' ? 0 : c; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
    bom.count = nb; bom.visible = nb > 0; bom.instanceMatrix.needsUpdate = true; let nk = 0; Q.setFromEuler(E.set(0, t * 1.6, 0)); for (const k of this.krs) if (k.t <= 0) kri.setMatrixAt(nk++, M.compose(P.set(k.x, k.y + .55 + Math.sin(t * 3 + k.x) * .1, k.z), Q, S.setScalar(1.3))); kri.count = nk; kri.visible = nk > 0; kri.instanceMatrix.needsUpdate = true;
    dal.forEach((m, i) => { const d = this.dalgaH[i]; m.visible = !!d; if (d) { m.position.set(O, GY + 1.25, O); m.scale.set(d.r, 1, d.r); } });
    hal.forEach((m, k) => { m.visible = this.oyunT === 'halka' && !!this.yaris; if (!m.visible) return; const h = this.halkaYer(this.yaris.i + k); m.position.set(h.x, h.y, h.z); m.rotation.y = Math.atan2(-h.nz, h.nx); m.scale.setScalar(h.r); m.material.color.setHex(k ? 0x6fd8f0 : 0xff9a3c); m.material.opacity = [1, .75, .5, .3][k]; });
  },
  kalabalikKur() {
    const mt = new THREE.MeshLambertMaterial({ vertexColors: true }), hepsi = [], ins = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.count = 0; hepsi.push(q); this.sahne.add(q); return q; }, bmt = new THREE.MeshBasicMaterial({ vertexColors: true }), beyaz = new THREE.Color(1, 1, 1);
    const par = [0, 1].map(t => { const G = kalabalikGeo(t), o = {}; for (const k in G) { const c = k === 'kol' || k === 'bacak' ? 60 : 30; o[k] = ins(G[k], k === 'kanat' ? bmt : mt, c); if (k === 'govde' || k === 'kol') o[k].setColorAt(0, beyaz); } return o; }), bom = ins(bombaGeo(), bmt, 30), kri = ins(kutular([[0, 0, 0, .3, .5, .3, 0x74e8f0], [.2, -.1, .1, .2, .3, .2, 0x4cc4dc], [-.18, -.12, -.06, .2, .26, .2, 0xa6f6ff]]), bmt, 20);
    const ek = m => { m.frustumCulled = false; m.visible = false; this.sahne.add(m); return m; }, dG = new THREE.CylinderGeometry(1, 1, .5, 48, 1, true), dal = [0, 1, 2, 3].map(() => ek(new THREE.Mesh(dG, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .8, side: THREE.DoubleSide, fog: false })))), hG = new THREE.TorusGeometry(1, .08, 4, 14).rotateY(Math.PI / 2), hal = [0, 1, 2, 3].map(() => ek(new THREE.Mesh(hG, new THREE.MeshBasicMaterial({ fog: false, transparent: true })))); this.kalM = { par, bom, kri, dal, hal, hepsi };
  },
};
const kalabalikM = { M: new THREE.Matrix4(), B: new THREE.Matrix4(), L: new THREE.Matrix4(), Q: new THREE.Quaternion(), E: new THREE.Euler(), P: new THREE.Vector3(), S: new THREE.Vector3(), C: new THREE.Color() };

