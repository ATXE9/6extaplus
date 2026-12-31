// Oyuncunun kendi boss'ları ve karakterinin kıyafeti: seçenekler, kayıt denetimi, savaş davranışı.
import { durakY, carpar, gorur } from './dunya.js';
import { cal } from './ses.js';

const sik = (v, a, b) => Math.max(a, Math.min(b, v)), rast = (a, b) => a + Math.random() * (b - a), uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), VAR = Object.prototype.hasOwnProperty;
export const metin = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>&"]/g, ' ').slice(0, n);
const sec = (o, k, d) => typeof k === 'string' && VAR.call(o, k) ? k : d, renkMi = r => typeof r === 'string' && /^[0-9a-f]{3}$/.test(r);

export const B_KAFA = { boynuz: 'Boynuzlu', tac: 'Taçlı', kukuleta: 'Kukuletalı', migfer: 'Miğferli', kulak: 'Sivri kulaklı', bos: 'Düz' };
export const B_YUZ = { kizgin: 'Kızgın gözler', iki: 'İki göz', tek: 'Tek göz', cizgi: 'Işık çizgileri', dis: 'Dişli ağız' };
export const B_GOVDE = { zirh: 'Zırh', cuppe: 'Cüppe', sade: 'Sade', kemik: 'Kemikli' };
export const B_SILAH = { pala: 'Pala', balta: 'Taş balta', kilic: 'Tahta kılıç', arbalet: 'Arbalet', kristal: 'Kristal tüfek' };
export const B_RENK = { giysi: 'Giysi', sus: 'Süs', ten: 'Ten', goz: 'Göz ve ışık' };
export const B_EK = { pelerin: 'Pelerin', kanat: 'Kanat', halka: 'Dönen halka', ucar: 'Uçarak savaşır' };
export const B_GUC = { firlat: 'Parça yağmuru', halka: 'Halka ateşi', darbe: 'Yer darbesi', hamle: 'Hızlı hamle', yagmur: 'Gökten taş', cek: 'Kendine çek', isinlan: 'Işınlan', yardim: 'Asker çağır', kalkan: 'Kalkan', iyiles: 'İyileş', fuze: 'Güdümlü füze' };
export const B_SAYI = { boy: ['Boyu', [.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3]], can: ['Canı', [100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000]], hiz: ['Hızı', [.5, .75, 1, 1.25, 1.5, 2]], vurus: ['Vuruşu', [.5, .75, 1, 1.5, 2, 3]], ara: ['Güç sıklığı', [1, 2, 3]] };
const yakin = (L, v, d) => { v = Number(v); return Number.isFinite(v) ? L.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a) : d; };
export function bossTemiz(b) {
  const g = {}, r = b?.renk || {}, D = { giysi: '317', sus: 'fd4', ten: '223', goz: 'f55' }; for (const k in B_GUC) if (Array.isArray(b?.guc) && b.guc.includes(k)) g[k] = 1;
  const o = { id: metin(b?.id, 24) || 's' + Date.now().toString(36) + (Math.random() * 1e4 | 0), ad: metin(b?.ad, 20).trim() || 'Adsız boss', soz: metin(b?.soz, 80), kafa: sec(B_KAFA, b?.kafa, 'boynuz'), yuz: sec(B_YUZ, b?.yuz, 'kizgin'), govde: sec(B_GOVDE, b?.govde, 'zirh'), silah: sec(B_SILAH, b?.silah, 'pala'), renk: {}, guc: Object.keys(g) };
  for (const k in B_RENK) o.renk[k] = renkMi(r[k]) ? r[k] : D[k]; for (const k in B_EK) o[k] = b?.[k] ? 1 : 0; for (const k in B_SAYI) o[k] = yakin(B_SAYI[k][1], b?.[k], { boy: 1.75, can: 750, hiz: 1, vurus: 1, ara: 2 }[k]); return o;
}
export const ornekBosslar = () => [
  { id: 'ornek1', ad: 'Kor Kral', soz: 'Bu topraklar yanacak!', kafa: 'tac', yuz: 'kizgin', govde: 'zirh', silah: 'balta', renk: { giysi: '811', sus: 'f94', ten: '223', goz: 'fd4' }, pelerin: 1, boy: 2, can: 1000, guc: ['darbe', 'hamle', 'yagmur'] },
  { id: 'ornek2', ad: 'Buz Cadısı', soz: 'Donacaksın.', kafa: 'kukuleta', yuz: 'tek', govde: 'cuppe', silah: 'kristal', renk: { giysi: '156', sus: '6ed', ten: '118', goz: 'fff' }, kanat: 1, halka: 1, ucar: 1, boy: 1.5, can: 750, guc: ['firlat', 'halka', 'isinlan', 'yardim'] }].map(bossTemiz);

export const K_RENK = { sapka: 'Şapka', sapkaS: 'Şapka süsü', sac: 'Saç', ten: 'Ten', goz: 'Göz', mont: 'Mont', montS: 'Mont şeridi', atki: 'Atkı', eldiven: 'Eldiven', pantolon: 'Pantolon', ayakkabi: 'Ayakkabı', kanat1: 'Kanat içi', kanat2: 'Kanat ucu' };
export const K_BASLIK = { bere: 'Bere', kasket: 'Kasket', tac: 'Taç', boynuz: 'Boynuz', kulak: 'Kedi kulağı', yok: 'Şapkasız' };
export const K_RESIM = { yuz: 'Yüz', on: 'Mont önü', sirt: 'Mont sırtı' };
export function kiyafetTemiz(k) { const o = { baslik: sec(K_BASLIK, k?.baslik, 'bere'), renk: {}, resim: {} }; for (const a in K_RENK) if (renkMi(k?.renk?.[a])) o.renk[a] = k.renk[a]; for (const a in K_RESIM) if (/^([0-9a-f]{3}|\.{3}){256}$/.test(k?.resim?.[a]) && /[0-9a-f]/.test(k.resim[a])) o.resim[a] = k.resim[a]; return o; }
export const kiyafetBos = k => k.baslik === 'bere' && !Object.keys(k.renk).length && !Object.keys(k.resim).length;

const RENK = r => parseInt([...r].map(c => c + c).join(''), 16), ARA = [0, 5, 3.2, 1.8];
export const bossEkle = {
  bossKur(b, x, y, z) {
    const Z = this.zor.ad, k = b.boy * this.kural.dusBoy, v = this.ekle('boss', 1, x, z, { y, no: b, boss: b, ad: b.ad, silah: b.silah, ozel: 'b', kanatli: !!b.kanat, havaci: !!b.ucar, gucK: b.vurus * { Kolay: .7, Normal: 1, Zor: 1.3 }[Z], rol: 'ozel', oyuncu: false, bekle: 1, hal: 'dur', ht: 2, sayi: 0, boyK: k, aci: Math.random() * 6.28, yuva: [x, y, z] });
    v.can = v.canMax = b.can * { Kolay: .85, Normal: 1, Zor: 1.25 }[Z]; v.model.kok.scale.setScalar(k); return v;
  },
  bossYurut(v, dt) { if (v.havaci) this.ozelUc(v, dt); else { v.ucus = false; this.bot(v, dt); } },
  bossAdim(v, dt) {
    const o = this.oyuncu, b = v.boss, D = uz(v, o), H = v.gucK, isik = RENK(b.renk.goz), hal = (h, t, e) => { v.hal = h; v.ht = t; v.at = .4; Object.assign(v, e); }, bit = () => hal('dur', ARA[b.ara] * rast(.8, 1.2)); if (v.boyK >= 1.5) v.savrul = null;
    if (o.can <= 0 || (v.hal === 'dur' && !v.uyan)) { if (v.hal !== 'dur') bit(); return this.bossYurut(v, dt); }
    if (!v.dedi) { v.dedi = true; cal('alarm'); this.ui.duyuru(b.soz ? `${b.ad}: ${b.soz}` : `${b.ad} seni gördü!`, 'uyari', 3); } v.ht -= dt; const yer = durakY(v.x, v.z), zemin = yer < 0 ? v.yuva[1] : yer, menzil = 3.4 + v.boyK * 1.1; v.menzil = menzil;
    if (v.havaci) { v.kor = gorur(v.x, v.y + 1.4, v.z, o.x, o.y + 1.2, o.z) ? 0 : (v.kor || 0) + dt; if (v.kor > 5) { v.kor = 0; Object.assign(v, { x: o.x, y: o.y + 6, z: o.z, vx: 0, vy: 0, vz: 0 }); this.parla(v.x, v.y + 1, v.z, isik, 26, 6); cal('kristal'); } } // bir yere sıkıştıysa oyuncunun üstünde belirir
    else if ((v.kor = v.hal !== 'dur' || (Math.abs(o.y - v.y) < 3.5 && gorur(v.x, v.y + 1.4, v.z, o.x, o.y + 1.2, o.z)) ? 0 : (v.kor || 0) + dt) > 9 && !o.ucus) for (let i = 0; i < 16; i++) { // yürüyen boss çatıda ya da çukurda kaldıysa oyuncunun yanına gelir
      const a = i * .8, r = 3 + v.boyK * .6 + (i >> 3), x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r, y = durakY(x, z); if (x < 2 || x > 62 || z < 2 || z > 62 || y < 0 || Math.abs(y - o.y) > 2.5 || carpar(x, y + .05, z, .35, 1.8)) continue;
      this.parla(v.x, v.y + 1.2, v.z, isik, 26, 6); Object.assign(v, { x, y: y + .05, z, vx: 0, vy: 0, vz: 0, bekle: .8, yol: [], yolT: 0, kor: 0 }); this.parla(x, y + 1.2, z, isik, 26, 6); cal('kristal'); break; }
    if (v.hal === 'dur') { this.bossYurut(v, dt); if (v.ht > 0 || D > 26) return; if (!b.guc.length) return bit(); if (++v.sayi % 5 === 0) { this.ui.duyuru(b.yor ? b.yor[Math.random() * b.yor.length | 0] : `${b.ad} yoruldu! Şimdi vur`, 'iyi', 2); cal('cozuldu'); return hal('yorgun', 2.8); }
      const yar = this.v.filter(q => q.yar === v && q.can > 0).length, olur = b.guc.filter(g => g === 'darbe' ? D < menzil + 1 : g === 'hamle' ? D > 3 && Math.abs(o.y - v.y) < 3 : g === 'cek' ? D > 4 : g === 'isinlan' ? D > 5 : g === 'yardim' ? yar < 3 : g === 'kalkan' ? !(v.kalkan > 0) : g === 'iyiles' ? v.can < v.canMax * .7 && !(v.iyi >= 4) : true); if (!olur.length) { v.ht = .5; v.sayi--; return; }
      const g = olur[Math.random() * olur.length | 0]; if (g === 'darbe') { cal('ikaz'); return hal('darbeHazir', 1); } if (g === 'hamle') { cal('ikaz'); return hal('hazir', .7); } if (g === 'firlat') return hal('firlat', 2, { kalan: 5 }); if (g === 'halka') return hal('halka', .9); if (g === 'yagmur') return hal('yagmur', 2.6); if (g === 'cek') { cal('kanat'); return hal('cek', 2.6); } if (g === 'iyiles') { v.iyi = (v.iyi || 0) + 1; return hal('iyiles', 3); } if (g === 'fuze') return hal('fuze', .8);
      if (g === 'kalkan') { v.kalkan = 45 + v.canMax * .04; v.model.kalkan(true); cal('cekic'); this.parla(v.x, v.y + 1.5, v.z, isik, 16, 5); return bit(); }
      if (g === 'isinlan') { for (let i = 0; i < 12; i++) { const a = o.yon + Math.PI + rast(-1.4, 1.4) + i * .5, r = 2.6 + v.boyK * .5, x = o.x + Math.sin(a) * r, z = o.z + Math.cos(a) * r, y = v.havaci ? o.y + 3 : durakY(x, z); if (x < 2 || x > 62 || z < 2 || z > 62 || y < 0 || Math.abs(y - o.y) > 3.5 || carpar(x, y + .05, z, .35, 1.8)) continue; this.parla(v.x, v.y + 1.2, v.z, isik, 26, 6); Object.assign(v, { x, y: y + .05, z, vx: 0, vy: 0, vz: 0, bekle: .7, yol: [], yolT: 0 }); this.parla(x, y + 1.2, z, isik, 26, 6); cal('kristal'); break; } return bit(); }
      for (let i = 0, n = 0; i < 14 && n < 2; i++) { const a = Math.random() * 6.28, x = v.x + Math.cos(a) * 3.5, z = v.z + Math.sin(a) * 3.5, y = durakY(x, z); if (x < 2 || x > 62 || z < 2 || z > 62 || y < 0 || carpar(x, y + .05, z, .35, 1.8)) continue; const q = this.ozelDusman(n ? 'o' : 'k', x, y, z); q.yar = v; q.uyan = true; n++; this.parla(x, y + 1, z, isik, 16, 5); } cal('alarm'); return bit(); }
    // bir gücü kullanırken durur, oyuncuya döner
    if (v.hal !== 'kosu') { if (v.hal !== 'yorgun') v.yon = Math.atan2(o.x - v.x, o.z - v.z); const a = 1 - Math.exp(-dt * 8); v.vx -= v.vx * a; v.vz -= v.vz * a; if (v.havaci) { v.ucus = true; const y = v.hal === 'yorgun' ? zemin + .2 : Math.max(zemin + 2, o.y + 3); v.vy += (sik(y - v.y, -6, 6) - v.vy) * a; } }
    if (v.hal === 'darbeHazir' && v.ht <= 0) { cal('patla', D); this.sars = .7; this.parla(v.x, zemin + .3, v.z, isik, 40, 9, .28); if (D < menzil && o.y < zemin + 2.2 && o.y > zemin - 2) { this.hasar(o, 24 * H, v); o.savrul = [(o.x - v.x) / (D || 1) * 7, (o.z - v.z) / (D || 1) * 7]; } return bit(); }
    if (v.hal === 'hazir') { if (Math.random() < dt * 30) this.parla(v.x, v.y + .3, v.z, isik, 2, 3); if (v.ht <= 0) { cal('salla'); hal('kosu', .6, { hx: (o.x - v.x) / (D || 1), hz: (o.z - v.z) / (D || 1), degdi: false }); } return; }
    if (v.hal === 'kosu') { const dur = !v.havaci && durakY(v.x + v.hx * 1.3, v.z + v.hz * 1.3) < 0; if (v.havaci) { v.ucus = true; v.vy = sik(o.y - v.y, -9, 9) * 2; } v.vx = dur ? 0 : v.hx * 16; v.vz = dur ? 0 : v.hz * 16; if (!v.degdi && D < 1 + v.boyK * .5 && Math.abs(o.y - v.y) < 2) { v.degdi = true; this.hasar(o, 20 * H, v); o.savrul = [v.hx * 6, v.hz * 6]; } if (v.ht <= 0 || dur) bit(); return; }
    if (v.hal === 'firlat') { if ((v.at -= dt) <= 0 && v.kalan > 0) { v.at = .28; v.kalan--; this.bossAt(v, o, 16); } }
    if (v.hal === 'halka' && v.ht <= 0) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; this.bossAt(v, { x: v.x + Math.cos(a) * 9, y: o.y, z: v.z + Math.sin(a) * 9, vx: 0, vz: 0 }, 10); } cal('kristal'); }
    if (v.hal === 'yagmur' && (v.at -= dt) <= 0 && this.dusen.length < 14) { v.at = .22; const y = Math.random() < .4, x = o.x + (y ? 0 : rast(-8, 8)), z = o.z + (y ? 0 : rast(-8, 8)), h = durakY(x, z); if (h >= 0) this.dusen.push({ x, z, y: h + 17, h, d: Math.random() * 6 }); }
    if (v.hal === 'cek') { if (D > 2.4) { const s = 3.2 * dt, x = o.x + (v.x - o.x) / D * s, z = o.z + (v.z - o.z) / D * s; if (!carpar(x, o.y + .05, z, .3, 1.7)) { o.x = x; o.z = z; } } if (Math.random() < dt * 40) this.par.push({ x: v.x + rast(-7, 7), y: v.y + rast(.5, 5), z: v.z + rast(-7, 7), vx: 0, vy: 2, vz: 0, t: .6, renk: isik, b: .2 }); }
    if (v.hal === 'iyiles') { if (v.isabet > .1) { this.ui.duyuru('İyileşmesini durdurdun!', 'iyi', 1.6); return bit(); } v.can = Math.min(v.canMax, v.can + v.canMax * .04 * dt); if (Math.random() < dt * 20) this.parla(v.x, v.y + .4, v.z, 0x7fe08a, 1, 3); }
    if (v.hal === 'fuze' && v.ht <= 0) this.fuzeAt(v, o); if (v.ht <= 0) bit();
  },
  bossAt(v, h, hiz) { if (this.mermi.length >= 36) return; const x = v.x, y = v.y + 1.35 * v.boyK, z = v.z, t = Math.hypot(h.x - x, h.z - z) / hiz * .5, dx = h.x + h.vx * t - x, dy = h.y + 1 - y, dz = h.z + h.vz * t - z, L = Math.hypot(dx, dy, dz) || 1; this.mermi.push({ x, y, z, dx: dx / L * hiz, dy: dy / L * hiz, dz: dz / L * hiz, t: 2.8, takim: 1, hasar: 11 * v.gucK, v, b: .4, renk: RENK(v.boss.renk.goz) }); cal('salla', uz(v, h)); },
  bossOldu(v) { this.parla(v.x, v.y + 1.4 * v.boyK, v.z, RENK(v.boss.renk.sus), 70, 10, .32); this.sars = 1; cal('patla'); for (const q of this.v) if (q.yar === v) { q.sil = true; this.parla(q.x, q.y + 1, q.z, 0xe4dcff, 8, 4); } this.mermi = this.mermi.filter(m => m.v !== v); this.ui.duyuru(`${v.ad} yenildi!`, 'bomba', 3); },
  // Atölye'deki önizleme: karakter ya da boss, gökyüzünde bir kaide üstünde döner
  vitrinKur(tur, veri) { if (!tur) { if (this.vitrin) { this.vitrin.model.sil(); this.vitrin = null; if (this.kaide) this.kaide.visible = false; this.kamera.fov = 62; this.kamera.updateProjectionMatrix(); } return; } const e = this.vitrin; if (e) e.model.sil(); this.vitrin = { model: this.vitrinModel(tur, veri), tur, boy: tur === 'boss' ? veri.boy : 1, x: 32, y: 48, z: 32, vx: 0, vy: 0, vz: 0, yon: e?.tur === tur ? e.yon : -1.3, yerde: true, can: 1, canMax: 1, oyuncu: true, takim: 0, salla: -1, isabet: 0, koruma: 0, takla: 0, boss: tur === 'boss' ? veri : null, hal: 'dur', kanatli: tur === 'oyuncu' || !!veri.kanat, inis: tur === 'boss' && !!veri.kanat }; },
};
