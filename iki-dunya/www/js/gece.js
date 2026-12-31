// Ana hikâyenin yedinci bölümü: Gece Kralı. Karanlık köy, kalenin avlusu, sahte taht. Haritası dunya.js içinde kaleKur.
import { GY, BLOK, GUNES, FENERLER, durakY, carpar } from './dunya.js';
import { KRAL } from './hayat.js';
import { bossTemiz } from './boss.js';
import { kutular } from './karakter.js';
import { cal, evreAyar } from './ses.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v));
const BOL = { 1: 3, 2: 4, 3: 5, 5: 10, 10: 16, 15: 22, 20: 28 }; // seçilen dakikaya göre bir kısımda gelen gölge
const KISIM = [{ x: 8.5, z: 32.5 }, { x: 28.5, z: 32.5 }, { x: 47.5, z: 32.5 }]; // köy, avlu, taht: düşünce buradan devam
const PARCA = [[31.5, 20.5], [40.5, 32.5], [31.5, 44.5]], YER = [[4, 24, 14, 51], [29, 42, 16, 49]];
const YOR = ['Halka kafasına düştü! Şimdi vur', 'Hiçhan\'ın hareketini beceremedi! Şimdi vur', 'Pelerinine bastı! Şimdi vur', 'Tacı gözüne kaydı! Şimdi vur'];
const GUC = [['firlat', 'darbe'], ['firlat', 'halka', 'cek', 'darbe'], ['yagmur', 'halka', 'hamle', 'firlat', 'darbe']];
const KUCUK = bossTemiz({ ad: 'Küçük gölge', kafa: 'bos', yuz: 'iki', govde: 'sade', renk: { giysi: '213', sus: '213', ten: '112', goz: 'f4f' }, boy: .75, guc: [] });

export const geceEkle = {
  gkralOz: () => ({ ad: 'Gece Kralı', taban: 'gkale', renk: 0, gok: 2, kanat: 0, hedef: 'dayan', liste: [], isaret: [] }),
  gkralBasla(dk) {
    Object.assign(this, { kisim: 0, gunNo: 1, geceK: 1, gBek: [], gBekT: 0, yanan: FENERLER.map(() => 0), parcaN: 0, gParca: [], bitT: 0, dogT: 0, kFaz: 1, gTop: BOL[dk] || 16, kucuk: null });
    this.kayitYer = { ...KISIM[0], y: GY + 1 }; const o = this.oyuncu = this.ekle('kral', 0, 8.5, 32.5, { oyuncu: true, can: 100, canMax: 100, no: this.kiyafet || 0, kanatli: false }); o.silahlar = ['kilic', 'balta', 'arbalet']; this.silahSec('balta'); this.yaw = o.yon = Math.PI / 2; this.pitch = .16; this.bakY = undefined; this.hayatRenk(); evreAyar(1); for (const z of [22, 42]) this.gCan(20.5, z + .5);
    this.anlat([['Güneş söndü', 'Gece denizin üstünden biri uçup geldi. O adaya indi, ertesi sabah güneş doğmadı. İki halk karanlıkta kaldı.'], ['Köz Usta', 'Hiçhan\'ın sarayında kimsenin fark etmediği bir gölge vardı. Hep onun gibi olmak isterdi. Hiçhan yenilince kırık küplerini topladı, kendine halka ve taç yaptı. Şimdi adı Gece Kralı.'], ['Köz Usta', 'Güneşi kalesine kapatmış. Önce köyün üç fenerini yak. Gölgeler ışıktan korkar, kapı o zaman açılır.']], 'Yola çık', () => this.ui.duyuru('Fenerlerin yanında dur ve yak', 'bomba', 4));
  },
  gCan(x, z) { this.koyAlinan('can', x, z); this.alinan[this.alinan.length - 1].tek = true; },
  gGelsin(n) { for (let i = 0; i < n; i++) this.gBek.push(i % 7 === 6 ? 'd' : i % 5 === 3 ? 'y' : i % 3 === 2 ? 'n' : 'g'); },
  gYer() { const [a, b, c, d] = YER[this.kisim] || [47, 58, 18, 47], o = this.oyuncu; for (let i = 0; i < 60; i++) { const x = rast(a, b), z = rast(c, d), y = durakY(x, z); if (y === GY + 1 && Math.hypot(x - o.x, z - o.z) > 7 && !carpar(x, y + .05, z, .35, 1.8)) return { x, y, z }; } return null; },
  gKapi(X) { for (let y = GY + 6; y > GY; y--) for (let z = 30; z <= 34; z++) this.dunya.sil(X, y, z); for (let i = 0; i < 8; i++) this.parla(X + .5, GY + 1 + i * .7, 30.5 + i * .5, 0x8855dd, 6, 5); cal('sarsinti'); this.sars = .7; },
  gorevAlG(a) { a.yok = Infinity; this.parcaN++; cal('seviye'); this.parla(a.x, a.y + 1, a.z, 0xffd23f, 30, 6, .25); this.ui.duyuru(this.parcaN < 3 ? `Güneş parçası ${this.parcaN}/3` : 'Üç parça da sende!', 'iyi', 2.5); this.geceK = 1 - this.parcaN * .07; this.hayatRenk(); },
  gKral() { // sahte tahtın sahibi
    const Z = this.zor.ad, b = { ...KRAL, id: 'gkral', soz: '', vurus: 1, guc: GUC[0], yor: YOR }, v = this.kahraman = this.bossKur(b, 56.5, GY + 1.05, 32.5); v.can = v.canMax = Math.round((750 + this.dk * 45) * { Kolay: .75, Normal: 1, Zor: 1.3 }[Z]); v.gucK = { Kolay: .55, Normal: .8, Zor: 1.1 }[Z]; v.dedi = true; v.uyan = false; v.sabitD = true; v.yon = -Math.PI / 2; v.ht = 2;
  },
  gkralOldu(e) {
    e.sil = true; this.yenilen++; if (!e.boss) { if (Math.random() < .25) this.gCan(e.x, e.z); return; }
    const o = this.oyuncu; o.koruma = 99; this.kahraman = null; this.gBek = []; for (const v of this.v) if (v.takim && v !== e) { v.sil = true; this.parla(v.x, v.y + 1, v.z, 0x7a4fb0, 10, 5); } this.mermi = []; this.dusen = []; this.fuze = [];
    this.parla(e.x, e.y + 3, e.z, 0x8855dd, 70, 10, .32); this.parla(e.x, e.y + 4, e.z, 0xff44ff, 30, 7, .25); this.sars = 1.2; cal('patla'); evreAyar(0); this.ui.duyuru('Gece Kralı yenildi! Tacı düştü', 'bomba', 3);
    const k = this.kucuk = this.ekle('boss', 0, sik(e.x, 47, 59), sik(e.z + (e.z > 32 ? -2 : 2), 18, 47), { y: GY + 1.05, no: KUCUK, boss: KUCUK, silah: 'pala', sabitD: true, oyuncu: false, kanatli: false, rol: 'kucuk', hal: 'dur', boyK: .7 }); k.model.kok.scale.setScalar(.7); k.model.el.visible = false; k.can = k.canMax = 99; k.koruma = Infinity; k.yon = Math.atan2(o.x - k.x, o.z - k.z); this.bitT = 2.6;
    this.koyAlinan('cevher', sik(e.x, 47, 59), sik(e.z, 18, 47)); const t = this.alinan[this.alinan.length - 1]; t.sabit = true; t.tac = true; t.m.geometry = kutular([[0, -.3, 0, 1.1, .2, 1.1, 0x8855dd], ...[-.46, -.15, .15, .46].flatMap(q => [[q, 0, .5, .16, .45, .1, 0x8855dd], [q, 0, -.5, .16, .45, .1, 0x8855dd], [.5, 0, q, .1, .45, .16, 0x8855dd], [-.5, 0, q, .1, .45, .16, 0x8855dd]]), [0, -.28, .57, .2, .2, .06, 0xff44ff]]);
  },
  gGunes() { this.dogT = 5.5; cal('seviye'); for (const [x, y, z] of GUNES) this.dunya.yaz(x, y, z, BLOK.ALTIN); this.parla(57, GY + 14, 32.5, 0xffd23f, 90, 14, .4); this.ui.duyuru('Güneş yeniden doğuyor!', 'bomba', 4); },
  gkralIsle(dt) {
    const o = this.oyuncu, sag = this.v.filter(v => v.ozel && v.can > 0 && v !== this.kahraman);
    if (this.dogT > 0) { this.geceK = Math.max(0, this.geceK - dt * .3); this.hayatRenk(); if ((this.dogT -= dt) <= 0) this.modBitir(true, 'gkral'); return; }
    if (this.bitT > 0) { if ((this.bitT -= dt) <= 0) this.anlat([['Küçük gölge', 'Tacı ona benzesin diye kendim yaptım. Halkayı da. Ben sadece Hiçhan gibi büyük olmak istedim.'], ['Sen', 'Hiçhan büyük değildi, yalnızdı. Karanlık yapmadan da seni görebiliriz.'], ['Küçük gölge', 'Beni gerçekten görüyor musun? O zaman güneşi geri al. Köyde bana da bir yer var mı?']], 'Güneşi geri koy', () => this.gGunes()); return; }
    for (const v of sag) v.uyan = true; if ((this.gBekT -= dt) <= 0 && this.gBek.length && sag.length < (this.kisim === 2 ? 4 : 7)) { const p = this.gYer(); this.gBekT = .7; if (p) { const t = this.gBek.shift(), v = this.golge(t, p.x, p.y + (t === 'y' ? 4 : .05), p.z); v.uyan = true; if (this.kisim === 2) v.yar = this.kahraman; } }
    for (const v of sag) { if (v.can !== v.gC || uz(v, o) < 3) { v.gC = v.can; v.gT = 0; } else v.gT = (v.gT || 0) + dt; } // uzun süre dokunulmayan gölge saklanmıştır
    for (const v of sag) if (v.gT > 18 || v.y < GY - 1 || (this.kisim && !v.havaci && v.y > GY + 5)) { const p = this.gYer(); if (p) Object.assign(v, { x: p.x, y: p.y + (v.havaci ? 3 : .05), z: p.z, gT: 0, vx: 0, vy: 0, vz: 0, savrul: null, yol: [], yolT: 0 }); } // boşluğa düşen ya da duvarda kalan gölge geri gelir
    if (this.kisim === 0) {
      FENERLER.forEach(([x, z], i) => { if (this.yanan[i] >= 1 || o.can <= 0) return; const D = Math.hypot(o.x - x - .5, o.z - z - .5); if (D > 2.6) { this.yanan[i] = Math.max(0, this.yanan[i] - dt * .2); return; } this.yanan[i] += dt / 1.6; if (Math.random() < dt * 25) this.parla(x + .5, GY + 4.5, z + .5, 0xffb35a, 1, 3); if (this.yanan[i] < 1) return; this.yanan[i] = 1; this.dunya.yaz(x, GY + 4, z, BLOK.FENER); this.parla(x + .5, GY + 4.5, z + .5, 0xffd27a, 40, 7, .25); cal('kristal'); const n = this.yanan.filter(q => q >= 1).length; this.gGelsin(Math.round(this.gTop / 3)); this.ui.duyuru(`Fener yandı ${n}/3. Gölgeler geliyor!`, 'uyari', 2.8); evreAyar(2); });
      if (this.yanan.every(q => q >= 1) && !this.gBek.length && !sag.length) { this.kisim = 1; this.gKapi(26); evreAyar(1); this.kayitYer = { ...KISIM[1], y: GY + 1 }; this.gCan(24.5, 28.5); this.gCan(24.5, 36.5); this.avlu = false; this.ui.duyuru('Işık kapıyı açtı! Kaleye gir', 'bomba', 3.5); }
    } else if (this.kisim === 1) {
      if (!this.avlu) { if (o.x < 28 || o.can <= 0) return; this.avlu = true; this.gGelsin(this.gTop); evreAyar(2); cal('alarm'); const geo = this.gGeo ??= kutular([[0, 0, 0, .5, .5, .5, 0xffd23f], [0, 0, 0, .8, .22, .22, 0xffa63d], [0, 0, 0, .22, .8, .22, 0xffa63d], [0, 0, 0, .22, .22, .8, 0xffe9a8]]); for (const [x, z] of PARCA) { this.koyAlinan('cevher', x, z); const a = this.alinan[this.alinan.length - 1]; a.gunes = true; a.m.geometry = geo; this.gParca.push(a); } return this.anlat([['Gece Kralı', 'Hoş geldin! Hiçhan da misafirlerini avluda bekletirdi. Ben de bekletiyorum!'], ['Güneş parçaları', 'Kırdığı güneşin üç parçası avluya saçılmış. Hepsini topla, gölgeleri yen.']], 'Hazırım', () => {}); }
      if (o.can > 0) o.x = Math.max(27.4, o.x); if (this.parcaN >= 3 && !this.gBek.length && !sag.length) { this.kisim = 2; this.savas = false; this.gKapi(44); evreAyar(1); this.kayitYer = { ...KISIM[2], y: GY + 1 }; this.gCan(42.5, 28.5); this.gCan(42.5, 36.5); this.gKral(); this.ui.duyuru('Parçalar kapıyı eritti! Taht ileride', 'bomba', 3.5); }
    } else {
      const v = this.kahraman; if (!v) return;
      if (!this.savas) { if (o.x < 47 || o.can <= 0) return; this.savas = true; return this.anlat([['Gece Kralı', 'Bak! Taç var, halka var, taht var. Tıpkı Hiçhan gibi, değil mi?'], ['Gece Kralı', 'O iki evreni istedi. Ben hepsini isteyeceğim! Güneş bir daha doğmayacak!']], 'Savaş', () => { v.sabitD = false; v.uyan = true; v.ht = 1.5; evreAyar(3); cal('alarm'); this.sars = .8; this.ui.duyuru('Gece Kralı\'nı yen, güneşi geri al', 'uyari', 3); }); }
      if (o.can <= 0) { this.dustuG = true; return; }
      if (this.dustuG) { this.dustuG = false; v.can = Math.min(v.canMax * [1, .66, .33][this.kFaz - 1], v.can + v.canMax * .06); /* biraz toparlanır, verilen hasarın çoğu kalır */ Object.assign(v, { x: 56.5, y: GY + 1.05, z: 32.5, vx: 0, vy: 0, vz: 0, hal: 'dur', ht: 2.2, yol: [] }); for (const q of sag) q.sil = true; this.gBek = []; this.mermi = []; this.dusen = []; if (!this.alinan.some(a => a.tur === 'can' && a.yok <= 0 && a.x > 45)) this.gCan(48.5, 22.5); this.ui.duyuru(`${this.kFaz}. aşamadan devam. O da biraz toparlandı`, 'iyi', 2.5); }
      v.uyan = true; o.x = Math.max(45.4, o.x); if (v.y < GY - 1 || v.y > GY + 5 || v.x < 45.5 || durakY(v.x, v.z) < 0) Object.assign(v, { x: 54.5, y: GY + 1.05, z: 32.5, vx: 0, vy: 0, vz: 0, savrul: null, yol: [] });
      const f = v.can > v.canMax * .66 ? 1 : v.can > v.canMax * .33 ? 2 : 3; if (f > this.kFaz) { this.kFaz = f; v.boss = { ...v.boss, guc: GUC[f - 1], ara: f === 3 ? 1 : 2 }; v.hal = 'dur'; v.ht = 2; v.sayi = 0; v.koruma = 2; this.sars = 1; cal('patla'); this.parla(v.x, v.y + 2, v.z, 0xff44ff, 40, 9, .3); this.gGelsin(f === 2 ? 2 + (this.gTop / 6 | 0) : 1 + (this.gTop / 6 | 0)); this.gCan(48.5, f === 2 ? 20.5 : 44.5); if (f === 3) { this.geceK = 1; this.hayatRenk(); } this.ui.duyuru(f === 2 ? 'Gece Kralı: Hiçhan böyle çekerdi! Gölgeler, bana!' : 'Gece Kralı: Gökten taş yağdırmayı da biliyorum!', 'uyari', 3.5); }
    }
  },
  gkralHud(r) {
    const o = this.oyuncu, l = r.hedef, sag = this.v.filter(v => v.ozel && v.can > 0 && v !== this.kahraman).sort((a, b) => uz(a, o) - uz(b, o)), n = sag.length + this.gBek.length; r.sure = null; r.evre = ['Karanlık köy', 'Kalenin avlusu', 'Sahte taht'][this.kisim];
    const golge = n ? `<br><b class="r">Gölge</b> ${n}` : '', G = () => { if (sag[0]) l.push({ x: sag[0].x, y: sag[0].y + 2.4, z: sag[0].z, r: '#ff6fce', ad: 'Gölge' }); };
    if (this.dogT > 0 || this.bitT > 0 || this.kucuk) { r.yazi = '<b>Güneş</b> senin'; return; }
    if (this.kisim === 0) { r.yazi = `<b>Fener</b> ${this.yanan.filter(q => q >= 1).length}/3${golge}`; FENERLER.forEach(([x, z], i) => { if (this.yanan[i] < 1) l.push({ x: x + .5, y: GY + 5.6, z: z + .5, r: '#ffc65a', ad: this.yanan[i] > 0 ? `%${this.yanan[i] * 100 | 0}` : 'Fener' }); }); G(); }
    else if (this.kisim === 1) { r.yazi = `<b>Güneş parçası</b> ${this.parcaN}/3${golge}`; if (!this.avlu) l.push({ x: 29, y: GY + 3, z: 32.5, r: '#ffc65a', ad: 'Kale' }); for (const a of this.gParca) if (a.yok <= 0) l.push({ x: a.x, y: a.y + 1.8, z: a.z, r: '#ffc65a', ad: 'Parça' }); G(); }
    else { r.yazi = `<b>Aşama</b> ${this.kFaz}/3${golge}`; if (this.savas && o.can < o.canMax * .5) { const a = this.alinan.filter(a => a.tur === 'can' && a.yok <= 0).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (a) l.push({ x: a.x, y: a.y + 1.6, z: a.z, r: '#7fe08a', ad: 'Can' }); } }
  },
};
