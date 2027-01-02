// Meydan Savaşı: 30'a 30 iki ordu, üç bayrak ve üç emir. Ortada Hiçhan'ın muhafızları iki tarafa birden saldırır.
import * as THREE from '../lib/three.module.min.js';
import { GY, BAYRAK, durakY, gorur } from './dunya.js';
import { SILAH } from './ayarlar.js';
import { kutular, kumasMat, silahGeo } from './karakter.js';
import { cal, evreAyar } from './ses.js';
import { giris } from './kontrol.js';

const uz = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rast = (a, b) => a + Math.random() * (b - a), sik = (v, a, b) => Math.max(a, Math.min(b, v)), TEPE = GY + 1.05;
const ORDU = { 1: 65, 2: 120, 3: 180, 5: 300, 10: 590, 15: 880, 20: 1170 }; // seçilen dakikaya göre ordudaki asker
const MZ = { Kolay: { guc: 2.7, oyuncu: 1, akil: 12, hic: 6, ordu: .85 }, Normal: { guc: 1.3, oyuncu: 1, akil: 8, hic: 8, ordu: 1 }, Zor: { guc: .52, oyuncu: .95, akil: 5, hic: 10, ordu: 1.1 } };
const BR = 6, SAHIP = ['#ffa63d', '#b98cff'], YER = ['Kuzey', 'Orta', 'Güney'], KAMP = [6, 58];
export const EMIR = { saldir: ['Saldır', 'Saldır! Bayraklara yayılıyorlar'], savun: ['Savun', 'Savun! Kalkanlar kalktı'], takip: ['Takip et', 'Beni takip et! Yanında sert vururlar'] };
const sahteModel = () => ({ kok: new THREE.Object3D(), guncelle() {}, sil() {}, silah() {}, kalkan() {} });

export const meydanEkle = {
  meydanOz: () => ({ ad: 'Meydan Savaşı', taban: 'meydan', renk: 0, gok: 0, kanat: 0, hedef: 'dayan', liste: [], isaret: [] }),
  meydanBasla(dk) {
    const Z = MZ[this.zor.ad], n = ORDU[dk] || dk * 45; this.ordu = [n, Math.round(n * Z.ordu)].map(g => ({ guc: g, top: g, emir: 'saldir', odak: null, yedT: 0, oldu: 0 })); this.bay = BAYRAK.map(([x, z]) => ({ x: x + .5, z: z + .5, p: 0, sah: -1 }));
    Object.assign(this, { kayitYer: { x: KAMP[0] + 2.5, y: GY + 1, z: 32.5 }, hicN: 0, hicTop: dk >= 15 ? 3 : dk >= 5 ? 2 : 1, akilT: 6, oluK: false, azD: [false, false], bayS: 0, hicO: 0 });
    const o = this.oyuncu = this.ekle('oyuncu', 0, KAMP[0] + 5.5, 32.5, { kanatli: false }); o.silahlar = ['kilic', 'balta', 'arbalet']; this.yaw = o.yon = Math.PI / 2; this.pitch = .2; this.bakY = undefined;
    for (let i = 0; i < 29; i++) { this.erEkle(0, i, 7 + (i % 5) * 1.5, 24.5 + (i / 5 | 0) * 3); this.erEkle(1, i, 57 - (i % 5) * 1.5, 24.5 + (i / 5 | 0) * 3); } this.liderGel();
    evreAyar(2); cal('alarm'); this.ui.duyuru('Komutan sensin! Üç bayrağı tut, karşı ordu erisin', 'bomba', 4.5);
  },
  erEkle(t, i, x, z) {
    const ok = i % 3 === 2, v = { tur: 'er', er: 1, no: i, takim: t, x, z, y: Math.max(GY + 1, durakY(x, z)), vx: 0, vy: 0, vz: 0, yon: t ? -1.57 : 1.57, can: 85, canMax: 85, oyuncu: false, bekle: rast(.3, 1.2), salla: 0, isabet: 0, koruma: 0, takla: 0, fuzeT: 9, dusun: rast(0, .4), yol: [], silah: ok ? 'arbalet' : i % 3 ? 'balta' : 'kilic', faz: rast(0, 6), ton: rast(.84, 1.12), yan: Math.random() < .5 ? -1 : 1, hx: x, hz: z, secT: 0, model: sahteModel() }; this.v.push(v); return v;
  },
  liderGel() { const v = this.ekle('lider', 1, KAMP[1] - 2, 32.5, { er: 1, lid: 1, no: 0, silah: 'balta', kanatli: false, oyuncu: false, hx: 50, hz: 32, secT: 0, gucK: 1.7 }); v.can = v.canMax = 240; },
  emirVer(k) { const B = this.ordu[0]; if (B.emir === k && this.zaman - this.emirU < 3) return; B.emir = k; this.emirU = this.zaman; for (const v of this.v) if (v.er && !v.takim) { v.dusun = rast(0, .25); v.secT = 0; } cal('seri3'); const o = this.oyuncu; this.parla(o.x, o.y + 2.2, o.z, 0xffd23f, 14, 5); this.ui.duyuru(EMIR[k][1], 'iyi', 2); },
  meydanGiris() { for (const [b, k] of [['fuzeBas', 'saldir'], ['taklaBas', 'savun'], ['bombaBas', 'takip']]) if (giris[b]) { giris[b] = false; this.emirVer(k); } },
  // vuruşun sertliği: zorluk, kalkan duvarı ve komutanın yanında savaşma
  meydanCarp(e, h, kim) {
    const Z = MZ[this.zor.ad]; if (kim && !kim.oyuncu) { if (e.oyuncu) h *= Z.oyuncu; else if (kim.takim === 1) h *= Z.guc; if (!kim.takim && this.ordu[0].emir === 'takip' && uz(kim, this.oyuncu) < 11) h *= 1.3; }
    const E = this.ordu[e.takim]; if (E?.emir === 'savun' && e.er && this.bay.some(b => b.sah === e.takim && uz(b, e) < BR + 3)) h *= .6; return h;
  },
  meydanOldu(e, kim) {
    e.sil = true; const t = e.takim; if (t === 2) { const k = kim?.takim; if (k === 0 || k === 1) { const n = e.dev ? 12 : 3; this.ordu[k].guc += n; if (!k) this.ui.duyuru(`Muhafız düştü! Ordumuza ${n} asker katıldı`, 'iyi', 1.8); } if (kim?.oyuncu) this.hicO++; if (!this.v.some(v => v.takim === 2 && v.can > 0)) this.ui.duyuru('Hiçhan\'ın muhafızları bitti', 'bomba', 2.5); return; }
    const E = this.ordu[t]; E.oldu++; if (e.lid) { E.guc -= 10; this.lidT = 20; this.ui.duyuru('Karşı ordunun başkanı düştü! 10 asker kaçtı', 'bomba', 3); } else E.guc--; if (Math.random() < .05) { this.koyAlinan('can', e.x, e.z); const a = this.alinan[this.alinan.length - 1]; a.tek = true; }
  },
  // ---------- askerin aklı ----------
  erDusun(v) {
    const t = v.takim, E = this.ordu[t], o = this.oyuncu, em = E?.emir, tk = em === 'takip' && o.can > 0; let e = null, m = t === 2 ? 99 : em === 'savun' ? 9 : 11;
    if (E) {
      if (tk) { const a = v.no * 2.4, r = 2.2 + (v.no % 4) * .9; v.hx = o.x - Math.sin(this.yaw) * 1.6 + Math.cos(a) * r; v.hz = o.z - Math.cos(this.yaw) * 1.6 + Math.sin(a) * r; }
      else if ((v.secT -= .45) <= 0) { // hangi bayrağa gidecek
        v.secT = rast(4, 7); let B = null, s = 1e9; const bos = em === 'savun' && this.bay.some(b => b.sah === t); this.bay.forEach((b, i) => { if (bos && b.sah !== t) return; let n = 0; for (const q of this.v) if (q.er && q !== v && q.takim === t && q.bh === i) n++; const p = uz(b, v) * .5 + n * 1.6 + (!bos && b.sah === t ? 13 : 0) + (E.odak === i ? -24 : 0) + rast(0, 5); if (p < s) { s = p; B = i; } }); v.bh = B; const a = rast(0, 6.28), r = rast(1, em === 'savun' ? 5 : 4); v.hx = this.bay[B].x + Math.cos(a) * r; v.hz = this.bay[B].z + Math.sin(a) * r; if (v.lid) v.hx += 3; }
    }
    for (const q of this.v) if (q.takim !== t && q.can > 0 && !q.inis) { const d = uz(q, v) + (q.oyuncu ? 1.5 : 0) + (q === v.dusman ? -1.5 : 0); if (d > m || (tk && uz(q, o) > 12) || (em === 'savun' && v.bh !== undefined && uz(q, this.bay[v.bh]) > BR + 5)) continue; m = d; e = q; }
    v.dusman = e; v.gor = !e || gorur(v.x, v.y + 1.4, v.z, e.x, e.y + 1.2, e.z);
  },
  erAdim(v, dt) {
    if (v.inis) { v.vx = v.vz = 0; return; } if ((v.dusun -= dt) <= 0) { v.dusun = rast(.32, .55); this.erDusun(v); }
    const A = this.ayar(v), W = SILAH[v.silah], e = v.dusman?.can > 0 ? v.dusman : null, hz = (v.takim ? A.hiz * this.kural.dusHiz : 4.6) * (v.takim === 2 ? .95 : 1) * (this.ordu[v.takim]?.emir === 'takip' ? 1.18 : 1); let dx = 0, dz = 0, h = 0;
    if (e) { const D = uz(v, e) || 1, nx = (e.x - v.x) / D, nz = (e.z - v.z) / D; if (W.mermi) { if (D > 12 || !v.gor) { dx = nx; dz = nz; h = hz; } else if (D < 4.5) { dx = -nx; dz = -nz; h = hz * .6; } else { dx = -nz * v.yan; dz = nx * v.yan; h = hz * .25; } } else if (D > 1.75) { dx = nx; dz = nz; h = hz * (D > 4 ? 1 : .8); } else { dx = -nz * v.yan; dz = nx * v.yan; h = hz * .22; } if (Math.random() < dt * .5) v.yan *= -1; }
    else { const a = v.hx - v.x, b = v.hz - v.z, D = Math.hypot(a, b); if (D > .9) { dx = a / D; dz = b / D; h = hz * Math.min(1, D / 2); } }
    if (v.engel && h > 1) { v.sap = .55; } if ((v.sap = (v.sap || 0) - dt) > 0) { const x = dx * .25 - dz * v.yan, z = dz * .25 + dx * v.yan; dx = x; dz = z; } // engelin yanından dolan
    for (const q of this.v) { const a = v.x - q.x; if (a > .95 || a < -.95 || q === v || q.can <= 0) continue; const b = v.z - q.z, D = Math.hypot(a, b); if (D < .95 && D > .01) { const k = (.95 - D) * (q.takim === v.takim ? 1.3 : .8); dx += a / D * k; dz += b / D * k; h = Math.max(h, 1.6); } }
    this.surt(v, dx * h, dz * h, dt); v.dusman = e; this.botSaldir(v, e, A, dt); if (!e && Math.hypot(v.vx, v.vz) < .5 && v.takim < 2) v.yon += Math.sin((v.takim ? -1.57 : 1.57) - v.yon) * dt * 3;
  },
  // ---------- karşı ordunun başkanı emir verir ----------
  komutanAkil(dt) {
    if ((this.akilT -= dt) > 0) return; const Z = MZ[this.zor.ad], E = this.ordu[1], O = this.ordu[0]; this.akilT = Z.akil * rast(.8, 1.3); E.odak = null; if (this.zor.ad === 'Kolay') { E.emir = 'saldir'; return; }
    const on = this.bay.filter(b => b.sah === 1).length, biz = this.bay.filter(b => b.sah === 0).length; E.emir = on >= 2 && E.guc / E.top > O.guc / O.top + .04 ? 'savun' : 'saldir';
    if (E.emir === 'saldir' && biz >= 2) { let m = 1e9; this.bay.forEach((b, i) => { if (b.sah !== 0) return; const n = this.v.filter(v => !v.takim && v.can > 0 && uz(v, b) < BR + 2).length; if (n < m) { m = n; E.odak = i; } }); } for (const v of this.v) if (v.er && v.takim === 1) v.secT = Math.min(v.secT, rast(0, 1));
  },
  hicGel() {
    const Z = MZ[this.zor.ad], n = Z.hic + this.hicN++ * 2; cal('alarm'); this.sars = .9; evreAyar(3); this.ui.duyuru('Hiçhan\'ın muhafızları iniyor! İki orduya da saldırıyorlar', 'uyari', 4);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, at = i % 4 === 1, v = this.ekle('muhafiz', 2, 32.5 + Math.cos(a) * 5, 32.5 + Math.sin(a) * 5, { er: 1, no: i % 4, silah: at ? 'arbalet' : 'pala', rol: 'hic', oyuncu: false, kanatli: true, inis: true, hx: 32, hz: 32, secT: 0, dev: !i, gucK: i ? 1.5 : 2.6 }); v.y = GY + 17 + i * 1.3; v.can = v.canMax = i ? 130 : 420; if (!i) v.model.kok.scale.setScalar(1.6); }
  },
  meydanIsle(dt) {
    const o = this.oyuncu, top = this.toplam, [A, B] = this.ordu; this.kalan = Math.max(0, this.kalan - dt); this.komutanAkil(dt);
    if (o.can <= 0) { if (!this.oluK) { this.oluK = true; A.guc -= 3; } } else this.oluK = false;
    // bayraklar: çevresinde kalabalık olan taraf çeker
    for (const [i, b] of this.bay.entries()) {
      let n = 0, hic = 0; for (const v of this.v) if (v.can > 0 && !v.inis && uz(v, b) < BR) { if (v.takim === 2) hic++; else n += (v.takim ? 1 : -1) * (v.oyuncu || v.lid ? 3 : 1); } b.n = n; if (n && hic < 3) b.p = sik(b.p + Math.sign(n) * Math.min(6, 1 + Math.abs(n) * .6) * .05 * dt * (top <= 120 ? 2 : 1), -1, 1); // p: -1 bizim, 1 onların
      const s = b.p <= -.99 ? 0 : b.p >= .99 ? 1 : b.sah === 0 && b.p < 0 || b.sah === 1 && b.p > 0 ? b.sah : -1; if (s === b.sah) continue; const e = b.sah; b.sah = s; if (s >= 0) { cal(s ? 'ikaz' : 'seviye'); this.parla(b.x, GY + 4, b.z, s ? 0xb98cff : 0xffa63d, 24, 6, .22); this.ui.duyuru(s ? `${YER[i]} bayrağı onların oldu` : `${YER[i]} bayrağı bizim!`, s ? 'uyari' : 'bomba', 2.2); if (!s && this.bay.every(q => q.sah === 0)) this.bayS++; for (const v of this.v) if (v.er && v.bh === i) v.secT = Math.min(v.secT, rast(0, 1.5)); } else if (e === 0) this.ui.duyuru(`${YER[i]} bayrağını kaybediyoruz!`, 'uyari', 1.8);
    }
    const f = this.bay.filter(b => b.sah === 0).length - this.bay.filter(b => b.sah === 1).length; if (f) { const E = f > 0 ? B : A; E.guc -= Math.abs(f) * E.top / (top * 1.6) * dt; } // bayraklar karşı orduyu eritir
    for (const [t, E] of this.ordu.entries()) {
      const s = this.v.filter(v => v.er && v.takim === t && v.can > 0), sag = s.length + (t ? 0 : 1), kal = Math.ceil(E.guc);
      if (sag > kal && s.length) { let u = s[0]; for (const v of s) if (!v.lid && (u.lid || uz(v, o) > uz(u, o))) u = v; u.sil = true; u.can = 0; this.parla(u.x, u.y + 1, u.z, t ? 0xb98cff : 0xffa63d, 6, 4); } // ordusu eriyenler meydanı bırakır
      if ((E.yedT -= dt) <= 0) { E.yedT = 3.2; let n = Math.min(8, 29 - s.filter(v => !v.lid).length, kal - sag); for (let i = 0; i < n; i++) { const X = KAMP[t] + rast(-1.5, 1.5), v = this.erEkle(t, s.length + i, X, rast(22, 43)); v.koruma = 1; } }
      if (!this.azD[t] && E.guc < E.top * .25) { this.azD[t] = true; this.ui.duyuru(t ? 'Karşı ordu dağılıyor! Bastır' : 'Ordumuz azalıyor! Bayrakları al', t ? 'bomba' : 'uyari', 3); cal(t ? 'seviye' : 'ikaz'); }
    }
    if (B.guc > 30 && !this.v.some(v => v.lid) && (this.lidT = (this.lidT ?? 0) - dt) <= 0) { this.liderGel(); this.ui.duyuru('Karşı ordunun başkanı geri döndü', 'uyari', 2); }
    if (this.hicN < this.hicTop && this.kalan <= top * (1 - (this.hicN + 1) / (this.hicTop + 1))) this.hicGel(); else if (this.hicN && this.kalan > 30 && !this.v.some(v => v.takim === 2)) evreAyar(2);
    for (const v of this.v) if (!v.oyuncu && v.y < GY - 3) { v.x = v.takim ? 54 : 10; v.z = 32.5; v.y = TEPE; v.vx = v.vy = v.vz = 0; v.savrul = null; }
    const k = Math.ceil(this.kalan); if (k === 30 && !this.az) { this.az = true; this.ui.duyuru('Son 30 saniye!', 'uyari', 2.5); } if (k > 31) this.az = false;
    if (B.guc <= 0) return this.modBitir(true, 'dagildi'); if (A.guc <= 0) return this.modBitir(false, 'dagildi'); if (this.kalan <= 0) return this.modBitir(A.guc / A.top > B.guc / B.top, 'sure');
  },
  meydanHud(r) {
    const o = this.oyuncu, [A, B] = this.ordu; r.evre = ''; r.ordu = { a: Math.max(0, Math.ceil(A.guc)), b: Math.max(0, Math.ceil(B.guc)), k: Math.max(0, A.guc) / A.top / Math.max(.001, Math.max(0, A.guc) / A.top + Math.max(0, B.guc) / B.top), bay: this.bay.map(b => b.sah), c: SAHIP };
    const L = this.bay.map((b, i) => ({ b, i, d: uz(b, o) })).filter(q => q.d > 4).sort((a, b) => a.d - b.d); for (const { b, i } of L) r.hedef.push({ x: b.x, y: GY + 8, z: b.z, r: SAHIP[b.sah] || '#fff1dc', ad: YER[i] });
    const h = this.v.filter(v => v.takim === 2 && v.can > 0).sort((a, b) => uz(a, o) - uz(b, o))[0]; if (h) r.hedef.unshift({ x: h.x, y: h.y + 3, z: h.z, r: '#ff5f7a', ad: 'Muhafız' });
  },
  // ---------- görüntü: 58 asker, silahları ve bayraklar ----------
  meydanGorsel(dt) {
    const ac = this.mod === 'meydan' && this.durum !== 'menu' && this.bay; if (!ac) { if (this.meyM) { for (const m of this.meyM.hepsi) m.visible = false; } return; } if (!this.kalM) this.kalabalikKur(); if (!this.meyM) this.meydanKur3();
    const { par } = this.kalM, Y = this.meyM, n = [0, 0], t = this.zaman; let nk = 0, ns = { kilic: 0, balta: 0, arbalet: 0 };
    for (const v of this.v) {
      if (v.tur !== 'er' || v.sil || v.can <= 0) continue; const g = v.takim, i = n[g]++; if (i >= 30) continue; const h = Math.hypot(v.vx, v.vz); v.faz += dt * h * 2.3; const s = Math.sin(v.faz) * Math.min(1, h / 3) * .85, vur = Math.max(0, v.salla) / .28, ok = v.silah === 'arbalet', kk = this.ordu[g].emir === 'savun' && !ok;
      B.compose(P.set(v.x, v.y, v.z), Q.setFromEuler(E.set(h > 2 ? .09 : 0, v.yon, 0, 'YXZ')), S.setScalar(1)); const k = (m, j, x, y, z, a) => { L.makeRotationX(a); L.setPosition(x, y, z); m.setMatrixAt(j, M.multiplyMatrices(B, L)); }, G = par[g], sag = ok ? -1.45 - vur * .35 : vur > 0 ? -2.3 + Math.cos(vur * Math.PI) * -1.2 : v.dusman ? -.9 + s * .2 : s * .8 - .25;
      k(G.govde, i, 0, .7, 0, 0); k(G.bas, i, 0, 1.34, 0, 0); k(G.kol, i * 2, .38, 1.28, 0, kk ? -1.2 : ok ? -1.2 : -s * .8); k(G.kol, i * 2 + 1, -.38, 1.28, 0, sag); k(G.bacak, i * 2, .14, .7, 0, v.yerde ? s : .5); k(G.bacak, i * 2 + 1, -.14, .7, 0, v.yerde ? -s : -.4);
      L.makeRotationX(sag); L.setPosition(-.38, 1.28, 0); M.multiplyMatrices(B, L); L.makeRotationX(ok ? 1.5 : .45); L.setPosition(0, -.5, .06); Y.silah[v.silah].setMatrixAt(ns[v.silah]++, M.multiply(L)); if (kk) { L.makeRotationY(.15); L.setPosition(.22, .92, .46); Y.kalkan.setMatrixAt(nk++, M.multiplyMatrices(B, L)); }
      if (v.isabet > 0) C.setRGB(1.7, .6, .6); else C.setScalar(v.koruma > 0 ? 1.5 : v.ton); G.govde.setColorAt(i, C); G.kol.setColorAt(i * 2, C); G.kol.setColorAt(i * 2 + 1, C);
    }
    for (let g = 0; g < 2; g++) for (const k in par[g]) { const m = par[g][k], c = Math.min(30, n[g]) * (k === 'kol' || k === 'bacak' ? 2 : 1); m.count = k === 'kanat' ? 0 : c; m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
    for (const k in ns) { const m = Y.silah[k]; m.count = ns[k]; m.visible = ns[k] > 0; m.instanceMatrix.needsUpdate = true; } Y.kalkan.count = nk; Y.kalkan.visible = nk > 0; Y.kalkan.instanceMatrix.needsUpdate = true;
    this.bay.forEach((b, i) => { const q = Y.bay[i], a = Math.abs(b.p); q.g.visible = q.h.visible = true; q.g.position.set(b.x, GY + 1, b.z); q.h.position.set(b.x, GY + 1.08, b.z); q.b.position.y = 1.6 + a * 3.9; q.b.rotation.y = -1.25 + Math.sin(t * 1.7 + i) * .18; q.b.children.forEach((c, j) => { c.position.z = Math.sin(t * 4 - j * .9) * .06 * j; }); const r = a < .03 ? 0xf4ead8 : b.p < 0 ? 0xffa63d : 0x9a62e0; q.m.color.setHex(r); q.h.material.color.setHex(b.sah === 0 ? 0xffa63d : b.sah === 1 ? 0xb98cff : 0xf4ead8); q.h.material.opacity = .45 + (b.n ? Math.sin(t * 7) * .2 : 0); });
  },
  meydanKur3() {
    const hepsi = [], mt = kumasMat(), ins = (g, n) => { const q = new THREE.InstancedMesh(g, mt, n); q.frustumCulled = false; q.count = 0; hepsi.push(q); this.sahne.add(q); return q; }, silah = { kilic: ins(silahGeo('kilic'), 60), balta: ins(silahGeo('balta'), 60), arbalet: ins(silahGeo('arbalet'), 60) }, kalkan = ins(kutular([[0, 0, 0, .78, .96, .09, 0x9a6238], [0, 0, .05, .62, .8, .05, 0xb07a4a], [0, 0, .09, .2, .2, .05, 0xd8d4ea]]), 60);
    const dG = kutular([[0, 3, 0, .16, 6, .16, 0x6e452d], [0, 6.1, 0, .3, .3, .3, 0xffc23f], [0, .1, 0, .9, .2, .9, 0x77708c]]), dM = new THREE.MeshBasicMaterial({ vertexColors: true }), kG = new THREE.BoxGeometry(.6, 1.6, .07), hG = new THREE.RingGeometry(BR - .22, BR, 40).rotateX(-Math.PI / 2);
    const bay = this.bay.map(() => { const g = new THREE.Group(), b = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x332211 }); g.add(new THREE.Mesh(dG, dM), b); for (let j = 0; j < 4; j++) { const q = new THREE.Mesh(kG, m); q.position.set(.38 + j * .6, 0, 0); q.scale.y = 1 - j * .04; b.add(q); } const h = new THREE.Mesh(hG, new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false })); this.sahne.add(g, h); hepsi.push(g, h); return { g, b, m, h }; }); this.meyM = { hepsi, silah, kalkan, bay };
  },
};
const M = new THREE.Matrix4(), B = new THREE.Matrix4(), L = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
