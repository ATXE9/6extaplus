// Gece Kralı Sensin: fenerleri söndürdükçe güçlen, gölge asker çağır. Köy ışığını korumaya çalışır.
import { GY, BLOK, MERKEZ, blok, durakY, bosYer, gorur } from './dunya.js';
import { KRAL, TUR } from './hayat.js';
import { SILAH } from './ayarlar.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rast = (a, b) => a + Math.random() * (b - a);
const FENER = { 1: 4, 2: 6, 3: 6, 5: 7, 10: 9, 15: 10, 20: 10 }, GECE = { 1: 1, 2: 1, 3: 2, 5: 3, 10: 4, 15: 6, 20: 7 }; // seçilen dakikaya göre fener ve gece
const GZ = { Kolay: { can: 520, koylu: 6, fenerci: 1, yak: 7, doy: 10, isik: 1.5 }, Normal: { can: 400, koylu: 8, fenerci: 2, yak: 4.5, doy: 7, isik: 2.6 }, Zor: { can: 320, koylu: 10, fenerci: 3, yak: 4.2, doy: 5.5, isik: 2.7 } };
export const GUCT = { cag: 8, kar: 13, dar: 4 };

export const gecebenEkle = {
  karanlikOz: () => ({ ad: 'Gece Kralı Sensin', taban: 'koy', renk: 0, gok: 2, kanat: 0, hedef: 'dayan', liste: [], isaret: [] }),
  karanlikBasla(dk) {
    const Z = GZ[this.zor.ad], N = FENER[dk] || 12; Object.assign(this, { fen: [], geceK: .6, karT: 0, guc: { cag: 0, kar: 0, dar: 0 }, dalis: false, oluK: false, golgeEn: 0, isikta: false, yakU: -9 });
    this.geceTop = GECE[dk] || Math.max(1, Math.round(dk / 2)); this.gunNo = 1; for (let x = 0; x < 64; x++) for (let z = 0; z < 64; z++) for (let y = GY; y < GY + 20; y++) if (blok(x, y, z) === BLOK.FENER) this.dunya.yaz(x, y, z, BLOK.KOYU); // köyün küçük ışıkları bu gece zaten sönük
    for (let k = 0, ara = 9.5; k < 400 && this.fen.length < N; k++) { const p = bosYer(0, 5, 23), x = Math.floor(p.x), z = Math.floor(p.z); ara = Math.max(4.5, ara - .035); if (p.y !== GY + 1 || this.fen.some(f => uz(f, p) < ara) || Math.hypot(x - 32, z - 32) < 5) continue; let bos = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let y = 1; y < 7; y++) if (blok(x + a, GY + y, z + b) || !blok(x + a, GY, z + b)) bos = false; if (!bos) continue; for (let y = 1; y < 4; y++) this.dunya.yaz(x, GY + y, z, BLOK.KUTUK); this.dunya.yaz(x, GY + 4, z, BLOK.FENER); this.fen.push({ x: x + .5, z: z + .5, X: x, Z: z, yan: true, p: 0 }); }
    this.dunya.ciz(); const b = this.kayitYer = { x: 56.5, y: GY + 1, z: 32.5 }, o = this.oyuncu = this.ekle('boss', 0, b.x, b.z, { oyuncu: true, no: KRAL, boss: KRAL, kanatli: false, hal: 'dur', can: Z.can, canMax: Z.can, menzil: 6.5, boyK: 1.35, yon: -1.57 }); o.model.kok.scale.setScalar(1.35); o.boy = .6; o.hizK = 1.08; o.silahlar = ['golge', 'balta']; this.silahSec('golge'); this.canT = Z.can; this.yaw = -Math.PI / 2; this.pitch = .2; this.bakY = undefined;
    const s = ['kilic', 'arbalet', 'balta']; for (let i = 0; i < Z.koylu; i++) this.koylu(i, s[i % 3]); for (let i = 0; i < Z.fenerci; i++) this.koylu(4 + i, 'kilic', { fenerci: true });
    const k = this.koylu(0, 'arbalet', { rol: 'kahraman', gucK: 1.5 }, 'oyuncu'); k.can = k.canMax = 190; this.kBasi = k; this.hayatRenk(); evreAyar(2); this.ui.duyuru('Gece Kralı sensin! Fenerlerin yanında dur, söndür', 'bomba', 5);
  },
  koylu(i, silah, o = {}, tur = 'biz') { const p = this.koyluYer(); return this.ekle(tur, 1, p.x, p.z, { er: 1, no: i % 5, silah, kanatli: false, oyuncu: false, ...o }); },
  koyluYer() { for (let i = 0; i < 12; i++) { const p = bosYer(0, 4, 20); if (!this.oyuncu || uz(p, this.oyuncu) > 11) return p; } return { x: MERKEZ[0].x + 2, y: GY + 1, z: MERKEZ[0].z }; },
  sonuk() { return this.fen.length ? this.fen.filter(f => !f.yan).length / this.fen.length : 0; },
  yeniGece() { // köylüler bütün fenerleri yakıp daha kalabalık döner
    this.gunNo++; cal('seviye'); cal('alarm'); this.sars = .7; const o = this.oyuncu, g = this.gunNo; for (const f of this.fen) this.fenerAyar(f, true); o.can = o.canMax; for (const v of this.v) if (v.takim) { v.canMax *= 1.12; v.can = Math.max(v.can, 0) && v.canMax; v.gucK = (v.gucK || 1) * 1.07; } if (this.v.filter(v => v.takim).length < 15) { this.koylu(g, ['arbalet', 'kilic', 'balta'][g % 3]); if (g % 2 && this.v.filter(v => v.fenerci).length < 3) this.koylu(g + 2, 'kilic', { fenerci: true }); else this.koylu(g + 1, 'arbalet'); }
    this.guc.cag = this.guc.kar = this.guc.dar = 0; evreAyar(2); this.ui.duyuru(g === this.geceTop ? 'Son gece! Köylüler bütün fenerleri yeniden yaktı' : `${g}. gece! Fenerler yeniden yandı, köylüler çoğaldı`, 'uyari', 4);
  },
  koruyan(f) { return this.v.filter(v => v.takim && v.can > 0 && !(v.kor > 0) && uz(v, f) < 5).length; },
  golgeTop() { return 3 + Math.round(this.sonuk() * 5); },
  golgeler() { return this.v.filter(v => v.golge && v.can > 0); },
  fenerAyar(f, yan) { f.yan = yan; f.p = 0; f.kim = null; this.dunya.yaz(f.X, GY + 4, f.Z, yan ? BLOK.FENER : BLOK.KOYU); this.parla(f.x, GY + 4.5, f.z, yan ? 0xffd27a : 0x8855dd, 34, 7, .24); },
  karanlikGiris(dt) {
    const o = this.oyuncu, G = this.guc, al = k => { const b = giris[k]; giris[k] = false; return b; }, bC = al('fuzeBas'), bK = al('taklaBas'), bD = al('bombaBas'); for (const k in G) G[k] -= dt; if (this.karT > 0) this.karT -= dt; if ((o.halT = (o.halT || 0) - dt) <= 0) o.hal = giris.vur && o.silah === 'golge' ? 'firlat' : 'dur'; if (o.can <= 0) { this.dalis = false; return; }
    const hal = (h, t) => { o.hal = h; o.halT = t; }, dus = r => this.v.filter(v => v.takim && v.can > 0 && uz(v, o) < r), k = this.sonuk();
    if (bC && G.cag <= 0) { G.cag = GUCT.cag; hal('cek', .8); cal('alarm'); const sag = this.golgeler(), n = Math.min(2 + Math.floor(k * 3), this.golgeTop() - sag.length); for (const v of sag) v.can = v.canMax; for (let i = 0; i < n; i++) { const a = this.yaw + (i - (n - 1) / 2) * .8; let x = o.x + Math.sin(a) * 2.6, z = o.z + Math.cos(a) * 2.6; if (Math.abs(durakY(x, z) - o.y) > 1.6) { x = o.x; z = o.z; } this.golgeDost(k > .55 && !i ? 'd' : i % 2 ? 'n' : 'g', x, Math.max(o.y, durakY(x, z)) + .05, z); } this.ui.duyuru(n > 0 ? `${n} gölge asker çağırdın` : 'Gölge ordun tam, hepsi iyileşti', 'iyi', 1.6); const s = this.golgeler().length; this.golgeEn = Math.max(this.golgeEn, s); }
    if (bK && G.kar <= 0) { G.kar = GUCT.kar; hal('yagmur', 1); this.karT = 4.5; cal('sarsinti'); this.bufVer('hiz', 4.5); for (const v of dus(18)) { v.kor = 4.5; v.dusman = null; v.dusun = 0; } for (let i = 0; i < 5; i++) this.parla(o.x + rast(-6, 6), o.y + 1.5, o.z + rast(-6, 6), 0x3a1f66, 10, 6, .4); this.ui.duyuru('Karanlık çöktü! Köylüler seni göremiyor', 'bomba', 2); }
    if (bD && G.dar <= 0 && !this.dalis && o.yerde) { G.dar = GUCT.dar; hal('darbeHazir', .4); this.dalis = true; cal('ikaz'); }
    if (this.dalis && o.halT < .08) { this.dalis = false; cal('patla'); this.sars = .8; this.parla(o.x, o.y + .3, o.z, 0x8855dd, 40, 9, .28); for (const v of dus(o.menzil)) if (Math.abs(v.y - o.y) < 4) { const D = uz(v, o) || 1; this.hasar(v, 45, o); v.savrul = [(v.x - o.x) / D * 8, (v.z - o.z) / D * 8]; } for (const f of this.fen) if (f.yan && uz(f, o) < o.menzil) { f.p += .5; this.parla(f.x, GY + 4.5, f.z, 0xffb35a, 8, 5); } }
  },
  golgeDost(t, x, y, z) { const T = TUR[t], k = this.sonuk(), v = this.ekle('boss', 0, x, z, { y, er: 1, golge: t, no: T.gor, silah: T.silah, kanatli: false, oyuncu: false, hal: 'dur', gucK: T.gucK * (1.1 + k * .5), boyK: T.boy }); v.can = v.canMax = T.can * (1.3 + k); v.model.kok.scale.setScalar(T.boy); this.parla(x, y + 1, z, 0x7a4fb0, 14, 4); return v; },
  karanlikCarp(e, h, kim) { if (e.oyuncu) { h *= this.isikta ? GZ[this.zor.ad].isik : .75; if (this.karT > 0) h *= .5; } else if (e.kor > 0) h *= 1.4; return h; },
  karanlikOldu(e) { if (e.golge) { e.sil = true; return; } const Z = GZ[this.zor.ad]; e.dogus = e === this.kBasi ? 18 : Z.doy * (e.fenerci ? 1.5 : 1); if (e.fenerci) this.ui.duyuru('Fenerci düştü, söndürdüklerin güvende', 'iyi', 1.8); if (e === this.kBasi) this.ui.duyuru('Turuncu paltolu düştü! Çabuk, geri gelecek', 'bomba', 2.5); if (Math.random() < .12) { this.koyAlinan('can', e.x, e.z); this.alinan[this.alinan.length - 1].tek = true; } },
  koyluDon(v, dt) { if ((v.dogus -= dt) > 0) return; const p = this.koyluYer(); Object.assign(v, { x: p.x, y: p.y + .1, z: p.z, vx: 0, vy: 0, vz: 0, can: v.canMax, koruma: 1.5, kor: 0, dusman: null, savrul: null, yol: [], yolT: 0, gf: null }); v.model.kok.visible = true; },
  karanlikDusun(v) {
    const o = this.oyuncu, W = SILAH[v.silah]; v.dusman = null; const yak = (l, s) => { let e = null, m = s; for (const q of l) { const d = uz(q, v); if (d < m) { m = d; e = q; } } return e; };
    if (v.golge) { const e = yak(this.v.filter(q => q.takim && q.can > 0 && Math.abs(q.y - v.y) < 5), 15) || yak(this.v.filter(q => q.fenerci && q.can > 0), 30); if (e && uz(v, o) < 34) { v.dusman = e; return ['savas', e]; } return uz(v, o) > 4 ? ['git', o.x, o.z] : ['dur']; }
    if (v.kor > 0) return ['gez', v.x + rast(-3, 3), v.z + rast(-3, 3)];
    if (v.fenerci) { const f = (v.gf && !v.gf.yan && v.gf) || yak(this.fen.filter(f => !f.yan && !(f.kim && f.kim !== v && f.kim.can > 0)), 99); if (f) { v.gf = f; f.kim = v; return uz(v, f) < 1.9 ? ['dur'] : ['git', f.x + .9, f.z]; } }
    const D = o.can > 0 ? uz(v, o) : 99; if (!v.fenerci || D < 4) { const g = yak(this.golgeler(), 9), e = D < (v === this.kBasi ? 30 : 17) && (D < 7 || gorur(v.x, v.y + 1.4, v.z, o.x, o.y + 1.6, o.z)) && !(g && uz(g, v) < D - 3) ? o : g; if (e && (W.mermi || Math.abs(e.y - v.y) < 4)) { v.dusman = e; return ['savas', e]; } }
    const y = this.fen.filter(f => f.yan); if (!v.gf?.yan || Math.random() < .03) v.gf = y.sort((a, b) => uz(a, o) - uz(b, o))[Math.min(y.length - 1, Math.random() * 3 | 0)]; if (v.gf && uz(v, v.gf) > 5) return ['git', v.gf.x + 1, v.gf.z + 1]; if (!v.gez || uz(v, v.gez) < 1.4 || Math.random() < .05) v.gez = { x: v.x + rast(-3, 3), z: v.z + rast(-3, 3) }; if (durakY(v.gez.x, v.gez.z) !== GY + 1) v.gez = { x: v.x, z: v.z }; return ['gez', v.gez.x, v.gez.z];
  },
  karanlikIsle(dt) {
    const o = this.oyuncu, Z = GZ[this.zor.ad], N = this.fen.length; if ((this.kalan -= dt) <= 0) { this.kalan = 0; return this.modBitir(false, 'karanlik'); }
    if (o.can <= 0) { if (!this.oluK) { this.oluK = true; const l = this.fen.filter(f => !f.yan), f = l[Math.random() * l.length | 0]; if (f) { this.fenerAyar(f, true); this.ui.duyuru('Işık seni yendi, köylüler bir feneri yaktı', 'uyari', 3); } } } else this.oluK = false;
    for (const v of this.v) { if (v.kor > 0) { v.kor -= dt; if (Math.random() < dt * 5) this.parla(v.x, v.y + 2, v.z, 0x5a3a90, 1, 1.5); } if (!v.oyuncu && v.y < GY - 3) { const p = this.koyluYer(); Object.assign(v, v.golge ? { x: o.x, y: o.y + .1, z: o.z } : { x: p.x, y: p.y + .1, z: p.z }, { vx: 0, vy: 0, vz: 0, savrul: null, yol: [], yolT: 0, ucus: false }); } }
    let isik = false;
    for (const f of this.fen) {
      if (f.yan) { const D = uz(f, o); if (D < 7) isik = true; if (o.can > 0 && D < 2.9 && o.y < GY + 6) { const n = this.koruyan(f); f.p += dt / 2.6 / (1 + n * .7); if (n > 1 && !(this.zaman - this.korU < 14)) { this.korU = this.zaman; this.ui.duyuru('Köylüler feneri koruyor! Önce onları dağıt', 'uyari', 2); } if (Math.random() < dt * 30) this.parla(f.x, GY + 4.4, f.z, 0x8855dd, 1, 3); } else f.p = Math.max(0, f.p - dt * .25); if (f.p < 1) continue;
        this.fenerAyar(f, false); cal('kristal'); o.can = Math.min(o.canMax, o.can + o.canMax * .15); const k = this.fen.filter(q => q.yan).length; if (!k) { if (this.gunNo < this.geceTop) { this.yeniGece(); isik = true; } break; } const kk = this.sonuk(); this.ui.duyuru(k === 1 ? 'Tek fener kaldı!' : `Fener söndü! Güçlendin, kalan ${k}`, 'bomba', 2); evreAyar(kk > .6 ? 3 : 2); }
      else { const v = this.v.find(v => v.fenerci && v.can > 0 && !(v.kor > 0) && v.isabet <= 0 && uz(v, f) < 2.1); if (v) { f.p += dt / Z.yak; if (v.bekle <= 0) { v.bekle = .6; v.salla = .28; v.yon = Math.atan2(f.x - v.x, f.z - v.z); cal('cekic', uz(f, o)); this.parla(f.x, GY + 4, f.z, 0xffd27a, 3, 3); } if (this.zaman - this.yakU > 9) { this.yakU = this.zaman; cal('ikaz'); this.ui.duyuru('Fenerci bir feneri yeniden yakıyor!', 'uyari', 2.2); } if (f.p >= 1) { this.fenerAyar(f, true); cal('al'); this.ui.duyuru('Bir fener yeniden yandı', 'uyari', 1.8); } } else f.p = Math.max(0, f.p - dt * .3); }
    }
    this.isikta = isik; const k = this.sonuk(), m = Z.can * (1 + k * .5); if (Math.abs(m - o.canMax) > 1) { const e = o.canMax; o.canMax = m; if (m > e && o.can > 0) o.can += m - e; o.can = Math.min(o.can, m); } this.seviye = k * 6; if (!isik && o.can > 0) o.can = Math.min(o.canMax, o.can + dt * 5);
    const h = Math.min(1, .6 + k * .32 + (this.karT > 0 ? .3 : 0)), e = this.geceK; this.geceK += Math.max(-dt * .6, Math.min(dt * .9, h - e)); if (e !== this.geceK) this.hayatRenk();
    const s = Math.ceil(this.kalan); if (s === 30 && !this.az) { this.az = true; this.ui.duyuru('Şafağa 30 saniye!', 'uyari', 2.5); } if (s > 31) this.az = false; if (N && !this.fen.some(f => f.yan)) { this.parla(o.x, o.y + 3, o.z, 0xff44ff, 60, 9, .3); this.sars = 1; this.modBitir(true, 'karanlik'); }
  },
  karanlikHud(r) {
    const o = this.oyuncu, l = r.hedef, y = this.fen.filter(f => f.yan); r.evre = this.geceTop > 1 ? `Gece ${this.gunNo}/${this.geceTop}` : 'Fenerleri söndür'; r.yazi = `<b>Yanan fener</b> ${y.length}/${this.fen.length}<br><b class="r">Gölge ordun</b> ${this.golgeler().length}/${this.golgeTop()}<br>${this.isikta ? 'Işıktasın, çok hasar alırsın' : 'Karanlıktasın, az hasar alırsın'}`;
    const t = this.fen.find(f => !f.yan && f.p > 0); if (t) l.push({ x: t.x, y: GY + 6, z: t.z, r: '#ff6fce', ad: 'Yakılıyor' }); for (const f of y.sort((a, b) => uz(a, o) - uz(b, o)).slice(0, 2)) l.push({ x: f.x, y: GY + 6, z: f.z, r: '#ffc65a', ad: f.p > 0 ? `%${Math.min(99, f.p * 100 | 0)}` : 'Fener' });
  },
};
