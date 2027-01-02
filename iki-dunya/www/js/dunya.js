// Blok dünyası: iki ada, aradaki uzay, çarpışma, yol bulma ve gökyüzü.
import * as THREE from '../lib/three.module.min.js';
import { gr, gunesli, ruzgar, cimEkle, Hale, Bulut } from './grafik.js';

export const NX = 224, NZ = 64, NY = 42, GY = 14;      // GY: düz zeminin en üst bloğu
export const ADA0 = 64, ADA1 = 160, ORTA = 112;        // ada x < 64 bizim, x >= 160 rakip; arası uzay
export const uzayK = x => Math.min(1, Math.max(0, (x - ADA0) / (ADA1 - ADA0))); // 0: bizim evren, 1: rakip evren
export const MERKEZ = [{ x: 32.5, z: 32.5 }, { x: 191.5, z: 32.5 }];
export const ATOLYE = [{ x: 24.5, z: 41.5 }, { x: 199.5, z: 23.5 }];
export const HALKA = [[80, 23, 32.5], [96, 28, 40], [112, 25, 27], [128, 29, 37], [145, 23, 32.5]]; // hız halkaları
export const PIST = [{ x: 60.5, z: 32.5 }, { x: 163.5, z: 32.5 }]; // kalkış ve iniş yerleri

const T = { BOS: 0, CIM: 1, TOPRAK: 2, TAS: 3, KAR: 4, TAHTA: 5, KUTUK: 6, CATI: 7, FENER: 8, YAPRAK: 9, YOL: 10,
  CICEK: 11, PENCERE: 12, CAM: 13, KREM: 14, MORCATI: 15, PLATFORM: 16, PEMBE: 18, MORKUTUK: 19, SAMAN: 20,
  ZIFT: 21, KEMIK: 22, KOR: 23, KARADUVAR: 24, KAPI: 25, HALI: 26,
  ALTIN: 27, KOYU: 28, MORYAPRAK: 29, MORCIM: 30, KUM: 31, MAVI: 32, YESIL: 33, LAV: 42, ZIPLAT: 43 }; // 34-41: oyuncunun kendi blokları
// [bizim taraf, rakip taraf]
const RENK = {
  1: [0x6f7d4a, 0x2f7a63], 2: [0x6b4a3c, 0x4a3560], 3: [0x77708c, 0x4d4a78], 4: [0xeeeaff, 0xeeeaff],
  5: [0xb07a4a, 0xb07a4a], 6: [0x6e452d, 0x6e452d], 7: [0x8c3b46, 0x8c3b46], 8: [0xffd27a, 0xffb8f0],
  9: [0x3f6b56, 0xb65fd0], 10: [0xa98a72, 0x8d84b8], 11: [0xf2a65a, 0xff9ad8], 12: [0xffdf8c, 0xffe8a8],
  13: [0x2f5a50, 0xe57fc4], 14: [0xf1e4c8, 0xe9dcef], 15: [0x5b3f9c, 0x6a48b8], 16: [0xcabfe0, 0xb7b4ec],
  18: [0xe57fc4, 0xf4a3da], 19: [0x5a3d63, 0x5a3d63], 20: [0xd9b45c, 0xd9b45c],
  21: [0x8583a0, 0x8583a0], 22: [0xb0a6b4, 0xb0a6b4], 23: [0xe6dcff, 0xe6dcff], 24: [0x5a4c68, 0x5a4c68], 25: [0x6d1a34, 0x6d1a34], 26: [0x96244a, 0x96244a],
  27: [0xd89a34, 0xd89a34], 28: [0x47445e, 0x47445e], 29: [0x9b4fb4, 0x9b4fb4], 30: [0x7b57a6, 0x7b57a6], 31: [0xbda98e, 0xbda98e], 32: [0x2f8fd0, 0x2f8fd0], 33: [0x5f8040, 0x5f8040], 42: [0xff6a24, 0xff6a24], 43: [0xff7fd0, 0xff7fd0],
};
export const OZEL_BLOK = [34, 35, 36, 37, 38, 39, 40, 41], OZEL_ALAN = { x0: 1, x1: 62, y1: NY - 4 }; for (const t of OZEL_BLOK) RENK[t] = [0xd8d2e6, 0xd8d2e6];
export const BLOK = T;
const ISIYAN = new Set([T.FENER, T.PENCERE, T.KOR, T.LAV]);
let dokular = {}; const isikVer = t => t === T.FENER || t === T.KOR || t === T.LAV || !!dokular[t]?.isik; // çevresini aydınlatan bloklar

const izgara = new Uint8Array(NX * NZ * NY);
const durak = new Int16Array(NX * NZ);                 // sütunda ayakta durulan y, yoksa -1
const I = (x, y, z) => x + NX * (z + NZ * y);
export const blok = (x, y, z) => (x < 0 || z < 0 || y < 0 || x >= NX || z >= NZ || y >= NY) ? 0 : izgara[I(x, y, z)];
const koy = (x, y, z, t) => { if (x >= 0 && z >= 0 && y >= 0 && x < NX && z < NZ && y < NY) izgara[I(x, y, z)] = t; };
export const durakY = (x, z) => (x < 0 || z < 0 || x >= NX || z >= NZ) ? -1 : durak[(x | 0) + (z | 0) * NX];

const karma = (x, z, s = 0) => { let n = Math.imul(x * 374761393 + z * 668265263 + s * 982451653, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function gurultu(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), u = x - xi, v = z - zi, k = a => a * a * (3 - 2 * a);
  const a = karma(xi, zi, s), b = karma(xi + 1, zi, s), c = karma(xi, zi + 1, s), d = karma(xi + 1, zi + 1, s);
  return (a + (b - a) * k(u)) * (1 - k(v)) + (c + (d - c) * k(u)) * k(v);
}

let isiklar = [];
// ---- Hiçhan'ın sarayı ----
let saray = 0; export const sarayMod = a => { saray = +a; }; // 0: iki dünya, 1: saray, 2: gece çayırından kopan parça, 3: yıllar sonraki barış evreni, 4: halka yarışı, 5: köyün enkazı, 6: savaştan önceki köy, 7: oyuncunun kendi bölümü
let oz = null, temel = null; export const ozelAyar = o => { oz = o; }; // { taban, renk, gok, liste }
const OZGOK = [7, 3, 4, 5, 6, 1], gokNo = () => saray === 7 ? OZGOK[oz.gok] : saray ? saray + 1 : 0, gunduz = () => saray === 3 || saray === 4 || (saray === 7 && (oz.gok === 2 || oz.gok === 3));
export const SARAY = [{ x0: 30, x1: 50, z0: 20, z1: 44 }, { x0: 50, x1: 76, z0: 18, z1: 46 }, { x0: 76, x1: 106, z0: 14, z1: 50 }], TAHT = { x0: 106, x1: 140, z0: 12, z1: 52 };
function sutunHesapla(x, z) {
  let s = -1;
  for (let y = 1; y < NY - 2; y++) if (blok(x, y - 1, z) && !blok(x, y, z) && !blok(x, y + 1, z)) { s = y; break; }
  durak[x + z * NX] = s;
}

function ada(taraf) {
  const m = MERKEZ[taraf], cx = m.x, cz = m.z, bx = taraf ? ADA1 : 0;
  for (let x = bx; x < bx + 64; x++) for (let z = 0; z < NZ; z++) {
    const dx = x + .5 - cx, dz = z + .5 - cz, R = 27.5 + gurultu(x / 7, z / 7, 5) * 5, d = Math.hypot(dx, dz) / R;
    const dik = Math.abs(dz) < 4 && (taraf ? dx < 0 : dx > 0);
    if (d > 1 && !dik) continue;
    let h = GY; const uz = Math.hypot(dx, dz);
    if (!dik && uz > 19) h += Math.floor(Math.min(1, (uz - 19) / 5) * gurultu(x / 6, z / 6, 9) * 3.6);
    const arka = taraf ? x - 210 : 14 - x;             // uzaydan uzak kenar
    if (arka > 0) h += Math.floor(arka * (taraf ? .45 : 1.15) * (.5 + gurultu(x / 4, z / 4.5, 3)));
    h = Math.min(h, NY - 8);
    const alt = GY - 2 - Math.floor(Math.max(0, 1 - d * d) * 9 + gurultu(x / 3, z / 3, 7) * 3);
    for (let y = Math.max(0, alt); y <= h; y++) {
      let t = y === h ? T.CIM : y > h - 3 ? T.TOPRAK : T.TAS;
      if (!taraf && h > GY + 5) t = y > GY + 8 ? T.KAR : T.TAS;
      koy(x, y, z, t);
    }
  }
  // merkez meydanı ve yollar
  const boya = (x, z, t) => { if (blok(x, GY, z) && !blok(x, GY + 1, z)) koy(x, GY, z, t); };
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) < 5.4) boya((cx | 0) + x, (cz | 0) + z, Math.hypot(x, z) < 3.2 ? T.PLATFORM : T.YOL);
  const yon = taraf ? -1 : 1;
  for (let i = 5; i < 33; i++) for (let z = -1; z <= 1; z++) boya((cx | 0) + i * yon, (cz | 0) + z, i > 25 ? T.PLATFORM : T.YOL);
  const a = ATOLYE[taraf];
  for (let i = 0; i <= 12; i++) { const k = i / 12; for (let q = 0; q < 2; q++) boya(Math.round(cx + (a.x - cx) * k) - q, Math.round(cz + (a.z - cz) * k), T.YOL); }
}

function fener(x, z) {
  const y = durakY2(x, z); if (y < 0) return;
  koy(x, y, z, T.KUTUK); koy(x, y + 1, z, T.KUTUK); koy(x, y + 2, z, T.KUTUK); koy(x, y + 3, z, T.FENER);
  isiklar.push([x + .5, y + 3.2, z + .5, 8]);
}
const durakY2 = (x, z) => { for (let y = NY - 3; y > 0; y--) if (blok(x, y, z)) return y + 1; return -1; };

// kapı yönü k: 0:+x 1:-x 2:+z 3:-z
function ev(x0, z0, w, d, k, taraf) {
  const y0 = GY + 1, yuk = 4, duvar = taraf ? T.KREM : T.TAHTA, cati = taraf ? T.MORCATI : T.CATI;
  for (let x = x0; x < x0 + w; x++) for (let z = z0; z < z0 + d; z++) {
    for (let y = GY - 2; y < GY; y++) koy(x, y, z, T.TOPRAK);
    koy(x, GY, z, T.TAHTA); for (let y = y0; y < y0 + 14; y++) koy(x, y, z, 0);
    const ux = x === x0 || x === x0 + w - 1, uz = z === z0 || z === z0 + d - 1;
    if (ux || uz) for (let y = 0; y < yuk; y++) {
      const kose = ux && uz, ort = (uz ? (x - x0) === 1 || (x - x0) === w - 2 : (z - z0) === 1 || (z - z0) === d - 2);
      koy(x, y0 + y, z, kose ? T.KUTUK : (y === 1 || y === 2) && ort ? T.PENCERE : duvar);
    }
  }
  const mx = x0 + (w >> 1) - 1, mz = z0 + (d >> 1) - 1;
  for (let y = y0; y < y0 + 3; y++) for (let q = 0; q < 2; q++) {
    if (k === 0) koy(x0 + w - 1, y, mz + q, 0); if (k === 1) koy(x0, y, mz + q, 0);
    if (k === 2) koy(mx + q, y, z0 + d - 1, 0); if (k === 3) koy(mx + q, y, z0, 0);
  }
  for (let i = 0; i * 2 <= d + 1; i++) for (let x = x0 - 1; x <= x0 + w; x++) {      // beşik çatı
    const y = y0 + yuk + i, a = z0 - 1 + i, b = z0 + d - i; if (a > b) break;
    koy(x, y, a, cati); koy(x, y, b, cati);
    if (x === x0 || x === x0 + w - 1) for (let z = a + 1; z < b; z++) koy(x, y, z, duvar);
  }
  isiklar.push([x0 + w / 2, y0 + 2, z0 + d / 2, 7]);
}

function atolye(taraf) {
  const a = ATOLYE[taraf], x = a.x | 0, z = a.z | 0, y = GY + 1;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    for (let q = y; q < y + 10; q++) koy(x + i, q, z + j, 0);
    koy(x + i, GY, z + j, T.PLATFORM); koy(x + i, GY - 1, z + j, T.TAS);
    if (Math.abs(i) === 3 && Math.abs(j) === 3) for (let q = 0; q < 4; q++) koy(x + i, y + q, z + j, taraf ? T.MORKUTUK : T.KUTUK);
    koy(x + i, y + 4, z + j, taraf ? T.MORCATI : T.CATI);
    if (Math.abs(i) < 3 && Math.abs(j) < 3) koy(x + i, y + 5, z + j, taraf ? T.MORCATI : T.CATI);
  }
  koy(x - 3, y + 3, z, T.FENER); koy(x + 3, y + 3, z, T.FENER); isiklar.push([a.x, y + 3, a.z, 8]);
}

function agac(x, z, taraf, r) {
  if (blok(x, GY + 1, z) && !taraf) return;
  const y = durakY2(x, z); if (y < 0) return;
  const zem = blok(x, y - 1, z); if (zem !== T.CIM) return;
  const boy = 4 + (r * 3 | 0);
  if (taraf) {                                          // mor-pembe yuvarlak ağaç
    for (let i = 0; i < boy; i++) koy(x, y + i, z, T.MORKUTUK);
    const a = r > .5 ? T.YAPRAK : T.CAM;
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) for (let k = -3; k <= 3; k++) {
      const d = Math.hypot(i, j * 1.25, k); if (d < 2.9 && !(d > 2.2 && karma(x + i, z + k, j + 40) < .35) && !blok(x + i, y + boy + j, z + k)) koy(x + i, y + boy + j, z + k, karma(x + i, z + k, j) < .2 ? T.PEMBE : a);
    }
  } else {                                              // karlı çam
    for (let i = 0; i < boy + 1; i++) koy(x, y + i, z, T.KUTUK);
    for (let j = 0; j < 6; j++) { const q = j % 2 ? 1.2 : 2.3 - j * .28; for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (Math.hypot(i, k) <= q && !blok(x + i, y + 2 + j, z + k)) koy(x + i, y + 2 + j, z + k, j > 3 || karma(x + i, z + k, j) < .18 ? T.KAR : T.YAPRAK); }
    koy(x, y + 8, z, T.KAR);
  }
}

// Öbür Taraf: gece çayırından kopup boşlukta kalan köy parçası
function parcaKur(t = 1) {
  izgara.fill(0); isiklar = []; ada(0);
  for (let x = 0; x < 64; x++) for (let z = 0; z < NZ; z++) { const d = Math.hypot(x - 32, z - 32), g = gurultu(x / 5, z / 5, 77); if (d > 21 + g * 9 || (d > 15 && Math.abs(gurultu(x / 9, z / 9, 78) - .5) < .025)) for (let y = 0; y < NY; y++) koy(x, y, z, 0); } // kopuk kenarlar ve çatlaklar
  ev(35, 41, 7, 7, 3, t); ev(38, 16, 7, 7, 2, t); ev(14, 28, 7, 8, 0, t); atolye(0);
  for (const [x, z] of [[39, 27], [39, 37], [27, 27], [28, 37], [46, 29], [46, 35], [31, 21]]) fener(x, z);
  for (let i = 0, n = 0; i < 300 && n < 11; i++) { const x = 10 + (karma(i, 1, 90) * 46 | 0), z = 10 + (karma(i, 2, 90) * 46 | 0), a = ATOLYE[0]; if (Math.hypot(x - 32, z - 32) < 12 || Math.abs(z - 32) < 5 || Math.hypot(x - a.x, z - a.z) < 8 || blok(x, GY + 1, z)) continue; let bos = true; for (let p = -3; p <= 3 && bos; p++) for (let q = -3; q <= 3; q++) if (blok(x + p, GY + 2, z + q) || blok(x + p, GY + 5, z + q)) { bos = false; break; } if (bos) { agac(x, z, t, karma(i, 3, 91)); n++; } }
  for (const [x, y, z] of [[62, 24, 22], [58, 29, 48], [6, 32, 12], [66, 17, 40]]) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 1; j++) for (let k = -3; k <= 3; k++) if (Math.hypot(i, j * .9, k) < 3.2 - karma(x + i, z + k, j) * .7) koy(x + i, y + j, z + k, j === 1 ? T.CIM : T.TOPRAK);
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) sutunHesapla(x, z);
}

// Halka yarışının parkuru: kapalı bir tur. Dördüncü değer 1 ise halka hiç kaymaz (kemer ve tünel içi).
export const PARKUR = [[30, 25, 31], [41, 27, 25], [52, 29, 19], [64, 32, 15], [78, 30, 14], [92, 26, 16, 1], [106, 25, 20], [120, 27, 24, 1], [134, 27, 24, 1], [148, 30, 19], [162, 32, 15], [178, 31, 15], [193, 28, 18], [205, 26, 26], [207, 26, 38], [197, 28, 47], [182, 30, 51], [167, 28, 49], [152, 25, 47], [138, 26, 50], [124, 30, 48, 1], [110, 32, 45], [95, 29, 48], [80, 25, 50], [65, 25, 46], [50, 28, 48], [36, 29, 50], [23, 28, 50], [11, 27, 44], [9, 26, 34], [18, 26, 29]];
function yarisKur() {
  izgara.fill(0); isiklar = [];
  const dolgu = (x0, x1, y0, y1, z0, z1, t) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) koy(x, y, z, t); };
  const kaya = (x, y, z, rx, ry, rz, ust) => { for (let i = -rx; i <= rx; i++) for (let j = -ry; j <= ry; j++) for (let k = -rz; k <= rz; k++) { const d = Math.hypot(i / rx, j / ry, k / rz) + (gurultu((x + i) / 4, (z + k) / 4, 40 + j) - .5) * .35; if (d < .95) koy(x + i, y + j, z + k, T.TAS); } if (ust) for (let i = -rx; i <= rx; i++) for (let k = -rz; k <= rz; k++) for (let j = ry; j > -ry; j--) if (blok(x + i, y + j, z + k)) { koy(x + i, y + j, z + k, T.CIM); koy(x + i, y + j - 1, z + k, T.TOPRAK); if (karma(x + i, z + k, 44) < .06) koy(x + i, y + j, z + k, T.CICEK); break; } };
  dolgu(8, 17, 18, 19, 24, 41, T.TAHTA); dolgu(8, 17, 20, 20, 24, 41, T.PLATFORM); dolgu(17, 17, 20, 20, 24, 41, T.ALTIN); for (const z of [24, 41]) { dolgu(17, 17, 21, 23, z, z, T.KUTUK); koy(17, 24, z, T.FENER); } // başlangıç
  for (const [x, y, z, rx, ry, rz] of [[40, 14, 34, 8, 6, 7], [60, 20, 28, 5, 4, 5], [80, 14, 32, 9, 7, 7], [104, 13, 34, 8, 6, 6], [160, 18, 32, 10, 8, 7], [180, 12, 33, 7, 5, 7], [52, 12, 10, 6, 5, 6], [172, 14, 8, 7, 6, 5], [208, 13, 46, 6, 5, 6], [100, 14, 57, 7, 5, 5], [214, 22, 18, 4, 4, 4], [66, 11, 56, 7, 5, 6]]) kaya(x, y, z, rx, ry, rz, 1);
  kaya(127, 27, 24, 13, 12, 11, 1); // içinden geçilen tünel
  const kemer = (x, y, z, t) => { for (let k = -8; k <= 8; k++) for (let j = -8; j <= 8; j++) { const d = Math.hypot(k, j); if (d > 5.6 && d < 8) dolgu(x - 1, x, y + j, y + j, z + k, z + k, d > 7 ? T.ALTIN : t); } dolgu(x - 1, x, Math.max(1, y - 22), y - 7, z - 1, z + 1, T.KEMIK); };
  kemer(92, 26, 16, T.KREM); kemer(124, 30, 48, T.HALI);
  for (const [x, z, h] of [[159, 55, 34], [146, 40, 32], [131, 56, 33], [73, 57, 32], [58, 40, 33], [186, 24, 32], [44, 12, 33]]) { dolgu(x - 1, x + 1, 5, h, z - 1, z + 1, T.KEMIK); dolgu(x - 2, x + 2, h + 1, h + 1, z - 2, z + 2, T.ALTIN); koy(x, h + 2, z, T.FENER); } // slalom kuleleri
  for (let i = 0; i < PARKUR.length; i++) { const a = PARKUR[i], b = PARKUR[(i + 1) % PARKUR.length]; if (i > PARKUR.length - 4) continue; for (let s = 0; s <= 12; s++) { const k = s / 12, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k; for (let p = -5; p <= 5; p++) for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) if (Math.hypot(p, q, r) < 5.3) koy(Math.round(x) + p, Math.round(y) + q, Math.round(z) + r, 0); } } // uçuş yolu açık kalsın
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) sutunHesapla(x, z);
}
function onsozKur() { dunyaKur(); for (let x = ADA0; x < NX; x++) for (let z = 0; z < NZ; z++) { for (let y = 0; y < NY; y++) koy(x, y, z, 0); sutunHesapla(x, z); } }

// Hayatta Kalma: her oyunda değişen ıssız ada
export function agacBlok(x, y, z, r) { const l = [], n = 4 + (r * 3 | 0); for (let i = 0; i < n; i++) l.push([x, y + i, z, T.KUTUK]); for (let a = -2; a <= 2; a++) for (let b = -1; b <= 2; b++) for (let c = -2; c <= 2; c++) { const d = Math.hypot(a, b * 1.1, c); if (d < 2.5 && (a || c || b > 0) && !(d > 2 && karma(x + a, z + c, b + 40) < .35)) l.push([x + a, y + n - 1 + b, z + c, karma(x + a, z + c, b + 7) < .07 ? T.CICEK : karma(x + a, z + c, b) < .4 ? T.YESIL : T.YAPRAK]); } return l; }
function adaKur(s) {
  izgara.fill(0); const H = new Int16Array(4096).fill(-1);
  for (let x = 1; x < 63; x++) for (let z = 1; z < 63; z++) { const uz = Math.hypot(x - 31.5, z - 31.5), d = uz + gurultu(x / 6, z / 6, s) * 6; if (d > 32) continue; const h = GY + Math.round(gurultu(x / 9, z / 9, s + 1) * 8 * Math.min(1, Math.max(0, uz - 5) / 10) * Math.min(1, (32 - d) / 7)); H[x + z * 64] = h; const kum = d > 28.5; for (let y = Math.max(3, GY - 4 - ((32 - d) * .4 | 0)); y <= h; y++) koy(x, y, z, y === h ? (kum ? T.KUM : T.CIM) : y > h - 3 ? (kum ? T.KUM : T.TOPRAK) : T.TAS); }
  const yer = (i, k) => [6 + (karma(i, 1, s + k) * 52 | 0), 6 + (karma(i, 2, s + k) * 52 | 0)], al = [], uzak = (x, z, r) => al.every(q => Math.hypot(q[0] - x, q[1] - z) >= r), h = (x, z) => H[x + z * 64], dene = (n, k, r, f) => { for (let i = 0, c = 0; i < 500 && c < n; i++) { const [x, z] = yer(i, k); if (h(x, z) < 0 || blok(x, h(x, z), z) !== T.CIM || Math.hypot(x - 32, z - 33) < 6 || !uzak(x, z, r)) continue; f(x, h(x, z) + 1, z, i); al.push([x, z]); c++; } };
  dene(9, 20, 6, (x, y, z, i) => { const R = 1.5 + karma(i, 3, s) * 1.1; for (let a = -3; a <= 3; a++) for (let b = -1; b <= 2; b++) for (let c = -3; c <= 3; c++) if (Math.hypot(a, b * 1.1, c) < R + karma(x + a, z + c, b) * .6 && !blok(x + a, y + b, z + c)) koy(x + a, y + b, z + c, T.TAS); }); // kayalar
  dene(8, 30, 4, (x, y, z, i) => { koy(x, y, z, T.KOR); koy(x, y + 1, z, T.KOR); koy(x + 1, y, z, T.KOR); if (karma(i, 4, s) < .5) koy(x, y + 2, z, T.KOR); }); // kristaller
  dene(26, 40, 4.5, (x, y, z, i) => { for (const q of agacBlok(x, y, z, karma(i, 5, s))) if (!blok(q[0], q[1], q[2])) koy(...q); });
  dene(3, 50, 3, (x, y, z) => { koy(x, y - 1, z, T.CICEK); });
}
// Zemin Çöküyor: üst üste ince katlar
export const ZEMIN = [33, 27, 21, 15]; const ZRENK = [[T.MAVI, T.PEMBE, T.SAMAN, T.CAM], [T.YESIL, T.KREM, T.CATI, T.MORCATI], [T.PLATFORM, T.TAHTA, T.MORYAPRAK, T.MAVI]];
function zeminKur(o) { izgara.fill(0); for (let k = 0; k < o.kat; k++) for (let x = 4; x < 60; x++) for (let z = 4; z < 60; z++) { const d = Math.hypot(x - 31.5, z - 31.5); if (d < o.r + (o.genis ? k * 1.9 : -(k % 2) * 1.5) && !(k && d < k * 1.3)) koy(x, ZEMIN[k], z, (x + z) % 2 ? ZRENK[o.tema][k] : ZRENK[o.tema][k] === T.PLATFORM ? T.KREM : T.PLATFORM); } }
// Büyük Turnuva: sade yuvarlak arena ve gökteki yarışın kalkış adası
function diskKur(o) {
  const [ust, alt, sutun, sus] = ARENA[o.tema]; izgara.fill(0); for (let x = 6; x < 59; x++) for (let z = 6; z < 59; z++) { const d = Math.hypot(x - 32, z - 32); if (d >= o.r + .5) continue; koy(x, GY, z, d > o.r - 1 ? sutun : o.renk ? [T.MAVI, T.YESIL, T.PEMBE, T.ALTIN][(x > 31 ? 1 : 0) + (z > 31 ? 2 : 0)] : o.us && x > 45 ? T.MORCATI : o.us && x < 18 ? T.ALTIN : (d / 4 | 0) % 2 ? alt : ust); if (!o.ince) { koy(x, GY - 1, z, sutun); if (d < o.r - 3) koy(x, GY - 2, z, alt); if (d < o.r - 8) koy(x, GY - 3, z, sutun); } if (o.duvar && d > o.r - .6) for (let y = 1; y < 4; y++) koy(x, GY + y, z, y === 3 ? sus : sutun); }
  if (o.engel) for (let i = 0; i < 9; i++) { const a = i / 8 * 6.283, r = i > 7 ? 0 : i % 2 ? 13 : 8, x = Math.round(31 + Math.cos(a) * r), z = Math.round(31 + Math.sin(a) * r); for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) for (let y = 1; y < 4; y++) koy(x + p, GY + y, z + q, y < 3 ? sutun : o.fener ? T.FENER : sus); }
}
function ucusKur() { izgara.fill(0); for (const [X, Z, Y, r] of [[9, 32, 22, 7], [36, 32, 12, 9], [52, 12, 16, 5], [50, 54, 14, 6], [24, 8, 18, 4], [22, 57, 17, 4]]) for (let x = X - r; x <= X + r; x++) for (let z = Z - r; z <= Z + r; z++) { const d = Math.hypot(x - X, z - Z); if (d < r + .3 && x > 0 && z > 0 && x < 63 && z < 63) for (let y = Math.max(0, Y - 1 - ((r - d) * .8 | 0)); y <= Y; y++) koy(x, y, z, y === Y ? T.CIM : y > Y - 2 ? T.TOPRAK : T.TAS); } }
// Boss Kulesi: kulenin tepesindeki yuvarlak arena, her katta başka görünür
const ARENA = [[T.PLATFORM, T.TAS, T.KEMIK, T.ALTIN], [T.KAR, T.MAVI, T.KREM, T.MAVI], [T.CIM, T.TOPRAK, T.KUTUK, T.YESIL], [T.KOYU, T.KARADUVAR, T.KARADUVAR, T.LAV], [T.MORCIM, T.MORCATI, T.KREM, T.PEMBE]];
function arenaKur(t) {
  const [ust, alt, sutun, sus] = ARENA[t]; izgara.fill(0);
  for (let x = 8; x < 57; x++) for (let z = 8; z < 57; z++) { const d = Math.hypot(x - 32, z - 32); if (d < 19.5) { koy(x, GY, z, d > 17.5 ? sutun : Math.abs(d - 8) < .6 || Math.abs(d - 14) < .5 ? alt : ust); koy(x, GY - 1, z, alt); if (d > 18.4 && (x + z) % 3) koy(x, GY + 1, z, sutun); } if (d < 13 && d > 10.5) for (let y = 0; y < GY - 1; y++) koy(x, y, z, y % 5 ? alt : sutun); if (d < 16.5 && d >= 13) koy(x, GY - 2, z, sutun); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, x = Math.round(32 + Math.cos(a) * 18), z = Math.round(32 + Math.sin(a) * 18); for (let y = GY + 1; y < GY + 5; y++) koy(x, y, z, sutun); koy(x, GY + 5, z, i % 2 ? T.FENER : sus); }
  for (const [a, b] of [[25, 25], [25, 38], [39, 25], [39, 38]]) for (let y = GY + 1; y < GY + 4; y++) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) koy(a + i, y, b + k, y === GY + 3 ? sus : sutun); // siper sütunları
}

// Meydan Savaşı: iki kamp, üç bayrak, ikisi birbirinin aynası olan engeller
export const BAYRAK = [[32, 13], [32, 32], [32, 51]];
function meydanKur() {
  izgara.fill(0); const ic = (x, z) => { if (x < 1 || x > 62 || z < 3 || z > 60) return -1; const a = Math.min(x, 63 - x), b = Math.min(z - 2, 61 - z), k = Math.min(a, b) - gurultu(Math.min(x, 63 - x) / 4, z / 4, 61) * 2.6; return Math.hypot(Math.max(0, 7 - a), Math.max(0, 7 - b)) > 7 ? -1 : k; };
  for (let x = 1; x < 63; x++) for (let z = 3; z < 61; z++) {
    const k = ic(x, z); if (k < 0) continue; const R = Math.min(...BAYRAK.map(([a, b]) => Math.hypot(x - a, z - b))), yol = Math.abs(z - 32 - Math.sin(Math.min(x, 63 - x) / 5) * 1.5) < 1.7 || (Math.abs(x - 32) < 1.5 && Math.abs(z - 32) < 20);
    for (let y = Math.max(0, GY - 3 - (Math.min(11, k) * .9 | 0)); y <= GY; y++) koy(x, y, z, y === GY ? R < 1.6 ? T.KEMIK : Math.abs(R - 5.6) < .55 ? T.TAS : yol ? T.YOL : gurultu(Math.min(x, 63 - x) / 5, z / 5, 62) > .66 ? T.TOPRAK : T.CIM : y > GY - 3 ? T.TOPRAK : T.TAS);
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ic(x + a, z + b) < 0)) for (let y = 1; y < 3 + (karma(x, z, 63) < .25); y++) koy(x, GY + y, z, T.TAS);
  }
  const ikiz = (x, y, z, a, b) => { koy(x, y, z, a); koy(63 - x, y, z, b); }, kutuk = [T.KUTUK, T.MORKUTUK];
  for (const z of [12, 20, 43, 51]) for (let x = 3; x < 8; x++) for (let i = -2; i <= 2; i++) { const h = 3 - Math.abs(i); if (ic(x, z + i) < 1 || (!i && x > 3)) continue; ikiz(x, GY + h, z + i, i % 2 ? T.KREM : T.CATI, i % 2 ? T.KREM : T.MORCATI); } // çadırlar
  for (const z of [27, 37]) { for (let y = 1; y < 5; y++) ikiz(9, GY + y, z, ...kutuk); ikiz(9, GY + 5, z, T.FENER, T.FENER); } for (let z = 27; z < 38; z++) ikiz(9, GY + 6, z, z % 2 ? T.ALTIN : T.CATI, z % 2 ? T.PEMBE : T.MORCATI); // kamp kapısı
  for (const [x, z] of [[18, 24], [18, 40], [24, 18], [24, 46], [25, 30], [25, 35]]) for (let i = 0; i < 3; i++) ikiz(x, GY + 1, z + i - 1, ...kutuk); // siper kütükleri
  for (const [x, z, r] of [[20, 10, 1.6], [20, 54, 1.6], [15, 32, 1.3], [24, 24, 1.5], [24, 41, 1.5]]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let y = 1; y < 4; y++) if (Math.hypot(a, b, (y - 1) * .8) < r + karma(a + x, b + z, y) * .4) ikiz(x + a, GY + y, z + b, T.TAS, T.TAS); // kayalar
  for (const [x, z, r] of [[12, 7, .5], [27, 6, .2], [12, 57, .3], [27, 58, .6], [13, 16, .1], [13, 48, .8]]) if (ic(x, z) > 2) for (const [a, y, b, t] of agacBlok(x, GY + 1, z, r)) ikiz(a, y, b, t, t === T.KUTUK ? T.MORKUTUK : t);
}

// Oyuncunun bölümü: hazır bir taban ve onun üstündeki değişiklikler. Taban haritaları değişirse eski bölümler kayar.
function ozelKur() {
  const b = oz.taban; if (b === 'ada') adaKur(oz.tohum); else if (b === 'kule') arenaKur(oz.tema); else if (b === 'zemin') zeminKur(oz); else if (b === 'disk') diskKur(oz); else if (b === 'ucus') ucusKur(); else if (b === 'koy') onsozKur(); else if (b === 'cayir') parcaKur(1); else if (b === 'baris') barisKur(); else if (b === 'gkale') kaleKur(); else if (b === 'meydan') meydanKur(); else {
    izgara.fill(0); if (b === 'duz') { for (let x = 1; x < 63; x++) for (let z = 1; z < 63; z++) { const d = Math.hypot(x - 31.5, z - 31.5) + gurultu(x / 5, z / 5, 12) * 3; if (d < 30) for (let y = Math.max(5, GY - 3 - ((30 - d) * .5 | 0)); y <= GY; y++) koy(x, y, z, y === GY ? T.CIM : y > GY - 3 ? T.TOPRAK : T.TAS); } } else for (let x = 29; x < 36; x++) for (let z = 29; z < 36; z++) koy(x, GY, z, T.PLATFORM); }
  temel = new Uint8Array(4096 * NY); for (let y = 0, i = 0; y < NY; y++) for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++) temel[i++] = blok(x, y, z);
  for (const [i, n, t] of oz.liste) if (!t || RENK[t]) for (let k = i; k < i + n; k++) koy(k & 63, k >> 12, k >> 6 & 63, t);
  isiklar = []; for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) { sutunHesapla(x, z); if (x < 64) for (let y = 0; y < NY; y++) if (isikVer(blok(x, y, z))) isiklar.push([x + .5, y + .5, z + .5, 8]); }
}
export function farkCikar() { const l = []; for (let y = 0, i = 0; y < NY; y++) for (let z = 0; z < 64; z++) for (let x = 0; x < 64; x++, i++) { const t = blok(x, y, z); if (t === temel[i]) continue; const s = l[l.length - 1]; if (s && s[0] + s[1] === i && s[2] === t) s[1]++; else l.push([i, 1, t]); } return l; }

// Gece Kralı'nın kalesi: batıda karanlık köy, ortada avlu, doğuda Hiçhan'ınkine benzesin diye yapılmış sahte taht
export const FENERLER = [[16, 23], [21, 40], [6, 38]], GUNES = []; for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, y, z) < 3.3 && Math.hypot(x, y, z) > 2) GUNES.push([57 + x, GY + 14 + y, 32 + z]);
function kaleKur() {
  izgara.fill(0); isiklar = []; const dolgu = (x0, x1, y0, y1, z0, z1, t) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) koy(x, y, z, t); };
  for (let x = 1; x < 28; x++) for (let z = 8; z < 58; z++) { const d = Math.hypot((x - 16) / 15, (z - 32) / 23) + (gurultu(x / 4, z / 4, 14) - .5) * .2; if (d > 1 && !(x > 20 && z > 13 && z < 51)) continue; for (let y = Math.max(0, GY - 3 - Math.floor(Math.max(0, 1 - d) * 9 + karma(x, z, 5) * 2)); y <= GY; y++) koy(x, y, z, y === GY ? Math.abs(z - 32 - Math.sin(x / 4)) < 1.8 ? T.KUM : T.CIM : y > GY - 3 ? T.TOPRAK : T.TAS); }
  ev(6, 14, 8, 7, 2, 0); ev(9, 44, 8, 7, 3, 0); agac(22, 17, 0, .4); agac(23, 48, 0, .7);
  for (const [x, z] of FENERLER) { dolgu(x, x, GY + 1, GY + 3, z, z, T.KUTUK); koy(x, GY + 4, z, T.KOYU); }
  for (let x = 26; x < 63; x++) for (let z = 13; z < 52; z++) { const a = 4 + (gurultu(x / 4, z / 4, 9) * 7 | 0), R = Math.hypot(x - 53, z - 32); dolgu(x, x, Math.max(0, GY - a), GY - 1, z, z, T.KARADUVAR); koy(x, GY, z, x > 44 ? Math.abs(R - 6) < .6 ? T.PEMBE : Math.abs(z - 32) < 2 ? T.MORCATI : (x + z) % 2 ? T.ZIFT : T.KOYU : Math.abs(z - 32) < 2 ? T.MORCATI : (x >> 1) + (z >> 1) & 1 ? T.TAS : T.ZIFT); }
  const duvar = (x0, x1, z0, z1, h) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const s = x0 === x1 ? z : x; for (let y = 1; y <= h; y++) koy(x, GY + y, z, y === h ? s % 2 ? T.MORCATI : 0 : y === h - 1 ? T.MORCATI : s % 7 === 3 && y === 4 ? T.KOR : T.KARADUVAR); } };
  duvar(26, 26, 13, 51, 9); duvar(44, 44, 13, 51, 9); duvar(62, 62, 13, 51, 11); duvar(26, 62, 13, 13, 9); duvar(26, 62, 51, 51, 9);
  for (const x of [26, 44]) { dolgu(x, x, GY + 1, GY + 7, 29, 35, T.PEMBE); dolgu(x, x, GY + 1, GY + 6, 30, 34, T.KAPI); }
  for (const [x, z] of [[26, 13], [26, 51], [44, 13], [44, 51], [61, 13], [61, 51]]) { dolgu(x - 1, x + 1, GY + 1, GY + 12, z - 1, z + 1, T.KARADUVAR); dolgu(x - 1, x + 1, GY + 13, GY + 13, z - 1, z + 1, T.MORCATI); koy(x, GY + 14, z, T.KOR); }
  for (const [x, z] of [[35, 24], [35, 39], [50, 22], [50, 41], [58, 22], [58, 41]]) { dolgu(x, x + 1, GY + 1, GY + 4, z, z + 1, T.KARADUVAR); dolgu(x, x + 1, GY + 5, GY + 5, z, z + 1, T.KOR); }
  dolgu(60, 61, GY + 1, GY + 1, 29, 35, T.PEMBE); dolgu(61, 61, GY + 2, GY + 2, 30, 34, T.MORCATI); dolgu(61, 61, GY + 3, GY + 7, 31, 33, T.PEMBE); for (const z of [30, 34]) dolgu(61, 61, GY + 3, GY + 5, z, z, T.KOR); // sahte taht
  for (const [x, y, z] of GUNES) koy(x, y, z, T.KOYU);
}

// Yıllar sonra: iki halkın birlikte kurduğu barış evreni. Batısı köyün, doğusu gece çayırının renginde.
export const TAHTYERI = { x: 21.5, z: 32.5 }, KAPSUL = { x: 41.5, z: 36.5 };
function barisKur() {
  izgara.fill(0); isiklar = []; ada(0);
  ev(37, 42, 7, 7, 3, 1); ev(38, 15, 8, 7, 2, 1); ev(21, 15, 8, 7, 2, 0); ev(47, 22, 7, 6, 2, 0); atolye(0);
  const dolgu = (x0, x1, y0, y1, z0, z1, t) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) koy(x, y, z, t); };
  dolgu(11, 19, GY + 1, NY - 1, 25, 39, 0); dolgu(11, 19, GY, GY, 25, 39, T.KEMIK); dolgu(20, 27, GY, GY, 31, 33, T.HALI); // taht köşkü
  for (let i = 0; i < 2; i++) dolgu(12, 17 - i * 2, GY + 1 + i, GY + 1 + i, 28 + i, 36 - i, i ? T.HALI : T.ALTIN); dolgu(12, 13, GY + 3, GY + 3, 31, 33, T.ALTIN); dolgu(12, 12, GY + 4, GY + 6, 31, 33, T.HALI); koy(12, GY + 7, 32, T.FENER);
  dolgu(11, 11, GY + 1, GY + 8, 26, 38, T.KREM); dolgu(11, 11, GY + 3, GY + 7, 27, 30, T.TAHTA); dolgu(11, 11, GY + 3, GY + 7, 34, 37, T.MAVI); for (const z of [26, 38]) for (const x of [12, 18]) { dolgu(x, x, GY + 1, GY + 7, z, z, T.KEMIK); koy(x, GY + 5, z + (z < 32 ? 1 : -1), T.FENER); }
  for (let i = 0; i < 4; i++) dolgu(11, 19, GY + 8 + i, GY + 8 + i, 25 + i * 2, 39 - i * 2, i % 2 ? T.ALTIN : T.CATI); isiklar.push([16, GY + 5, 32, 10]);
  for (const [x, z] of [[39, 27], [28, 27], [28, 37], [46, 29], [46, 35], [54, 29], [54, 35], [61, 29], [61, 35]]) fener(x, z);
  for (let i = 0; i < 90; i++) { const x = 10 + (karma(i, 1, 95) * 46 | 0), z = 10 + (karma(i, 2, 95) * 46 | 0); if (blok(x, GY, z) === T.CIM && !blok(x, GY + 1, z)) koy(x, GY, z, i % 3 ? T.CICEK : T.PEMBE); }
  for (let i = 0, n = 0; i < 300 && n < 14; i++) { const x = 9 + (karma(i, 1, 92) * 48 | 0), z = 6 + (karma(i, 2, 92) * 52 | 0), a = ATOLYE[0]; if (Math.hypot(x - 32, z - 32) < 13 || Math.abs(z - 32) < 9 || Math.hypot(x - a.x, z - a.z) < 8 || blok(x, GY + 1, z)) continue; let bos = true; for (let p = -3; p <= 3 && bos; p++) for (let q = -3; q <= 3; q++) if (blok(x + p, GY + 2, z + q) || blok(x + p, GY + 5, z + q)) { bos = false; break; } if (bos) { agac(x, z, x >= 32 ? 1 : 0, karma(i, 3, 91)); n++; } }
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) sutunHesapla(x, z);
}

export function dunyaKur() {
  izgara.fill(0); isiklar = [];
  ada(0); ada(1);
  // akşam köyü
  ev(36, 40, 8, 7, 3, 0); ev(38, 17, 8, 7, 2, 0); ev(21, 16, 8, 7, 2, 0); ev(13, 29, 7, 8, 0, 0); ev(47, 21, 7, 6, 2, 0);
  // gece çayırı
  ev(179, 17, 7, 7, 2, 1); ev(204, 33, 7, 8, 1, 1); ev(180, 41, 8, 7, 3, 1);
  atolye(0); atolye(1);
  for (const [x, z] of [[39, 26], [34, 39], [26, 28], [45, 29], [45, 35], [54, 29], [54, 35], [61, 29], [61, 35], [31, 45], [30, 22]]) fener(x, z);
  for (const [x, z] of [[186, 28], [186, 36], [197, 37], [178, 29], [178, 35], [169, 29], [169, 35], [162, 29], [162, 35], [197, 14], [191, 48]]) fener(x, z);
  for (let t = 0; t < 2; t++) for (let i = 0, n = 0; i < 400 && n < (t ? 34 : 17); i++) {
    const x = (t ? 162 : 8) + (karma(i, 1, t + 60) * 52 | 0), z = 3 + (karma(i, 2, t + 60) * 58 | 0), m = MERKEZ[t], a = ATOLYE[t];
    if (Math.hypot(x - m.x, z - m.z) < 13 || Math.abs(z - 32) < 7 || Math.hypot(x - a.x, z - a.z) < 8) continue;
    let bos = true; const y = durakY2(x, z);
    for (let p = -3; p <= 3 && bos; p++) for (let q = -3; q <= 3; q++) { const b = blok(x + p, y + 1, z + q), c = blok(x + p, y + 4, z + q); if (b || c) { bos = false; break; } }
    if (bos && y > 0) { agac(x, z, t, karma(i, 3, t)); n++; }
  }
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) sutunHesapla(x, z);
}

function sarayKur() { // görünüş animasyonlardan: gri taş, altın şerit, mor ışık, bordo halı
  izgara.fill(0); isiklar = [];
  const dolgu = (x0, x1, y0, y1, z0, z1, t) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) koy(x, y, z, t); };
  const top = (x, y, z, r, f) => { for (let i = -r | 0; i <= r; i++) for (let j = -r | 0; j <= r; j++) for (let k = -r | 0; k <= r; k++) if (Math.hypot(i, j * 1.2, k) <= r - karma(x + i, z + k, y + j) * .6) { const t = f(j); if (t) koy(x + i, y + j, z + k, t); } };
  // bahçe: solu bizim köyün yeşili, sağı gece çayırının moru
  for (let x = 1; x < 31; x++) for (let z = 9; z < 56; z++) { const d = Math.hypot((x - 17) / 16, (z - 32) / 21) + (gurultu(x / 4, z / 4, 4) - .5) * .25; if (d > 1 && !(x > 24 && z > 14 && z < 50)) continue; const mor = z + gurultu(x / 3, z / 3, 8) * 4 > 34; for (let y = Math.max(0, GY - 2 - Math.floor(Math.max(0, 1 - d) * 11 + karma(x, z, 2) * 2)); y <= GY; y++) koy(x, y, z, y === GY ? Math.abs(z - 32 - Math.sin(x / 5)) < 2.2 ? T.KUM : mor ? T.MORCIM : T.YESIL : y > GY - 3 ? T.TOPRAK : T.TAS); }
  for (const [x, z, m] of [[12, 22], [22, 20], [14, 44, 1], [23, 46, 1]]) { dolgu(x, x, GY + 1, GY + 5, z, z, m ? T.MORKUTUK : T.KUTUK); top(x, GY + 7, z, 3, () => m ? karma(x, z, 3) < .3 ? T.PEMBE : T.MORYAPRAK : T.YAPRAK); }
  ev(13, 13, 7, 6, 2, 0);
  for (let i = 0; i < 46; i++) { const x = 4 + (karma(i, 1, 70) * 24 | 0), z = 16 + (karma(i, 2, 70) * 13 | 0); if (blok(x, GY, z) === T.YESIL && !blok(x, GY + 1, z)) isiklar.length < 60 && koy(x, GY, z, i % 3 ? T.CICEK : T.HALI); }
  for (const [x, y, z, m] of [[8, 34, 22], [15, 37, 36, 1], [5, 36, 45, 1], [22, 35, 14], [24, 33, 52, 1]]) top(x, y, z, 3, j => j > 0 ? (m ? T.PEMBE : T.YESIL) : T.TOPRAK); // gökte asılı parçalar
  // salonlar
  const salon = (h, yuk) => {
    for (let x = h.x0; x <= h.x1; x++) for (let z = h.z0; z <= h.z1; z++) {
      const kx = x === h.x0 || x === h.x1, kz = z === h.z0 || z === h.z1, alt = 3 + (gurultu(x / 4, z / 4, 6) * 8 | 0); dolgu(x, x, Math.max(0, GY - alt), GY - 1, z, z, T.KARADUVAR);
      const a = Math.abs(z - 32); koy(x, GY, z, a < 2 ? T.HALI : a === 2 ? T.ALTIN : (x + z) % 2 ? T.ZIFT : T.KOYU); if (!kx && !kz) continue;
      const s = kx ? z : x; for (let y = 1; y <= yuk; y++) koy(x, GY + y, z, y === 1 || y === yuk ? T.ALTIN : kz && s % 6 === 3 && y > 2 && y < yuk - 2 ? T.KOR : T.KARADUVAR); if (kz && s % 6 === 3) isiklar.push([x + .5, GY + yuk / 2, z + .5, 7]);
    } };
  const sutun = (x, z, yuk) => { dolgu(x - 1, x + 2, GY + 1, GY + 1, z - 1, z + 2, T.ALTIN); dolgu(x, x + 1, GY + 2, GY + yuk, z, z + 1, T.KEMIK); const ic = z < 32 ? z + 2 : z - 1; koy(x, GY + 4, ic, T.KOYU); koy(x, GY + 5, ic, T.KOR); isiklar.push([x + .5, GY + 5.5, ic + .5, 9]); };
  for (const h of SARAY) { salon(h, 10); for (let x = h.x0 + 6; x < h.x1 - 3; x += 7) { sutun(x, h.z0 + 5, 9); sutun(x, h.z1 - 6, 9); } }
  // ön cephe: basamak basamak yükselen taş, altın şeritler, ışıklı pencereler, ikiz kule
  const cephe = (z0, z1, y1, x0, x1) => { for (let z = z0; z <= z1; z++) for (let y = 1; y <= y1; y++) for (let x = x0; x <= x1; x++) koy(x, GY + y, z, y === 1 || y === y1 || y % 6 === 0 ? T.ALTIN : (z - 32) % 4 === 0 && y % 6 === 3 ? T.KOR : z === z0 || z === z1 ? T.KARADUVAR : T.KEMIK); };
  cephe(16, 48, 9, 30, 30); cephe(22, 42, 14, 29, 30); cephe(26, 38, 19, 29, 30);
  for (const z of [27, 35]) { dolgu(29, 31, GY + 20, GY + 22, z, z + 2, T.KEMIK); koy(29, GY + 21, z + 1, T.KOR); dolgu(28, 32, GY + 23, GY + 23, z - 1, z + 3, T.CATI); dolgu(29, 31, GY + 24, GY + 24, z, z + 2, T.ALTIN); koy(30, GY + 25, z + 1, T.CATI); koy(30, GY + 27, z + 1, T.KOR); }
  for (const z of [22, 42, 16, 48]) { const y = z === 22 || z === 42 ? 15 : 10; dolgu(29, 31, GY + y, GY + y, z - 1, z + 1, T.CATI); koy(30, GY + y + 1, z, T.ALTIN); koy(30, GY + y + 3, z, T.KOR); }
  dolgu(29, 30, GY + 1, GY + 7, 29, 35, T.ALTIN); for (const z of [28, 36]) isiklar.push([28, GY + 4, z, 9]);
  // taht odası
  salon(TAHT, 18); for (let x = TAHT.x0 + 5; x < TAHT.x1 - 6; x += 7) { sutun(x, 16, 17); sutun(x, 46, 17); }
  for (let i = 0; i < 3; i++) for (let x = 131 + i * 2; x < TAHT.x1; x++) for (let z = 24 + i * 2; z <= 40 - i * 2; z++) koy(x, GY + 1 + i, z, x === 131 + i * 2 || z === 24 + i * 2 || z === 40 - i * 2 ? T.ALTIN : T.KEMIK);
  dolgu(137, 138, GY + 4, GY + 5, 30, 34, T.KOYU); dolgu(138, 138, GY + 4, GY + 10, 30, 34, T.KOYU); for (const z of [30, 34]) dolgu(136, 137, GY + 4, GY + 6, z, z, T.KOYU);
  for (let z = 20; z <= 44; z++) for (let y = 1; y < 18; y++) { const d = Math.hypot(z - 32, y - 9.5); if (d < 7.6) koy(139, GY + y, z, d > 5.2 && d < 6.4 && y > 9 && z % 2 === 0 ? [T.ALTIN, T.TAHTA, T.MAVI, T.KREM][karma(z, y, 5) * 4 | 0] : T.KOYU); else if (d < 8.7) koy(139, GY + y, z, T.ALTIN); }
  for (const [y, z] of [[7, 26], [7, 38], [6, 27], [6, 37]]) { koy(139, GY + y, z, T.KOR); isiklar.push([137, GY + y, z, 9]); }
  dolgu(TAHT.x0, TAHT.x1, GY + 19, GY + 19, TAHT.z0, TAHT.z1, T.KOYU);
  for (const [i, x] of [30, 50, 76, 106].entries()) { if (i) dolgu(x, x, GY + 1, GY + 7, 29, 35, T.ALTIN); dolgu(i ? x : 29, x, GY + 1, GY + 6, 30, 34, i ? T.KAPI : 0); if (i) koy(x, GY + 4, 32, T.KOR); isiklar.push([x - .5, GY + 4, 32.5, 9]); }
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) sutunHesapla(x, z);
}

// ---- Görüntü: 16x16'lık parçalar, yüzey ayıklama, köşe gölgesi ve pişmiş fener ışığı ----
// 8x8 karelik doku tablosu. 0: herkesin kullandığı gri doku, t: t numaralı bloğun oyuncunun çizdiği dokusu.
let tepeY = NY; let doku; const AN = 128, SEV = [0, 1, 2, 3, 4].map(s => ({ data: new Uint8Array((AN >> s) ** 2 * 4), width: AN >> s, height: AN >> s }));
function kareYaz(t, renk) { // renk(x, y) -> [r, g, b], y aşağıdan yukarı. Küçük boyları kare kare hesaplar ki komşu doku sızmasın.
  let a = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) a.push(renk(x, y));
  for (let s = 0, n = 16; s < 5; s++, n >>= 1) { const D = SEV[s], x0 = (t & 7) * n, y0 = (t >> 3) * n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) D.data.set([...a[x + y * n], 255], (x0 + x + (y0 + y) * D.width) * 4); const b = [], h = n >> 1; for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) b.push([0, 1, 2].map(c => (a[2 * x + 2 * y * n][c] + a[2 * x + 1 + 2 * y * n][c] + a[2 * x + (2 * y + 1) * n][c] + a[2 * x + 1 + (2 * y + 1) * n][c]) / 4)); a = b; }
}
const tane = (x, y) => { let g = 226 + karma(x >> 1, y >> 1, 77) * 29; if (x === 0 || y === 0) g -= 20; if (x === 15 || y === 15) g = Math.min(255, g + 12); return g; };
function blokDokusu() {
  kareYaz(0, (x, y) => { const g = tane(x, y); return [g, g, g]; }); const d = new THREE.DataTexture(SEV[0].data, AN, AN); d.mipmaps = SEV; d.generateMipmaps = false; d.magFilter = THREE.NearestFilter; d.minFilter = THREE.NearestMipmapLinearFilter; d.needsUpdate = true; return d;
}
export function dokuKur(m) { dokular = m; for (const t in m) { const p = m[t].p; kareYaz(+t, (x, y) => [0, 1, 2].map(c => parseInt(p[(x + (15 - y) * 16) * 3 + c], 16) * 17)); } if (doku) doku.needsUpdate = true; }
export function dokuAsil(t, taraf = 0) { let s = ''; const h = RENK[t][taraf]; for (let y = 15; y >= 0; y--) for (let x = 0; x < 16; x++) for (const k of [16, 8, 0]) s += Math.min(15, Math.round((h >> k & 255) * tane(x, y) / 255 / 17)).toString(16); return s; }
const YUZ = [ // normal, 4 köşe (saat yönü tersine), parlaklık
  { n: [1, 0, 0], k: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], p: .82 },
  { n: [-1, 0, 0], k: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], p: .7 },
  { n: [0, 1, 0], k: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], p: 1 },
  { n: [0, -1, 0], k: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], p: .45 },
  { n: [0, 0, 1], k: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], p: .76 },
  { n: [0, 0, -1], k: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], p: .64 },
];
const UV = [[.01, .01], [.99, .01], [.99, .99], [.01, .99]];
const TON = [[1.0, .84, .92], [.74, .82, 1.12]];
const dolu = (x, y, z) => { const t = blok(x, y, z); return t ? 1 : 0; };

function parcaGeo(px, pz) {
  const P = [], C = [], U = [], X = [], Sl = []; let n = 0; const golgeli = saray !== 1, gec = saray === 7 && (oz.gok === 1 || oz.gok === 5), YL = !golgeli ? [1, 1, 1] : gec ? [1.06, 1.08, 1.14] : gunduz() ? [1.1, 1.06, .98] : [1.24, 1.13, .96], YG = !golgeli ? YL : gec ? [.84, .86, .94] : gunduz() ? [.7, .74, .88] : [.72, .74, .92]; const taraf = saray === 7 ? (oz.taban === 'baris' || oz.taban === 'meydan' ? +(px > 1) : oz.taban === 'cayir' ? 1 : oz.taban === 'koy' ? 0 : oz.renk) : saray === 2 || (saray === 3 && px > 1) || (saray === 4 && px > 6) || (!saray && px * 16 >= ORTA) ? 1 : 0, ton = gunduz() ? [1.34, 1.28, 1.16] : saray === 1 ? [.92, .87, 1] : TON[taraf], sic = saray === 1 ? [.62, .54, .9] : [1, .72, taraf ? .75 : .34];
  const yakin = isiklar.filter(i => Math.abs(i[0] - px * 16 - 8) < 18 && Math.abs(i[2] - pz * 16 - 8) < 18).slice(0, saray === 7 ? 26 : 999);
  for (let y = 0; y < NY; y++) for (let z = pz * 16; z < pz * 16 + 16; z++) for (let x = px * 16; x < px * 16 + 16; x++) {
    const t = blok(x, y, z); if (!t) continue;
    const dk = dokular[t], hex = dk ? 0xffffff : RENK[t][taraf], du = dk ? (t & 7) / 8 : 0, dv = dk ? (t >> 3) / 8 : 0, pr = .93 + karma(x + y * 7, z, 11) * .14, r = (hex >> 16) / 255 * pr, g = (hex >> 8 & 255) / 255 * pr, b = (hex & 255) / 255 * pr, isik = ISIYAN.has(t) || !!dk?.isik;
    const cimli = gr.d > 0 && t === T.CIM && !dk && !dolu(x, y + 1, z) && karma(x, z, 40) < .34;
    for (const f of YUZ) {
      const [a, c, e] = f.n, bak = a > 0 || c > 0 || e > 0; if (dolu(x + a, y + c, z + e)) continue;
      const ao = [];
      for (let i = 0; i < 4; i++) {
        const k = f.k[i], vx = x + k[0], vy = y + k[1], vz = z + k[2]; P.push(vx, vy, vz); Sl.push(0); U.push(du + UV[i][0] / 8, dv + UV[i][1] / 8);
        if (isik) { C.push(Math.min(1, r * 1.1), Math.min(1, g * 1.1), Math.min(1, b)); ao.push(3); continue; }
        const s = [k[0] ? 1 : -1, k[1] ? 1 : -1, k[2] ? 1 : -1]; let q;
        if (a) { const A = dolu(x + a, y + s[1], z), B = dolu(x + a, y, z + s[2]); q = A && B ? 0 : 3 - A - B - dolu(x + a, y + s[1], z + s[2]); }
        else if (c) { const A = dolu(x + s[0], y + c, z), B = dolu(x, y + c, z + s[2]); q = A && B ? 0 : 3 - A - B - dolu(x + s[0], y + c, z + s[2]); }
        else { const A = dolu(x + s[0], y, z + e), B = dolu(x, y + s[1], z + e); q = A && B ? 0 : 3 - A - B - dolu(x + s[0], y + s[1], z + e); }
        ao.push(q);
        let L = 0; for (const i2 of yakin) { const d = Math.hypot(vx - i2[0], vy - i2[1], vz - i2[2]); if (d < i2[3]) L += (1 - d / i2[3]) ** 2; }
        L = Math.min(L, .8); const par = f.p * (.55 + q * .15) * .86, lt = !golgeli ? YL : bak && gunesli(blok, x + .5 + (k[0] - .5) * .84 + a * .1, y + .5 + (k[1] - .5) * .84 + c * .1, z + .5 + (k[2] - .5) * .84 + e * .1, tepeY) ? YL : YG;
        C.push(Math.min(1, r * (par * ton[0] * lt[0] + L * sic[0])), Math.min(1, g * (par * ton[1] * lt[1] + L * sic[1])), Math.min(1, b * (par * ton[2] * lt[2] + L * sic[2])));
      }
      if (ao[0] + ao[2] > ao[1] + ao[3]) X.push(n, n + 1, n + 2, n, n + 2, n + 3); else X.push(n + 1, n + 2, n + 3, n + 1, n + 3, n); n += 4;
    }
    if (cimli) { const lt = !golgeli || gunesli(blok, x + .5, y + 1.1, z + .5, tepeY) ? YL : YG; cimEkle({ P, C, U, X, S: Sl, ton }, x, y + 1, z, karma(x, z, 47), taraf, karma, lt); n = P.length / 3; }
  }
  if (!n) return null;
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  G.setAttribute('color', new THREE.Uint8BufferAttribute(C.map(v => Math.max(0, v * 255 | 0)), 3, true)); G.setAttribute('sal', new THREE.Uint8BufferAttribute(Sl, 1, true)); G.setIndex(X); G.computeBoundingSphere(); return G;
}

export class DunyaGoruntu {
  constructor(sahne) {
    doku ??= blokDokusu();
    this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, map: doku }); this.ruz = ruzgar(this.mat); this.hale = new Hale(); this.haleP = []; this.haleK = true;
    this.kok = [new THREE.Group(), new THREE.Group()]; sahne.add(...this.kok); this.parca = new Map(); this.kirli = new Set();
    // uzayda süzülen kayalar: çarpılır, mermi ve füzeyi durdurur, siper olur
    this.kaya = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), 100); this.kaya.frustumCulled = false; sahne.add(this.kaya);
    const renk = new THREE.Color(), R = [0x8f7cc4, 0x5d4a8c, 0xb58aa0, 0x4f5f9e, 0xe57fc4]; this.kayaB = [];
    for (let i = 0; i < 100; i++) { const siper = i < 20, a = karma(i, 1, 3) * 6.283, b = siper ? 3.2 + karma(i, 4, 3) * 2.6 : .8 + karma(i, 4, 3) ** 2 * 5, r = siper ? 12 + karma(i, 2, 3) * 6 : 17 + karma(i, 2, 3) * 34; // ilk 20 kaya rotanın kenarında siper olur
      const x = siper ? 72 + i * 4.2 : 66 + karma(i, 3, 3) * 92, y = 22 + Math.sin(a) * r * .8; let z = 32 + Math.cos(a) * r; while (HALKA.some(h => Math.hypot(h[0] - x, h[1] - y, h[2] - z) < b * .62 + 4.5)) z += z < 32 ? -1 : 1; // halkaların önü açık kalsın
      this.kayaB.push({ x, y, z, b, r: b * .62, h: (karma(i, 5, 3) - .5) * (siper ? .4 : 1) }); this.kaya.setColorAt(i, renk.setHex(R[i % 5])); }
    this.kayaD = this.kayaB; this.kayaS = this.kayaB.map((k, i) => ({ x: -20 + karma(i, 1, 30) * 150, y: 2 + karma(i, 2, 30) * 42, z: 32 + (i % 2 ? 1 : -1) * (30 + karma(i, 3, 30) * 45), b: 1.5 + karma(i, 4, 30) * 7, r: 0, h: k.h })); // sarayın çevresinde süzülen evren parçaları
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  kur() {
    saray === 7 ? ozelKur() : saray === 4 ? yarisKur() : saray === 5 ? parcaKur(0) : saray === 6 ? onsozKur() : saray === 3 ? barisKur() : saray === 2 ? parcaKur() : saray ? sarayKur() : dunyaKur(); this.kayaB = saray ? this.kayaS : this.kayaD; const kr = new THREE.Color(); this.kayaS.forEach((k, i) => this.kaya.setColorAt(i, kr.setHex((saray ? [0x6b4a34, 0x5a3d2c, 0x5f8040, 0xc46aa8, 0x7b57a6] : [0x8f7cc4, 0x5d4a8c, 0xb58aa0, 0x4f5f9e, 0xe57fc4])[i % 5]))); this.kaya.instanceColor.needsUpdate = true; for (const m of this.parca.values()) { m.geometry.dispose(); m.removeFromParent(); } this.parca.clear(); this.kirli.clear();
    this.ciz();
  }
  aydin(x, y, z) { return saray === 1 || gunesli(blok, x, y, z, tepeY); }
  haleKur() { this.haleK = false; for (const p of this.haleP) { p.geometry.dispose(); p.removeFromParent(); } this.haleP = []; if (!gr.d) return; for (const u of [0, 1]) { const l = isiklar.filter(i => (i[0] >= ORTA ? 1 : 0) === u).slice(0, 400).map(i => { const t = blok(Math.floor(i[0]), Math.floor(i[1]), Math.floor(i[2])); return [i[0], i[1], i[2], t === T.KOR ? [.75, .62, 1] : t === T.LAV ? [1, .45, .15] : u ? [1, .7, .85] : [1, .74, .36]]; }); if (l.length) this.haleP.push(this.hale.kur(this.kok[u], l)); } }
  ciz() { tepeY = 0; for (let y = NY - 1; y > 0 && !tepeY; y--) for (let i = y * NX * NZ, s = i + NX * NZ; i < s; i++) if (izgara[i]) { tepeY = y; break; } this.haleK = true; for (let x = 0; x < NX / 16; x++) for (let z = 0; z < NZ / 16; z++) this.parcaCiz(x, z); }
  parcaCiz(x, z) {
    const k = x + ',' + z, g = parcaGeo(x, z); let m = this.parca.get(k);
    if (!g) { if (m) m.visible = false; return; }
    if (m) { m.geometry.dispose(); m.geometry = g; m.visible = true; } else { m = new THREE.Mesh(g, this.mat); m.matrixAutoUpdate = true; this.kok[x * 16 >= ORTA ? 1 : 0].add(m); this.parca.set(k, m); }
  }
  sil(x, y, z) { if (blok(x, y, z)) this.yaz(x, y, z, 0); }
  yaz(x, y, z, tur) {
    const eski = blok(x, y, z); koy(x, y, z, tur); if (tur && y > tepeY) tepeY = y; sutunHesapla(x, z);
    if (saray === 7 && isikVer(eski) !== isikVer(tur)) { this.haleK = true; if (isikVer(tur)) isiklar.push([x + .5, y + .5, z + .5, 8]); else isiklar = isiklar.filter(i => i[0] !== x + .5 || i[1] !== y + .5 || i[2] !== z + .5); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const p = (x >> 4) + a, q = (z >> 4) + b; if (p >= 0 && q >= 0 && p < NX / 16 && q < NZ / 16) this.kirli.add(p + ',' + q); } }
    const e = (a, b) => { if (a >= 0 && b >= 0 && a < NX && b < NZ) this.kirli.add((a >> 4) + ',' + (b >> 4)); };
    e(x, z); e(x - 1, z); e(x + 1, z); e(x, z - 1); e(x, z + 1);
  }
  kayaCarp(x, y, z, r) { if (saray || x < ADA0 || x > ADA1) return null; for (const k of this.kayaB) { const R = k.r + r, a = x - k.x, b = y - k.y, c = z - k.z; if (a < R && a > -R && b < R && b > -R && c < R && c > -R && a * a + b * b + c * c < R * R) return k; } return null; }
  kayaArkasi(a, b) { // iki nokta arasını kaya kapatıyor mu
    if (saray) return false; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz || 1;
    for (const k of this.kayaB) { const t = Math.min(1, Math.max(0, ((k.x - a.x) * dx + (k.y - a.y - 1) * dy + (k.z - a.z) * dz) / L)); if ((a.x + dx * t - k.x) ** 2 + (a.y + 1 + dy * t - k.y) ** 2 + (a.z + dz * t - k.z) ** 2 < k.r * k.r * .8) return true; } return false; }
  guncelle(kay, t) { // kay: rakip dünyanın görsel uzaklığı
    this.ruz.zaman.value = this.hale.m.uniforms.zaman.value = t; if (this.haleK) this.haleKur();
    for (const k of this.kirli) { this.kirli.delete(k); const [a, b] = k.split(',').map(Number); this.parcaCiz(a, b); break; } // karede en çok bir parça
    this.kok[1].position.x = kay; this.kok[1].visible = kay < 150; this.kaya.visible = kay < 330;
    if (this.kaya.visible) { this.kayaB.forEach((b, i) => { this.e.set(t * b.h * .5, t * b.h * .7 + i, 0); this.kaya.setMatrixAt(i, this.m.compose(this.p.set(b.x + kay * uzayK(b.x), b.y, b.z), this.q.setFromEuler(this.e), this.s.setScalar(b.b))); }); this.kaya.instanceMatrix.needsUpdate = true; }
  }
}

// ---- Fizik ----
let gecirgen = -1; export const gecirAyar = t => { gecirgen = t; }; // Hayatta Kalma'da oyuncu kapıdan geçer, gölgeler geçemez
export function carpar(x, y, z, r, h) {
  for (let a = Math.floor(x - r); a <= Math.floor(x + r); a++) for (let c = Math.floor(z - r); c <= Math.floor(z + r); c++)
    for (let b = Math.floor(y + .001); b <= Math.floor(y + h); b++) { const t = blok(a, b, c); if (t && t !== gecirgen) return true; }
  return false;
}
export function yuru(v, dt) {
  const r = .3, h = 1.7; let engel = false;
  const dx = v.vx * dt, dz = v.vz * dt;
  if (!carpar(v.x + dx, v.y, v.z, r, h)) v.x += dx; else engel = Math.abs(dx) > .002;
  if (!carpar(v.x, v.y, v.z + dz, r, h)) v.z += dz; else engel = engel || Math.abs(dz) > .002;
  v.vy = Math.max(-30, v.vy - 24 * dt); const dy = v.vy * dt;
  if (!carpar(v.x, v.y + dy, v.z, r, h)) { v.y += dy; v.yerde = false; }
  else { if (dy < 0) { v.y = Math.floor(v.y + dy) + 1; if (carpar(v.x, v.y, v.z, r, h)) v.y = Math.floor(v.y) + 1; v.yerde = true; } v.vy = 0; }
  if (engel && v.yerde) { // bir blokluk basamağa kendiliğinden zıpla
    const L = Math.hypot(v.vx, v.vz) || 1, nx = v.x + v.vx / L * .5, nz = v.z + v.vz / L * .5;
    if (!carpar(nx, v.y + 1.02, nz, r * .8, h) && !carpar(v.x, v.y + 1.02, v.z, r, h)) { v.vy = 7.9; v.yerde = false; }
  }
  return engel;
}
export function gorur(ax, ay, az, bx, by, bz) {
  const d = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(d / .5);
  for (let i = 1; i < n; i++) { const k = i / n; if (blok(Math.floor(ax + (bx - ax) * k), Math.floor(ay + (by - ay) * k), Math.floor(az + (bz - az) * k))) return false; }
  return true;
}

// ---- Yol bulma (A*) ----
const G = new Float32Array(NX * NZ), GEL = new Int32Array(NX * NZ), DAMGA = new Int32Array(NX * NZ), KAPALI = new Int32Array(NX * NZ); let damga = 0;
const KOMSU = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const gecer = (a, b) => durak[b] >= 0 && durak[b] - durak[a] <= 1 && durak[a] - durak[b] <= 3;
export function yolBul(x0, z0, x1, z1) {
  x0 |= 0; z0 |= 0; x1 = Math.min(NX - 2, Math.max(1, x1 | 0)); z1 = Math.min(NZ - 2, Math.max(1, z1 | 0));
  if (durakY(x0, z0) < 0) { let b = null, m = 9; for (const [a, c] of KOMSU) if (durakY(x0 + a, z0 + c) >= 0 && Math.hypot(a, c) < m) { m = Math.hypot(a, c); b = [x0 + a, z0 + c]; } if (!b) return []; [x0, z0] = b; }
  damga++; const bas = x0 + z0 * NX, son = x1 + z1 * NX, yig = [], F = [];
  const it = (n, f) => { let i = yig.length; yig.push(n); F.push(f); while (i) { const p = i - 1 >> 1; if (F[p] <= f) break; yig[i] = yig[p]; F[i] = F[p]; i = p; } yig[i] = n; F[i] = f; };
  const cek = () => { const r = yig[0], n = yig.pop(), f = F.pop(); if (yig.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= yig.length) break; if (c + 1 < yig.length && F[c + 1] < F[c]) c++; if (F[c] >= f) break; yig[i] = yig[c]; F[i] = F[c]; i = c; } yig[i] = n; F[i] = f; } return r; };
  const H = n => { const a = Math.abs(n % NX - x1), b = Math.abs((n / NX | 0) - z1); return Math.max(a, b) + .41 * Math.min(a, b); };
  G[bas] = 0; GEL[bas] = -1; DAMGA[bas] = damga; it(bas, H(bas)); let en = bas, enH = H(bas);
  while (yig.length) {
    const n = cek(); if (KAPALI[n] === damga) continue; KAPALI[n] = damga;
    const h = H(n); if (h < enH) { enH = h; en = n; } if (n === son) break;
    const x = n % NX, z = n / NX | 0;
    for (const [a, c] of KOMSU) {
      const X = x + a, Z = z + c; if (X < 1 || Z < 1 || X >= NX - 1 || Z >= NZ - 1) continue; const m = X + Z * NX;
      if (KAPALI[m] === damga || !gecer(n, m)) continue; if (a && c && !(gecer(n, x + a + z * NX) && gecer(n, x + Z * NX))) continue;
      const kenar = durak[m - 1] < 0 || durak[m + 1] < 0 || durak[m - NX] < 0 || durak[m + NX] < 0 ? 2.5 : 0;
      const g = G[n] + (a && c ? 1.41 : 1) + kenar + Math.abs(durak[m] - durak[n]) * .4;
      if (DAMGA[m] !== damga || g < G[m]) { DAMGA[m] = damga; G[m] = g; GEL[m] = n; it(m, g + H(m)); }
    }
  }
  const y = []; for (let n = en; n !== -1; n = GEL[n]) y.push([n % NX + .5, (n / NX | 0) + .5]); return y.reverse();
}
export function bosYer(taraf, enAz = 6, enCok = 24) { // düz zeminde rastgele, merkezden ulaşılabilir nokta
  const m = MERKEZ[taraf];
  for (let i = 0; i < 80; i++) { const a = Math.random() * 6.283, d = enAz + Math.random() * (enCok - enAz), x = m.x + Math.cos(a) * d | 0, z = m.z + Math.sin(a) * d | 0, y = durakY(x, z);
    if (y >= GY + 1 && y <= GY + 3) { const l = yolBul(m.x, m.z, x, z).at(-1); if (l && l[0] === x + .5 && l[1] === z + .5) return { x: x + .5, y, z: z + .5 }; } }
  return { x: m.x + 3, y: GY + 1, z: m.z };
}

// ---- Gökyüzü ve gezegenler ----
const yumusak = a => { a = Math.min(1, Math.max(0, a)); return a * a * (3 - 2 * a); };
const GOK = [{ ust: 0x2b1a55, orta: 0x8a4a9e, ufuk: 0xf09a7a }, { ust: 0x060a26, orta: 0x16205a, ufuk: 0x4a3f93 }, { ust: 0x222c70, orta: 0x57468f, ufuk: 0xd99ba0 }, { ust: 0x0b1036, orta: 0x3a2f7c, ufuk: 0xc977b4 }, { ust: 0x3f8fdc, orta: 0x8fcdf0, ufuk: 0xffe9c4 }, { ust: 0x2f7fd8, orta: 0x7fd0f0, ufuk: 0xffd9b8 }, { ust: 0x2a1a4a, orta: 0x7a4478, ufuk: 0xe58a6a }, { ust: 0x2b1a55, orta: 0x8a4a9e, ufuk: 0xf09a7a }];
function gezegenGeo(rakip) { // videolardaki bloklu gezegenler
  const R = 15, P = [], C = [], X = []; let n = 0; const ic = (x, y, z) => x * x + y * y + z * z <= R * R;
  const gun = rakip ? [-.55, .45, .5] : [.55, .45, .5], c = new THREE.Color();
  for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) if (ic(x, y, z)) {
    let renk = null, sehir = false;
    for (const f of YUZ) { if (ic(x + f.n[0], y + f.n[1], z + f.n[2])) continue;
      if (renk === null) { const s = rakip ? 31 : 53, k = gurultu(x / 6 + 40, (z + y * .7) / 6 + 40, s) * .7 + gurultu(y / 4 + 20, x / 4 + 20, s + 1) * .3;
        renk = y > R * .8 ? 0xf2f4ff : k > .53 ? (gurultu(y / 5 + 9, z / 5 + x / 9 + 9, s + 2) > .5 ? (rakip ? 0xb8a23c : 0xe07aa0) : 0x4c8f35) : 0x2766a6; sehir = rakip && k > .53 && karma(x * 31 + y, z, 8) < .16; c.setHex(renk); }
      const d = Math.max(0, (x * gun[0] + y * gun[1] + z * gun[2]) / R), L = (.2 + d * .95) * (f.p * .4 + .6);
      for (const k of f.k) { P.push(x + k[0] - .5, y + k[1] - .5, z + k[2] - .5); sehir && d < .35 ? C.push(1, .85, .45) : C.push(Math.min(1, c.r * L), Math.min(1, c.g * L), Math.min(1, c.b * L + .03)); }
      X.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(X); return g;
}
export class Gokyuzu {
  constructor(sahne) {
    this.sahne = sahne; sahne.fog = new THREE.Fog(0xffffff, 45, 135);
    this.u = { ust: { value: new THREE.Color() }, orta: { value: new THREE.Color() }, ufuk: { value: new THREE.Color() } };
    this.kok = new THREE.Group(); sahne.add(this.kok);
    const kubbe = new THREE.Mesh(new THREE.SphereGeometry(480, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 ust,orta,ufuk;varying float h;void main(){float k=clamp(h,-.35,1.);vec3 c=k<0.?mix(ufuk,ust,-k*2.4):mix(mix(ufuk,orta,smoothstep(0.,.2,k)),ust,smoothstep(.15,.6,k));gl_FragColor=vec4(c,1.);}' }));
    kubbe.renderOrder = -10; kubbe.frustumCulled = false; this.kok.add(kubbe);
    const P = []; for (let i = 0; i < 700; i++) { const a = karma(i, 1, 1) * 6.283, h = karma(i, 2, 1) * 1.5 - .5, r = Math.sqrt(Math.max(0, 1 - Math.min(1, h * h))); P.push(Math.cos(a) * r * 450, h * 450, Math.sin(a) * r * 450); }
    const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    this.yildiz = new THREE.Points(yg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); this.yildiz.renderOrder = -9; this.kok.add(this.yildiz);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 40, 64, 64, 64);
    gr.addColorStop(0, 'rgba(120,170,255,.95)'); gr.addColorStop(.45, 'rgba(110,150,255,.35)'); gr.addColorStop(1, 'rgba(110,140,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const ht = new THREE.CanvasTexture(cv);
    this.gez = [true, false].map(r => { const g = new THREE.Group(), m = new THREE.Mesh(gezegenGeo(r), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true }));
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, transparent: true, fog: false, depthWrite: false })); h.scale.setScalar(44); h.renderOrder = -8; m.renderOrder = -7; g.add(h, m); this.kok.add(g); return g; });
    this.kusak = new THREE.Mesh(new THREE.TorusGeometry(330, .9, 4, 90), new THREE.MeshBasicMaterial({ color: 0xf3e8dc, fog: false })); this.kusak.rotation.set(1.25, .35, 0); this.kusak.position.y = 60; this.kok.add(this.kusak); // yeni evreni saran parça kuşağı
    this.bulut = new Bulut(this.kok, karma); this.a = new THREE.Color(); this.b = new THREE.Color(); this.kor = new THREE.Color(0xff5a2a);
  }
  guncelle(kam, ilerleme, t, k) { // ilerleme 0-1: maçın geçen kısmı, k 0-1: hangi evrendeyiz
    const uzay = saray ? 0 : Math.sin(k * Math.PI) ** .7, tehlike = Math.max(0, (ilerleme - .7) / .3) * .45;
    for (const n of ['ust', 'orta', 'ufuk']) this.u[n].value.copy(this.a.setHex(GOK[gokNo()][n])).lerp(this.b.setHex(GOK[1][n]), k).lerp(this.kor, (n === 'ust' ? tehlike * .3 : tehlike) + (this.kizil || 0) * .42).lerp(this.b.setHex(0x05030f), uzay * .93);
    this.sahne.fog.color.copy(this.u.ufuk.value).lerp(this.u.orta.value, .35);
    { const gc = k > .5 || (saray === 7 && (oz.gok === 1 || oz.gok === 5)), bos = saray === 7 && oz.gok === 5; this.bulut.guncelle(t, this.u.ufuk.value, this.u.orta.value, (1 - uzay) * (bos ? 0 : saray === 1 ? .5 : 1), saray === 1 || bos ? 0 : saray === 7 || !saray ? Math.max(0, 1 - k * 1.6) * (1 - tehlike) * (gc ? .55 : 1) : 1, gc); }
    this.yildiz.material.opacity = gunduz() ? k * .9 : .35 + Math.max(k * .6, uzay * .65); this.kok.position.copy(kam.position); this.kusak.visible = saray > 0 && saray < 6;
    const b = 1.1 + 6.2 * ilerleme ** 1.35, y = .27 + .13 * ilerleme;
    this.gez.forEach((g, i) => { const s = i ? -1 : 1; const gor = yumusak(i ? (k - .62) / .3 : (.38 - k) / .3 + .01); g.visible = gor > .01 && (!saray || saray === 6 || (saray === 7 && oz.taban === 'koy' && !gunduz())); for (const c of g.children) c.material.opacity = gor; g.position.set(Math.cos(y) * 300 * s, Math.sin(y) * 300, -70 * s * (1 - ilerleme * .8)); g.scale.setScalar(b * (1 + (i ? 1 - k : k) * .7)); g.rotation.y = Math.sin(t * .03) * .25 + (i ? .5 : -.5); });
  }
}
