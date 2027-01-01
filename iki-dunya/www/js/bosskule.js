// Boss Kulesi: her katta daha güçlü bir boss, her kattan sonra bir güç seçimi.
import { GY, durakY } from './dunya.js';
import { kuralBos } from './ozel.js';
import { bossTemiz } from './boss.js';
import { HAK, saat } from './hayat.js';
import { cal, evreAyar } from './ses.js';

const rast = (a, b) => a + Math.random() * (b - a), karistir = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
export const KAT = { 1: 2, 2: 3, 3: 4, 5: 6, 10: 10, 15: 14, 20: 18 }; // seçilen dakikaya göre kat sayısı
const TEMA = [{ gok: 2, ad: 'Taş kat' }, { gok: 3, ad: 'Buz katı' }, { gok: 0, ad: 'Orman katı' }, { gok: 4, ad: 'Kor katı' }, { gok: 5, ad: 'Yıldız katı' }];
const R = (giysi, sus, ten, goz) => ({ giysi, sus, ten, goz });
const BOSS = [
  { ad: 'Paslı Bekçi', soz: 'Buradan yukarı çıkamazsın.', kafa: 'migfer', yuz: 'cizgi', govde: 'zirh', silah: 'pala', renk: R('753', 'b84', '333', 'fd4'), boy: 1.5, guc: ['darbe', 'hamle', 'kalkan'] },
  { ad: 'Taş Yutan', soz: 'Acıktım!', kafa: 'boynuz', yuz: 'dis', govde: 'kemik', silah: 'balta', renk: R('665', 'dc9', '443', 'f64'), boy: 2, guc: ['yagmur', 'darbe', 'iyiles'] },
  { ad: 'Sarmaşık Ana', soz: 'Köklerim seni bulur.', kafa: 'tac', yuz: 'iki', govde: 'cuppe', silah: 'kristal', renk: R('252', '9e5', '363', 'ff8'), boy: 1.75, halka: 1, guc: ['cek', 'halka', 'iyiles', 'yardim'] },
  { ad: 'Kırağı', soz: 'Biraz serinle.', kafa: 'kukuleta', yuz: 'tek', govde: 'cuppe', silah: 'arbalet', renk: R('48b', 'dff', '236', 'fff'), boy: 1.5, kanat: 1, ucar: 1, guc: ['firlat', 'isinlan', 'halka'] },
  { ad: 'Çift Boynuz', soz: 'Koş bakalım!', kafa: 'boynuz', yuz: 'kizgin', govde: 'zirh', silah: 'balta', renk: R('a32', 'fd4', '311', 'ff6'), boy: 1.75, hiz: 1.25, guc: ['hamle', 'darbe', 'firlat'] },
  { ad: 'Fısıltı', soz: 'Arkana bak.', kafa: 'kulak', yuz: 'iki', govde: 'sade', silah: 'kilic', renk: R('224', '88d', '113', '7ff'), boy: 1.25, hiz: 1.5, pelerin: 1, guc: ['isinlan', 'hamle', 'firlat', 'yardim'] },
  { ad: 'Demir Yağmur', soz: 'Gökyüzü benim.', kafa: 'migfer', yuz: 'cizgi', govde: 'zirh', silah: 'arbalet', renk: R('346', 'f85', '223', 'f55'), boy: 1.5, kanat: 1, ucar: 1, guc: ['fuze', 'yagmur', 'firlat'] },
  { ad: 'Köz Dişli', soz: 'Kül olacaksın!', kafa: 'boynuz', yuz: 'dis', govde: 'kemik', silah: 'pala', renk: R('411', 'f72', '221', 'fc3'), boy: 2, guc: ['yagmur', 'halka', 'hamle', 'darbe'] },
  { ad: 'Yıldız Toplayan', soz: 'Senin ışığını da alacağım.', kafa: 'tac', yuz: 'tek', govde: 'cuppe', silah: 'kristal', renk: R('315', 'fbf', '213', 'fff'), boy: 1.75, halka: 1, kanat: 1, ucar: 1, guc: ['cek', 'firlat', 'halka', 'isinlan', 'kalkan'] },
].map(bossTemiz);
export const EFENDI = bossTemiz({ ad: 'Kule Efendisi', soz: 'Tepeye kadar geldin. Şimdi düş!', kafa: 'tac', yuz: 'kizgin', govde: 'zirh', silah: 'balta', renk: R('112', 'fc4', '224', 'f4c'), boy: 2.5, pelerin: 1, halka: 1, guc: ['darbe', 'hamle', 'yagmur', 'firlat', 'cek', 'yardim'] });
const silah = (k, ad, yazi) => ({ ad, yazi, olur: g => !g.oyuncu.silahlar.includes(k), al(g) { g.oyuncu.silahlar.push(k); g.silahSec(k); } });
export const GUCLER = {
  hiz: { ad: 'Hızlı Koşu', yazi: 'Yüzde 15 daha hızlı koşarsın.', enCok: 3, al: g => { g.kural.hiz *= 1.15; } },
  vurus: { ad: 'Sert Vuruş', yazi: 'Bütün silahların yüzde 25 daha sert vurur.', enCok: 5, al: g => { g.kural.hasar *= 1.25; } },
  can: { ad: 'Büyük Kalp', yazi: 'Canın 30 artar.', enCok: 5, al: g => { g.oyuncu.canMax += 30; } },
  zirh: { ad: 'Kalın Deri', yazi: 'Yüzde 15 daha az hasar alırsın.', enCok: 3, al: g => { g.kural.dusHasar *= .85; } },
  ates: { ad: 'Ateşli Silah', yazi: 'Vurduğun düşman 3 saniye yanar.', enCok: 3 },
  buz: { ad: 'Buz Darbesi', yazi: 'Her 8. vuruşun boss\'u bir an dondurur.', enCok: 2 },
  cift: { ad: 'Çift Zıplama', yazi: 'Havada bir kez daha zıplarsın.', enCok: 1, olur: g => !g.oz.kanat },
  kanat: { ad: 'Kanatlar', yazi: 'Havada Zıpla\'ya dokununca uçarsın, füze atarsın.', enCok: 1, olur: g => !g.kg.cift && g.kat >= 2, al: g => { g.oz.kanat = 1; g.oyuncu.kanatli = true; } },
  emme: { ad: 'Can Emme', yazi: 'Verdiğin hasarın bir kısmı sana can olur.', enCok: 1, olur: g => !g.kural.canCal, al: g => { g.kural.canCal = 1; } },
  iyi: { ad: 'Çabuk İyileşme', yazi: 'Canın iki kat hızlı dolar.', enCok: 2, al: g => { g.kural.iyi *= 2; } },
  dost: { ad: 'Yol Arkadaşı', yazi: 'Arbaletli bir köylü yanında savaşır.', enCok: 2, al: g => g.kuleDost() },
  hak: { ad: 'Yeni Hak', yazi: 'Bir kez daha düşebilirsin.', enCok: 3, al: g => { g.hak++; } },
  balta: silah('balta', 'Taş Balta', 'Ağır ve sert yakın silah.'), tufek: silah('kristal', 'Kristal Tüfek', 'Çok hızlı ateş eden silah.'),
};

export const kuleEkle = {
  bkuleOz: () => ({ ad: 'Boss Kulesi', taban: 'kule', renk: 0, gok: 2, tema: 0, kanat: 0, hedef: 'dayan', liste: [], isaret: [] }),
  bkuleBasla(dk, benim) {
    this.katTop = KAT[dk] || Math.max(2, dk); Object.assign(this, { kuralT: kuralBos(this.kural), kat: 0, gecilenKat: 0, hak: HAK[this.zor.ad], olduB: false, kg: {}, ciftV: 0, gecT: 0, vurS: 0, sanKat: 0 }); this.kayitYer = { x: 20.5, y: GY + 1, z: 32.5 };
    this.oyuncu = this.ekle('oyuncu', 0, 20.5, 32.5, { y: GY + 1.05, kanatli: false }); this.oyuncu.silahlar = ['kilic', 'arbalet']; this.yaw = this.oyuncu.yon = Math.PI / 2; this.bakY = undefined;
    const l = karistir([...BOSS]), s = karistir((benim || []).map(bossTemiz)); this.katB = Array.from({ length: this.katTop }, (_, i) => i === this.katTop - 1 ? EFENDI : (i % 3 === 1 && s.length ? s.pop() : l[i % l.length])); this.katKur();
  },
  katKur() { // sıradaki kat: arena, boss ve yiyecek
    const o = this.oyuncu, i = this.kat++, N = this.katTop, p = N > 1 ? i / (N - 1) : 1, T = i % TEMA.length, kendi = !BOSS.includes(this.katB[i]) && i < N - 1; if (i) { this.oz.tema = T; this.oz.gok = TEMA[T].gok; this.dunya.kur(); }
    this.v = this.v.filter(v => { const k = !v.takim; if (!k) v.model.sil(); return k; }); for (const a of this.alinan) a.m.removeFromParent(); this.alinan = []; this.mermi = []; this.fuze = []; this.dusen = [];
    for (const v of this.v) { Object.assign(v, { x: 20.5 - (v.oyuncu ? 0 : 2), y: GY + 1.05, z: 32.5 + (v.oyuncu ? 0 : (v.no % 2 ? 2 : -2)), vx: 0, vy: 0, vz: 0, ucus: false, savrul: null, dusman: null, yol: [], yolT: 0 }); if (v.can > 0) v.can = v.canMax; } o.koruma = 1.5; this.yaw = o.yon = Math.PI / 2; this.pitch = .16; this.bakY = undefined;
    const b = this.katB[i], sn = this.toplam / N, c = { ...b, vurus: .38 + p, ara: Math.min(3, 1 + Math.round(p * 2)), guc: kendi ? b.guc : b.guc.slice(0, 2 + Math.round(p * 4)) }, v = this.bossKur(c, 44.5, GY + 1.05 + (b.ucar ? 5 : 0), 32.5);
    v.can = v.canMax = sn * (12 + 18 * p) * { Kolay: .8, Normal: 1, Zor: 1.2 }[this.zor.ad]; v.uyan = true; v.ht = 2.5; this.kahraman = v; this.gecT = 0; for (const z of [20, 45]) { this.koyAlinan('can', 32.5, z + .5); this.alinan[this.alinan.length - 1].tek = true; }
    this.katHasar = false; this.sanT = 0; evreAyar(i === N - 1 ? 3 : 2); this.ui.duyuru(`${this.kat}. kat: ${b.ad}`, 'bomba', 3);
  },
  kuleDost() { const n = this.v.filter(v => v.dost).length, v = this.ekle('biz', 0, 18.5, 30.5 + n * 4, { y: GY + 1.05, no: n + 1, silah: 'arbalet', dost: true, kanatli: false }); v.can = v.canMax = 110; },
  gucSec() {
    const olur = karistir(Object.keys(GUCLER).filter(k => { const q = GUCLER[k]; return (this.kg[k] || 0) < (q.enCok || 1) && (!q.olur || q.olur(this)); })), l = olur.slice(0, 3); if (this.kat === 1 && !l.some(k => k === 'balta' || k === 'tufek')) l[2] = Math.random() < .5 ? 'balta' : 'tufek';
    this.konus(`${this.kat}. kat bitti`, 'Bir güç seç. Sıradaki katta canın dolu başlarsın.', l.map(k => [GUCLER[k].ad + (this.kg[k] ? ` ${this.kg[k] + 1}` : ''), GUCLER[k].yazi]), i => { const k = l[i]; this.kg[k] = (this.kg[k] || 0) + 1; GUCLER[k].al?.(this); cal('seviye'); this.katKur(); });
  },
  bkuleOldu(e) { if (e.dost) { e.dogus = 7; return; } e.sil = true; if (e.yar || !e.boss) return; this.bossOldu(e); this.yenilen++; this.gecilenKat = this.kat; this.kahraman = null; this.gecT = 1.8; const o = this.oyuncu; o.koruma = 3; if (!this.katHasar) { this.ist.kusursuz++; o.canMax += 15; cal('seri6'); this.ui.duyuru('Kusursuz kat! Canın 15 arttı', 'bomba', 2.4); } },
  kuleVurdu(e) { if (this.kg.ates) { e.yanik = 3; } if (this.kg.buz && e.boss && ++this.vurS >= 8) { this.vurS = 0; e.don = .7 + this.kg.buz * .5; this.parla(e.x, e.y + 1.2, e.z, 0x9ff0ff, 22, 5); cal('kristal'); } },
  bkuleIsle(dt) {
    if (this.gecT > 0) { if ((this.gecT -= dt) <= 0) { if (this.kat >= this.katTop) this.modBitir(true, 'bkule'); else if (this.oyuncu.can > 0) this.gucSec(); else this.gecT = .2; } return; }
    this.kalan = Math.max(0, this.kalan - dt); if (this.kalan <= 0) return this.modBitir(false, 'sure'); if (this.hakAdim('bkule')) return; if (Math.ceil(this.kalan) === 30 && this.uy30 !== this.toplam) { this.uy30 = this.toplam; this.ui.duyuru('Son 30 saniye!', 'uyari', 2.5); } if (this.kalan > 31) this.uy30 = 0;
    for (const v of this.v) if (v.yanik > 0 && v.can > 0) { v.yanik -= dt; if (Math.random() < dt * 14) this.parla(v.x + rast(-.4, .4), v.y + rast(.3, 1.8), v.z + rast(-.4, .4), 0xff8a2a, 1, 2); if ((v.yanK = (v.yanK || 0) - dt) <= 0) { v.yanK = .5; const s = v.savrul; this.hasar(v, 3 + this.kg.ates * 2, null); v.savrul = s; } }
    const v = this.kahraman; if (v?.can > 0 && !v.havaci && (v.y < GY - 1 || durakY(v.x, v.z) < 0)) { if ((v.bosT = (v.bosT || 0) + dt) > 1) { v.bosT = 0; Object.assign(v, { x: 32.5, y: GY + 1.05, z: 32.5, vx: 0, vy: 0, vz: 0, savrul: null }); } } else if (v) v.bosT = 0; // boss kuleden düşerek ölmez
  },
  bkuleHud(r) { const g = Object.keys(this.kg || {}).length; r.evre = `Kat ${this.kat}/${this.katTop}`; r.yazi = `<b>Süre</b> ${saat(this.kalan)}<br><b>Kat</b> ${this.kat}/${this.katTop}<br><b class="r">Hak</b> ${this.hak}${g ? `<br>${Object.entries(this.kg).slice(-3).map(([k, n]) => GUCLER[k].ad + (n > 1 ? ' ' + n : '')).join('<br>')}` : ''}`; },
};
