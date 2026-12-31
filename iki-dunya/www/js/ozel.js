// Oyuncunun kendi bölümleri: kayıt biçimi, paylaşım kodu, bölümün oynanışı, bölüm düzenleyici ve mod kuralları.
import * as THREE from '../lib/three.module.min.js';
import { GY, NY, NZ, BLOK, blok, durakY, carpar, gorur, sarayMod, ozelAyar, farkCikar, OZEL_ALAN } from './dunya.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';
import { metin, bossTemiz } from './boss.js';
export { metin };

const sik = (v, a, b) => Math.max(a, Math.min(b, v)), uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const HEDEF = { yildiz: ['Yıldızları topla', 'yıldız', 'yildiz'], bitis: ['Bitişe ulaş', 'bitiş kapısı', 'bitis'], dusman: ['Düşmanları yen', 'düşman', null], dayan: ['Süre bitene kadar dayan', 'düşman', null] };
export const TABAN = { duz: 'Düz ada', bos: 'Boş gökyüzü', koy: 'Köy', cayir: 'Gece çayırı', baris: 'Barış evreni' };
export const GOKLER = ['Akşam', 'Gece', 'Gündüz', 'Açık mavi', 'Kızıl', 'Uzay'];
export const NESNE = { bas: 'Başlangıç', bitis: 'Bitiş kapısı', yildiz: 'Yıldız', kayit: 'Kayıt noktası', koylu: 'Köylü', can: 'Yiyecek', balta: 'Taş balta', arbalet: 'Arbalet', kristal: 'Kristal tüfek', halka: 'Hız halkası', k: 'Kılıçlı muhafız', o: 'Okçu', s: 'Kalkanlı', u: 'Uçan muhafız', d: 'Dev', h: 'Hiçhan' };
const VAR = Object.prototype.hasOwnProperty;
const DUS = { k: { silah: 'pala', no: 0, can: 55, gucK: .75 }, o: { silah: 'arbalet', no: 1, can: 45, gucK: .75 }, s: { silah: 'pala', no: 2, can: 65, kalkan: 60, gucK: .75 }, u: { silah: 'arbalet', no: 3, can: 45, havaci: true, gucK: .75 }, d: { silah: 'pala', no: 2, can: 280, gucK: 1.8, dev: true, boyu: 1.6 }, h: { silah: 'parca', no: 0, can: 650, gucK: 1.3, dev: true, boyu: 1.35 }, b: {} }; // b: oyuncunun kendi boss'u, tanımı işaretin içinde durur
export const ENCOK = { dusman: 24, boss: 4, halka: 5, isaret: 120 };

// ---- mod kuralları ----
export const KURAL = { hiz: 1, zipla: 1, cekim: 1, ucus: 1, boy: 1, can: 1, iyi: 1, hasar: 1, dusHiz: 1, dusCan: 1, dusHasar: 1, dusBoy: 1, silah: 0, canCal: 0, patla: 0, fuze: 0 };
export const KURAL_AD = { hiz: ['Koşu hızın', .5, 2.5], zipla: ['Zıplaman', .5, 2.5], cekim: ['Yer çekimi', .25, 1.5], ucus: ['Uçuş hızın', .5, 2], boy: ['Boyun', .5, 2], can: ['Canın', .25, 5], iyi: ['İyileşmen', 0, 5], hasar: ['Vuruşun', .25, 5], dusHiz: ['Düşman hızı', .25, 2], dusCan: ['Düşman canı', .25, 5], dusHasar: ['Düşman vuruşu', 0, 5], dusBoy: ['Düşman boyu', .5, 2], silah: 'Bütün silahlar', canCal: 'Vurunca can kazan', patla: 'Yenilen düşman patlar', fuze: 'Sonsuz füze' };
export const ADIM = [0, .25, .5, .75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];
export function kuralTemiz(k) { const r = { ...KURAL }; for (const a in KURAL) { const q = KURAL_AD[a], v = Number(k?.[a]); if (!Number.isFinite(v)) continue; r[a] = Array.isArray(q) ? sik(v, q[1], q[2]) : v ? 1 : 0; } return r; }
export const kuralBos = k => Object.keys(KURAL).every(a => k[a] === KURAL[a]);

// ---- kayıt ve paylaşım kodu ----
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, coz64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export function farkKodla(l) { const o = [], v = n => { while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); }; let son = 0; for (const [i, n, t] of l) { v(i - son); v(n); o.push(t); son = i + n; } return b64(Uint8Array.from(o)); }
export function farkCoz(s) {
  const l = []; let u; try { u = coz64(s || ''); } catch { return l; } let p = 0, son = 0; const top = 64 * 64 * NY, v = () => { let n = 0, k = 0, b; do { b = u[p++] ?? 0; n |= (b & 127) << k; k += 7; } while (b & 128 && k < 28); return n; };
  while (p < u.length) { const i = son + v(), n = v(), t = u[p++]; if (!n || t === undefined || i + n > top) break; l.push([i, n, t]); son = i + n; } return l;
}
export function dokuTemiz(d) { const r = {}; for (const t in d || {}) if (+t > 0 && +t < 64 && /^[0-9a-f]{768}$/.test(d[t]?.p)) r[+t] = { p: d[t].p, isik: d[t].isik ? 1 : 0 }; return r; }
export function bolumTemiz(b) { // kayıttan ya da koddan gelen bölümü denetler
  const say = { bas: 0, halka: 0, dus: 0, boss: 0 }, isaret = []; for (const q of Array.isArray(b?.isaret) ? b.isaret : []) { if (!Array.isArray(q) || !(q[0] === 'b' || VAR.call(NESNE, q[0])) || isaret.length >= ENCOK.isaret) continue; const [t, x, y, z] = q, c = [x, y, z].map(Number); if (c.some(n => !Number.isFinite(n))) continue; if (t === 'bas' && say.bas++) continue; if (t === 'halka' && say.halka++ >= ENCOK.halka) continue; if (t === 'b' && say.boss++ >= ENCOK.boss) continue; if (DUS[t] && say.dus++ >= ENCOK.dusman) continue; isaret.push([t, sik(c[0] | 0, 1, 62), sik(c[1] | 0, 1, NY - 3), sik(c[2] | 0, 1, 62), ...(t === 'koylu' ? [metin(q[4], 90)] : t === 'b' ? [bossTemiz(q[4])] : [])]); }
  const f = farkCoz(typeof b?.fark === 'string' ? b.fark : ''), var_ = (o, k, d) => typeof k === 'string' && VAR.call(o, k) ? k : d;
  return { id: metin(b?.id, 24) || 'b' + Date.now().toString(36) + (Math.random() * 1e4 | 0), ad: metin(b?.ad, 28).trim() || 'Adsız bölüm', taban: var_(TABAN, b?.taban, 'duz'), renk: b?.renk ? 1 : 0, gok: sik(b?.gok | 0, 0, GOKLER.length - 1), hedef: var_(HEDEF, b?.hedef, 'yildiz'), kanat: b?.kanat === 0 ? 0 : 1, kural: b?.kural ? kuralTemiz(b.kural) : null, kuralAd: metin(b?.kuralAd, 24), giris: metin(b?.giris, 240), bitis: metin(b?.bitis, 240), fark: farkKodla(f), isaret, doku: dokuTemiz(b?.doku), enIyi: +b?.enIyi > 0 ? +b.enIyi : 0 };
}
export const kodYap = (tur, v) => 'IKD1' + b64(new TextEncoder().encode(JSON.stringify({ tur, v }))) + '.'; // nokta: kodun sonu, eksik kopyalanan kod buradan anlaşılır
export function kodOku(s) { try { const m = /IKD1([A-Za-z0-9+/=]+)\./.exec(String(s).replace(/\s+/g, '')); const q = JSON.parse(new TextDecoder().decode(coz64(m[1]))); return ['bolum', 'mod', 'doku', 'boss', 'kiyafet'].includes(q.tur) && q.v ? q : null; } catch { return null; } }
export const eksik = B => { const h = HEDEF[B.hedef], var_ = B.isaret.some(q => h[2] ? q[0] === h[2] : DUS[q[0]]); return var_ ? '' : `Bu hedef için en az bir ${h[1]} koymalısın`; };
export function ornekBolum() { // ilk açılışta gelen örnek: yıldızlı parkur
  const l = [], k = (x, y, z, t) => l.push([x + 64 * (z + 64 * y), 1, t]), d = (x, y, z, t, r = 1) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) k(x + a, y, z + b, t); }, yol = [[38, 14, 32], [42, 15, 34], [46, 16, 32], [49, 17, 28], [47, 18, 23], [42, 19, 20], [37, 20, 19], [32, 20, 20], [28, 21, 23], [25, 22, 27], [23, 22, 31]];
  yol.forEach(([x, y, z], i) => d(x, y, z, i === 4 ? BLOK.ZIPLAT : [BLOK.TAHTA, BLOK.MAVI, BLOK.PEMBE][i % 3])); d(20, 23, 35, BLOK.ALTIN, 2); d(27, 14, 38, BLOK.LAV); for (const [x, y, z] of [[22, 24, 37], [18, 24, 33]]) k(x, y, z, BLOK.FENER);
  const s = new Map(l.map(q => [q[0], q])); return bolumTemiz({ id: 'ornek', ad: 'Örnek: Yıldız parkuru', taban: 'bos', gok: 2, hedef: 'yildiz', kanat: 0, giris: 'Kanatların kapalı. Bloklardan zıplayarak bütün yıldızları topla. Pembe yaylar seni havaya fırlatır, lava basma.', bitis: 'Parkuru bitirdin! Şimdi Düzenle\'ye dokun, kendi yolunu ekle.', fark: farkKodla([...s.values()].sort((a, b) => a[0] - b[0])), isaret: [['bas', 32, 15, 32], ['koylu', 30, 15, 30, 'Yıldızlar yukarıda. Düşersen son bayraktan başlarsın.'], ['yildiz', 42, 16, 34], ['yildiz', 49, 18, 28], ['yildiz', 37, 21, 19], ['yildiz', 20, 24, 35], ['kayit', 42, 20, 20], ['can', 32, 21, 20]] });
}

export const ozelEkle = {
  // ---------- ortak: işaretleri sahneye koyar ----------
  isaretKur(oyunda) {
    const B = this.oz, ha = []; this.yildizTop = 0;
    B.isaret.forEach(([t, x, y, z, s], i) => {
      const X = x + .5, Z = z + .5; if (oyunda) for (let k = 0; k < 12 && y < NY - 3 && carpar(X, y, Z, .3, 1.7); k++) y++;
      if (t === 'bas') return; if (t === 'halka') { ha.push([X, y + 1.5, Z]); if (oyunda) return; }
      if (DUS[t]) { this.ozelDusman(t, X, y, Z, s); return; }
      if (t === 'koylu') { this.ekle('biz', 0, X, Z, { y, no: i % 5, sabit: true, kanatli: false, koruma: Infinity, soz: s, yon: Math.atan2(32 - X, 32 - Z) }); return; }
      this.koyAlinan(t, X, Z); const a = this.alinan[this.alinan.length - 1]; a.y = y; a.tek = true; if (t === 'yildiz') { a.yildiz = true; this.yildizTop++; } if (t === 'bitis' || t === 'kayit' || t === 'halka') a.sabit = true;
    });
    if (oyunda && ha.length) { this.halkaAc(ha); this.halka.forEach((h, i) => { h.gecti = i >= ha.length; }); }
  },
  ozelBas() { const b = this.oz.isaret.find(q => q[0] === 'bas'); if (b) return { x: b[1] + .5, y: b[2], z: b[3] + .5 }; const y = durakY(32, 32); return { x: 32.5, y: y < 0 ? GY + 1 : y, z: 32.5 }; },
  ozelDusman(c, x, y, z, b) {
    if (c === 'b') return this.bossKur(b, x, y, z);
    const T = DUS[c], v = this.ekle(c === 'h' ? 'imparator' : 'muhafiz', 1, x, z, { y, no: T.no, silah: T.silah, ozel: c, havaci: T.havaci, kanatli: !!T.havaci, kalkan: T.kalkan || 0, gucK: T.gucK, dev: T.dev, rol: 'ozel', oyuncu: false, bekle: 1, hal: 'dur', aci: Math.random() * 6.28, yuva: [x, y, z] });
    v.can = v.canMax = T.can * { Kolay: .85, Normal: 1, Zor: 1.25 }[this.zor.ad]; if (T.kalkan) v.model.kalkan(true); if (T.boyu) v.model.kok.scale.setScalar(T.boyu * this.kural.dusBoy); if (c === 'h' && this.durum !== 'kur') { v.ad = 'Hiçhan'; this.kahraman = v; } return v;
  },

  // ---------- oynanış ----------
  ozelBasla() {
    const B = this.oz, b = this.ozelBas(); this.oyuncu = this.ekle('oyuncu', 0, b.x, b.z, { y: b.y + .05 }); this.oyuncu.silahlar = ['kilic']; this.kayitYer = b; this.donus = []; this.yildizS = 0; this.bitiyor = false; this.isaretKur(true); this.dusTop = B.isaret.filter(q => DUS[q[0]]).length;
    const h = B.isaret.find(q => q[0] === (HEDEF[B.hedef][2] || 'k')) || [0, 32, 0, 32]; this.yaw = this.oyuncu.yon = Math.hypot(h[1] + .5 - b.x, h[3] + .5 - b.z) < 1 ? Math.PI / 2 : Math.atan2(h[1] + .5 - b.x, h[3] + .5 - b.z); this.bakY = undefined;
    evreAyar(B.hedef === 'dusman' || B.hedef === 'dayan' ? 2 : 0); const bas = () => this.ui.duyuru(HEDEF[B.hedef][0], 'iyi', 3); B.giris ? this.konus(B.ad, B.giris, ['Başla'], bas) : bas();
  },
  ozelDogur() { const o = this.oyuncu, k = this.kayitYer; Object.assign(o, { x: k.x, y: k.y + .05, z: k.z, vx: 0, vy: 0, vz: 0, ucus: false, savrul: null, koruma: 2 }); for (const v of this.v) if (v.ozel) v.uyan = false; this.bakY = undefined; },
  ozelDusun(v) {
    const o = this.oyuncu; v.dusman = null; if (o.can > 0) { const D = uz(v, o); if (this.oz.hedef === 'dayan' || v.can < v.canMax || (D < 18 && Math.abs(v.y - o.y) < (v.boss ? 14 : 8) && gorur(v.x, v.y + 1.4, v.z, o.x, o.y + 1.2, o.z))) v.uyan = true; else if (D > 34) v.uyan = false; } else v.uyan = false;
    if (v.uyan) { v.dusman = o; return ['savas', o]; } return Math.hypot(v.x - v.yuva[0], v.z - v.yuva[2]) > 2 ? ['git', v.yuva[0], v.yuva[2]] : ['dur'];
  },
  ozelUc(v, dt) {
    const o = this.oyuncu; if ((v.dusun -= dt) <= 0) { v.dusun = .4; this.ozelDusun(v); } v.ucus = true; v.yerde = false; v.aci += dt * .55; const u = v.uyan && o.can > 0, yk = v.boss && !v.silah.match(/arbalet|kristal/), R = yk ? 1.7 : 8, x = u ? o.x + Math.cos(v.aci) * R : v.yuva[0], z = u ? o.z + Math.sin(v.aci) * R : v.yuva[2], y = (u ? o.y + (yk ? .6 : 4.5) : v.yuva[1] + 1) + Math.sin(v.aci * 2.3) * (yk ? .4 : 1), a = 1 - Math.exp(-dt * 2.5), dx = x - v.x, dy = y - v.y, dz = z - v.z, D = Math.hypot(dx, dy, dz) || 1, q = Math.min(this.zor.hiz * 1.5 * this.kural.dusHiz * (v.boss ? v.boss.hiz : 1), D * 2);
    v.vx += (dx / D * q - v.vx) * a; v.vy += (dy / D * q - v.vy) * a; v.vz += (dz / D * q - v.vz) * a; v.dusman = u ? o : null; if (u) this.botSaldir(v, o, this.zor, dt);
  },
  ozelOldu(e) { if (this.mod !== 'ozel') return this[this.mod + 'Oldu'](e); e.sil = true; if (e.yar) return; if (e.boss) this.bossOldu(e); this.yenilen++; if (e === this.kahraman) this.kahraman = null; if (this.oz.hedef === 'dayan') this.donus.push([e.boss ? 20 : 7, e.ozel, ...e.yuva, e.boss]); if (Math.random() < .25 && durakY(e.x, e.z) >= 0) { this.koyAlinan('can', e.x, e.z); this.alinan[this.alinan.length - 1].tek = true; } },
  ozelBitir(k) { if (this.bitiyor) return; this.bitiyor = true; if (k && this.oz.bitis) return this.konus(this.oz.ad, this.oz.bitis, ['Bitir'], () => this.modBitir(true, 'ozel')); this.modBitir(k, 'ozel'); },
  ozelIsle(dt) {
    const B = this.oz, o = this.oyuncu; this.kalan = Math.max(0, this.kalan - dt); if (this.kalan <= 0) return this.ozelBitir(B.hedef === 'dayan'); const s = Math.ceil(this.kalan); if (s === 30 && this.uy30 !== this.toplam) { this.uy30 = this.toplam; this.ui.duyuru('Son 30 saniye!', 'uyari', 2.5); } if (s > 31) this.uy30 = 0;
    for (const d of this.donus) if ((d[0] -= dt) <= 0) this.ozelDusman(...d.slice(1)); this.donus = this.donus.filter(d => d[0] > 0);
    const bs = this.v.filter(v => v.can > 0 && (v.boss || v.ozel === 'h')); if (bs.length) this.kahraman = bs.sort((a, b) => uz(a, o) - uz(b, o))[0]; // can çubuğu en yakın boss'un
    if (o.can > 0) {
      const alt = o.yerde ? blok(Math.floor(o.x), Math.floor(o.y - .1), Math.floor(o.z)) : 0;
      if (alt === BLOK.LAV && (this.lavT = (this.lavT || 0) - dt) <= 0) { this.lavT = .4; this.parla(o.x, o.y + .2, o.z, 0xff7a2a, 8, 4); this.hasar(o, 14, null); if (o.can > 0) { o.vy = 6; o.yerde = false; } }
      if (alt === BLOK.ZIPLAT && o.can > 0) { o.vy = 15; o.yerde = false; cal('kanat'); this.parla(o.x, o.y + .1, o.z, 0xff8fd8, 10, 5); }
      for (const a of this.alinan) if (a.sabit && Math.hypot(a.x - o.x, a.z - o.z) < 1.6 && Math.abs(a.y - o.y) < 2.4) { if (a.tur === 'kayit' && this.kayitA !== a) { this.kayitA = a; this.kayitYer = { x: a.x, y: a.y, z: a.z }; cal('seviye'); this.parla(a.x, a.y + 1, a.z, 0x8ff0c8, 20, 5); this.ui.duyuru('Kayıt noktası! Düşersen buradan başlarsın', 'iyi', 2.5); } if (a.tur === 'bitis' && B.hedef === 'bitis') return this.ozelBitir(true); }
      for (const v of this.v) if (v.soz && uz(v, o) < 2.8 && Math.abs(v.y - o.y) < 3 && !(this.zaman - v.sozT < 8)) { v.sozT = this.zaman; this.ui.duyuru('Köylü: ' + v.soz, 'iyi', Math.max(3, v.soz.length * .07)); }
    }
    if (B.hedef === 'yildiz' && this.yildizTop && this.yildizS >= this.yildizTop) this.ozelBitir(true); if (B.hedef === 'dusman' && this.dusTop && !this.v.some(v => v.ozel && v.can > 0)) this.ozelBitir(true);
  },
  yildizAl(a) { a.yok = Infinity; this.yildizS++; cal('seviye'); this.parla(a.x, a.y + .8, a.z, 0xffd23f, 24, 6); this.ui.duyuru(`Yıldız ${this.yildizS}/${this.yildizTop}`, 'iyi', 1.6); },
  ozelHud(r) {
    const B = this.oz, o = this.oyuncu, l = r.hedef, yak = f => f.sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y, a.z - o.z) - Math.hypot(b.x - o.x, b.y - o.y, b.z - o.z))[0]; r.evre = B.ad;
    const dus = () => { const e = yak(this.v.filter(v => v.ozel && v.can > 0 && v !== this.kahraman)); if (e) l.push({ x: e.x, y: e.y + 2.6, z: e.z, r: '#ff6fce', ad: 'Düşman' }); };
    if (B.hedef === 'yildiz') { r.yazi = `<b>Yıldız</b> ${this.yildizS}/${this.yildizTop}`; const a = yak(this.alinan.filter(a => a.yildiz && a.yok <= 0)); if (a) l.push({ x: a.x, y: a.y + 1.6, z: a.z, r: '#ffd23f', ad: 'Yıldız' }); }
    else if (B.hedef === 'bitis') { r.yazi = '<b>Bitişe ulaş</b>'; const a = yak(this.alinan.filter(a => a.tur === 'bitis')); if (a) l.push({ x: a.x, y: a.y + 3, z: a.z, r: '#8ff0c8', ad: 'Bitiş' }); }
    else if (B.hedef === 'dusman') { r.yazi = `<b>Yenilen</b> ${this.yenilen}/${this.dusTop}`; dus(); } else { r.yazi = `<b>Dayan!</b><br>Yenilen ${this.yenilen}`; dus(); }
  },

  // ---------- düzenleyici ----------
  kurBasla(B, zor, kam) {
    this.temizle(); this.mod = 'kur'; this.zor = zor; this.oz = B; ozelAyar({ ...B, liste: farkCoz(B.fark) }); sarayMod(7); this.sarayda = true; this.dunya.kur(); this.durum = 'kur'; Object.assign(this, { evre: 0, kay: 0, sars: 0, kalan: 300, toplam: 600, kilit: null });
    this.kurS = { geri: [], sec: this.kurS?.sec || { b: BLOK.CIM }, firca: 1, kirli: false }; const b = this.ozelBas(); if (kam && this.kurKam) Object.assign(this, { yaw: this.kurKam.yaw, pitch: this.kurKam.pitch }); else { this.kurKam = { x: b.x - 9, y: b.y + 7, z: b.z }; this.yaw = Math.PI / 2; this.pitch = .5; }
    if (!this.hayalet) { this.hayalet = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)), new THREE.LineBasicMaterial({ color: 0xffffff, fog: false })); this.sahne.add(this.hayalet); }
    this.isaretYenile(); evreAyar(0);
  },
  isaretYenile() { this.temizle(); const b = this.ozelBas(); this.oyuncu = this.ekle('oyuncu', 0, b.x, b.z, { y: b.y }); this.oyuncu.silahlar = ['kilic']; this.isaretKur(false); },
  kurBitir() { this.kurKaydet(); this.kurKam.yaw = this.yaw; this.kurKam.pitch = this.pitch; if (this.hayalet) this.hayalet.visible = false; },
  kurKaydet() { if (this.durum === 'kur' || this.kurS?.kirli) { this.oz.fark = farkKodla(farkCikar()); this.kurS.kirli = false; } return this.oz; },
  kurAdim(dt) {
    const k = this.kurKam, hs = .0052; this.yaw -= giris.donX * hs; this.pitch = sik(this.pitch + giris.donY * hs, -1.45, 1.45); giris.donX = giris.donY = 0; giris.ziplaBas = 0;
    const f = [Math.sin(this.yaw), Math.cos(this.yaw)], H = 11 * dt; k.x = sik(k.x + (f[0] * giris.y - f[1] * giris.x) * H, -14, 78); k.z = sik(k.z + (f[1] * giris.y + f[0] * giris.x) * H, -14, 78); k.y = sik(k.y + ((giris.zipla ? 1 : 0) - (giris.alcal ? 1 : 0)) * H * .8, 1, 56);
    if (giris.dokunus) { const { x, y } = giris.dokunus; giris.dokunus = null; const v = new THREE.Vector3(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(this.kamera).sub(this.kamera.position).normalize(); this.kurEt('koy', this.kurIsin([v.x, v.y, v.z])); }
    const r = this.kurR = this.kurIsin(); this.hayalet.visible = true; const q = r.i !== undefined ? this.oz.isaret[r.i].slice(1, 4) : r.once; this.hayalet.position.set(q[0] + .5, q[1] + .5, q[2] + .5); this.hayalet.scale.setScalar(this.kurS.sec.b && r.i === undefined ? this.kurS.firca : 1); this.hayalet.material.color.setHex(r.i !== undefined ? 0xffd23f : this.kurIc(q) ? 0xffffff : 0xff5a3c);
  },
  kurKamera() { const c = this.kamera, k = this.kurKam, p = this.pitch, cp = Math.cos(p); if (c.fov !== 62) { c.fov = 62; c.updateProjectionMatrix(); } c.position.set(k.x, k.y, k.z); c.lookAt(k.x + Math.sin(this.yaw) * cp, k.y - Math.sin(p), k.z + Math.cos(this.yaw) * cp); c.updateMatrixWorld(); },
  kurIc: ([x, y, z]) => x >= OZEL_ALAN.x0 && x <= OZEL_ALAN.x1 && z >= OZEL_ALAN.x0 && z <= OZEL_ALAN.x1 && y >= 1 && y <= OZEL_ALAN.y1,
  kurIsin(d) { // bakılan blok, önündeki boş yer ve varsa işaret
    const k = this.kurKam, cp = Math.cos(this.pitch); d ||= [Math.sin(this.yaw) * cp, -Math.sin(this.pitch), Math.cos(this.yaw) * cp]; let once = null; const yer = t => [Math.floor(k.x + d[0] * t), Math.floor(k.y + d[1] * t), Math.floor(k.z + d[2] * t)];
    for (let t = .5; t < 60; t += .05) { const q = yer(t), X = k.x + d[0] * t, Y = k.y + d[1] * t, Z = k.z + d[2] * t, i = this.oz.isaret.findIndex(m => Math.hypot(m[1] + .5 - X, m[3] + .5 - Z) < .5 && Y > m[2] && Y < m[2] + 1.8); if (i >= 0) return { i, once: once || q }; if (blok(...q)) return { vur: q, once: once || q }; once = q; } return { once: yer(7) };
  },
  kurEt(is, r = this.kurR) { // koy, sil, boya
    if (!r || this.durum !== 'kur') return; const S = this.kurS, B = this.oz, eski = [], g = { b: eski, i: null }, sec = S.sec, dus = q => !!DUS[q[0]];
    const kutu = (m, f) => { const R = (S.firca - 1) / 2; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) { const q = [m[0] + a, m[1] + b, m[2] + c]; if (this.kurIc(q)) f(...q); } }, yaz = (x, y, z, t) => { const e = blok(x, y, z); if (e === t) return; eski.push([x, y, z, e]); this.dunya.yaz(x, y, z, t); };
    if (is === 'sil') { if (r.i !== undefined) { g.i = B.isaret.map(q => [...q]); B.isaret.splice(r.i, 1); this.isaretYenile(); cal('carpma'); } else if (r.vur) { kutu(r.vur, (x, y, z) => { if (blok(x, y, z)) yaz(x, y, z, 0); }); if (eski.length) { const [x, y, z] = r.vur; this.parla(x + .5, y + .5, z + .5, 0xd9c4a0, 5, 3); cal('carpma'); } } }
    else if (is === 'boya') { if (!sec.b) return this.ui.duyuru('Boyamak için bir blok seç', 'uyari', 1.6); if (r.vur) { kutu(r.vur, (x, y, z) => { if (blok(x, y, z)) yaz(x, y, z, sec.b); }); if (eski.length) cal('al'); } }
    else if (sec.b) { kutu(r.once, (x, y, z) => { if (!blok(x, y, z)) yaz(x, y, z, sec.b); }); if (eski.length) cal('insa'); else if (!this.kurIc(r.once)) this.ui.duyuru('Burası alanın dışı', 'uyari', 1.4); }
    else { const q = r.once, t = sec.n; if (!this.kurIc(q) || r.i !== undefined) return this.ui.duyuru(r.i !== undefined ? 'Burada zaten bir nesne var' : 'Burası alanın dışı', 'uyari', 1.6);
      const dol = B.isaret.length >= ENCOK.isaret ? 'Nesne sınırı doldu' : DUS[t] && B.isaret.filter(dus).length >= ENCOK.dusman ? `En çok ${ENCOK.dusman} düşman koyabilirsin` : t === 'b' && B.isaret.filter(m => m[0] === 'b').length >= ENCOK.boss ? `En çok ${ENCOK.boss} boss koyabilirsin` : t === 'halka' && B.isaret.filter(m => m[0] === 'halka').length >= ENCOK.halka ? `En çok ${ENCOK.halka} halka koyabilirsin` : ''; if (dol) return this.ui.duyuru(dol, 'uyari', 2);
      g.i = B.isaret.map(m => [...m]); if (t === 'bas') B.isaret = B.isaret.filter(m => m[0] !== 'bas'); const m = [t, ...q, ...(t === 'koylu' ? [''] : t === 'b' ? [bossTemiz(sec.v)] : [])]; B.isaret.push(m); this.isaretYenile(); cal('al'); if (t === 'koylu') this.ui.koyluSoz?.(m); }
    if (eski.length || g.i) { S.geri.push(g); if (S.geri.length > 80) S.geri.shift(); S.kirli = true; }
  },
  kurGeri() { const g = this.kurS.geri.pop(); if (!g) return this.ui.duyuru('Geri alınacak bir şey yok', 'iyi', 1.4); for (const q of g.b.reverse()) this.dunya.yaz(...q); if (g.i) { this.oz.isaret = g.i; this.isaretYenile(); } this.kurS.kirli = true; cal('dugme'); },

  // ---------- mod kuralları ----------
  kuralAdim() { const o = this.oyuncu, K = this.kural; if (this.kuralO === o) return; this.kuralO = o; if (K.silah && o.silahlar && this.mod !== 'hichan' && this.mod !== 'halka') for (const s of ['balta', 'arbalet', 'kristal']) if (!o.silahlar.includes(s)) o.silahlar.push(s); },
};
