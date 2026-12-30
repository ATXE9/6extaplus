// Kutulardan yapılmış özgün karakterler, silahlar ve bomba.
import * as THREE from '../lib/three.module.min.js';

const P_ = [.86, .8, 1.06, .6, .98, .74];
export function kutular(liste) { // [x,y,z, en,boy,derinlik, renk] -> tek geometri
  const P = [], N = [], C = [], X = []; let n = 0; const r = new THREE.Color();
  for (const [x, y, z, w, h, d, renk, don] of liste) {
    const g = new THREE.BoxGeometry(w, h, d); if (don) g.rotateZ(don); const p = g.attributes.position.array, m = g.attributes.normal.array; r.setHex(renk);
    for (let i = 0; i < 24; i++) { P.push(p[i * 3] + x, p[i * 3 + 1] + y, p[i * 3 + 2] + z); N.push(m[i * 3], m[i * 3 + 1], m[i * 3 + 2]); const q = P_[i >> 2]; C.push(Math.min(1, r.r * q), Math.min(1, r.g * q), Math.min(1, r.b * q)); }
    for (const i of g.index.array) X.push(i + n); n += 24; g.dispose();
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(X); return G;
}
const yuz = (ten, goz = 0x2a1c33) => [[0, .26, 0, .52, .52, .5, ten], [-.12, .28, .255, .08, .12, .02, goz], [.12, .28, .255, .08, .12, .02, goz], [0, .15, .255, .14, .04, .02, 0xb05a55]];
const GIYSI = {
  oyuncu: () => ({ ten: 0xf0bd94, kol: 0xf07f24, el: 0x3a3f66, bacak: 0x3a3f66, ayak: 0x5a3526,
    bas: [[0, .5, 0, .58, .16, .56, 0x23b8b4], [0, .64, -.01, .5, .16, .48, 0x23b8b4], [0, .44, 0, .6, .08, .58, 0xe9fbf8], [0, .77, 0, .17, .15, .17, 0xe9fbf8], [0, .32, -.26, .5, .24, .05, 0x6b3b22]],
    govde: [[0, .31, 0, .56, .62, .34, 0xf07f24], [0, .31, .175, .05, .58, .02, 0xb5540f], [0, .06, 0, .58, .1, .36, 0xb5540f], [0, .62, 0, .62, .17, .44, 0xffd23f], [.17, .4, .21, .15, .36, .06, 0xffd23f], [.17, .24, .215, .15, .06, .065, 0xe0a800]] }),
  lider: () => ({ ten: 0xf3cba8, kol: 0x1fb5ae, el: 0xf3cba8, bacak: 0xf4e8d2, ayak: 0x7a4a86,
    bas: [[0, .5, 0, .82, .07, .8, 0xf6ead0], [0, .62, 0, .52, .22, .5, 0xf6ead0], [0, .55, 0, .54, .07, .52, 0xc05a9a], [0, .28, -.25, .56, .46, .08, 0x4a2a1c], [-.3, .1, 0, .13, .5, .15, 0x5a3322], [.3, .1, 0, .13, .5, .15, 0x5a3322], [-.3, -.17, .02, .15, .07, .17, 0xff8fd0], [.3, -.17, .02, .15, .07, .17, 0xff8fd0], [-.3, -.27, .02, .11, .14, .12, 0x5a3322], [.3, -.27, .02, .11, .14, .12, 0x5a3322]],
    govde: [[0, .4, 0, .5, .46, .32, 0x1fb5ae], [0, .1, 0, .64, .2, .46, 0x1fb5ae], [0, -.07, 0, .74, .16, .56, 0x189a96], [0, -.16, 0, .76, .04, .58, 0xf6ead0], [0, .19, 0, .54, .07, .36, 0xf6ead0]] }),
  demirci: () => { const l = GIYSI.lider(); return { ...l, kol: 0xe9dcc4, bas: [[0, .5, 0, .56, .12, .54, 0x4a2a1c], ...l.bas.slice(3), [0, .44, .02, .58, .07, .54, 0xc0503c]], govde: [[0, .31, 0, .52, .62, .32, 0x1fb5ae], [0, .2, .18, .46, .72, .04, 0x7a4a2c], [0, .5, .2, .3, .1, .03, 0x5a3322], [0, .08, 0, .58, .08, .38, 0x5a3322]] }; },
  kral: () => { const k = GIYSI.oyuncu(), A = 0xffc24a; return { ...k, bas: [[0, .54, 0, .56, .1, .54, 0x6b3b22], [0, .3, -.26, .54, .4, .06, 0x6b3b22], [0, .13, .25, .4, .1, .05, 0x6b3b22], [0, .64, 0, .6, .12, .58, A], ...[-.24, 0, .24].flatMap(x => [[x, .77, .24, .1, .18, .08, A], [x, .77, -.24, .1, .18, .08, A]]), [0, .65, .3, .12, .1, .03, 0x23b8b4]], govde: [...k.govde, [0, .0, -.24, .72, 1.1, .07, 0xb3264c], [0, .55, -.2, .78, .16, .16, 0xf6ead0], [0, -.52, -.24, .74, .1, .08, 0xf6ead0]] }; },
  yagmaci: i => { const g = GIYSI.muhafiz(i), R = { 0x7d1c38: 0x1d5a4e, 0x57466e: 0x2f6a44, 0x4a3f8c: 0x1c4a6a, 0xd89a34: 0x5fe0a0, 0xf2ecff: 0xc8ff6a }, c = l => l.map(q => { const y = [...q]; y[6] = R[y[6]] ?? y[6]; return y; }); return { ...g, kol: R[g.kol] ?? g.kol, bacak: 0x18302c, bas: c(g.bas), govde: c(g.govde) }; },
  avci: () => { const S = 0x101c1c, Y = 0x1d5a4e, I = 0xc8ff6a, M = 0x5fe0a0; return { yuzsuz: true, ten: S, kol: Y, el: S, bacak: 0x18302c, ayak: S,
    bas: [[0, .26, 0, .52, .52, .5, S], [0, .3, .262, .36, .07, .02, I], [0, .5, -.05, .62, .2, .62, Y], [0, .3, -.28, .62, .6, .08, Y], [-.3, .3, -.03, .06, .5, .5, Y], [.3, .3, -.03, .06, .5, .5, Y], [-.26, .78, -.05, .08, .42, .08, M, .35], [.26, .78, -.05, .08, .42, .08, M, -.35]],
    govde: [[0, .31, 0, .58, .64, .36, Y], [0, .34, .19, .18, .18, .04, I, .785], [0, .04, 0, .64, .12, .42, M], [0, -.1, -.22, .74, 1.2, .07, 0x18302c], [-.4, .6, 0, .3, .18, .44, M, .25], [.4, .6, 0, .3, .18, .44, M, -.25]] }; },
  biz: i => { const m = [0x8a5a3c, 0x4f7a57, 0x5a6aa8, 0xa2474b, 0x7d5f9c][i % 5], s = [0x3a2a24, 0xc98a3a, 0x6b3b22, 0x2c2433, 0x8c4a2a][i % 5]; return { ten: [0xe8b48c, 0xc98f68, 0xf0c8a0][i % 3], kol: m, el: 0xe8b48c, bacak: 0x4a4258, ayak: 0x3a2a24,
    bas: [[0, .52, 0, .58, .13, .56, i % 2 ? 0xd9b45c : s], [0, .3, -.25, .54, .4, .06, s], ...(i % 2 ? [[0, .47, 0, .78, .05, .76, 0xd9b45c]] : [])], govde: [[0, .31, 0, .54, .62, .32, m], [0, .22, .17, .36, .42, .02, 0xe9dcc4], [0, .6, 0, .56, .08, .36, 0xf0a24a]] }; },
  imparator: () => { const B = 0x8c1c3a, A = 0xe0a13a, S = 0x1a1626, I = 0xffffff, omuz = s => [[s * .42, .56, 0, .4, .13, .48, A, s * -.12], [s * .4, .67, 0, .33, .12, .42, B, s * -.18], [s * .42, .77, 0, .22, .1, .34, A, s * -.42]]; return { yuzsuz: true, ten: S, kol: B, el: S, bacak: S, ayak: S,
    bas: [[0, .27, 0, .54, .54, .5, S], [0, -.04, .02, .4, .1, .36, 0x0d0a14], [0, .28, .262, .06, .36, .02, I], [-.15, .36, .262, .055, .18, .02, I, -.16], [.15, .36, .262, .055, .18, .02, I, .16], ...[-2, -1, 0, 1, 2].map(i => [i * .15, .66 - Math.abs(i) * .035, .06, .09, .26, .1, A, -i * .3])],
    govde: [[0, .3, 0, .64, .64, .38, B], [0, .32, .185, .2, .58, .03, S], [0, .42, .21, .17, .17, .03, I, .785], [0, -.04, 0, .7, .14, .46, A], [0, -.4, 0, .64, .62, .44, B], [0, -.38, .225, .22, .6, .02, A], ...[0, 1, 2].map(i => [0, -.36 - i * .12, .24, .06, .06, .02, I, .785]), [0, -.7, 0, .72, .07, .5, A], ...omuz(1), ...omuz(-1)] }; },
  muhafiz: i => { const z = [0x7d1c38, 0x57466e, 0x7d1c38, 0x4a3f8c][i], P = 0xd89a34, K = 0xf2ecff; return { yuzsuz: true, ten: 0x1a1626, kol: z, el: 0x1a1626, bacak: 0x2b2438, ayak: 0x1a1626, // imparatorun maiyeti: aynı siyah yüz, bordo ve altın
    bas: [[0, .26, 0, .52, .52, .5, 0x1a1626], [0, .27, .262, .06, .3, .02, K], [0, .5, -.02, .6, .16, .58, z], [0, .43, 0, .62, .05, .6, P], [0, .28, -.27, .58, .5, .06, z], ...(i === 1 ? [[0, .62, -.05, .42, .14, .42, z]] : i === 2 ? [[-.34, .62, 0, .1, .34, .1, P], [.34, .62, 0, .1, .34, .1, P]] : i === 3 ? [[0, .74, 0, .1, .36, .3, K]] : [[0, .66, 0, .1, .2, .5, K]])],
    govde: [[0, .31, 0, .56, .62, .34, z], [0, .34, .18, .15, .15, .04, K, .785], [0, .05, 0, .6, .12, .4, P], [-.36, .56, 0, .24, .16, .4, P], [.36, .56, 0, .24, .16, .4, P]] }; },
  rakip: i => { const m = [0x7a4fc0, 0xc25aa8, 0x3f4fae, 0x9a3f8c, 0x4c7fc4][i % 5]; return { ten: [0xf0c8a8, 0xb98260, 0xe0aa84][i % 3], kol: m, el: 0xf0c8a8, bacak: 0x26284f, ayak: 0x1b1a38,
    bas: [[0, .51, 0, .56, .12, .54, 0x2c2250], [0, .3, -.25, .56, .44, .07, 0x2c2250], [.2, .62, .12, .16, .1, .16, 0xff8fd0], [.2, .68, .12, .07, .06, .07, 0xffe26a], [-.12, .62, -.05, .13, .09, .13, 0xffe9f7]], govde: [[0, .31, 0, .54, .62, .32, m], [0, .12, 0, .6, .22, .38, m], [0, .24, 0, .57, .07, .36, 0xffb8f0]] }; },
};
const SG = {};
const silahGeo = k => SG[k] ??= kutular({
  kilic: [[0, 0, .05, .06, .06, .26, 0x6e452d], [0, 0, .2, .26, .07, .06, 0x8c5a35], [0, 0, .6, .09, .05, .78, 0xd3a063], [0, 0, 1.02, .05, .05, .1, 0xe6bd86]],
  pala: [[0, 0, .1, .07, .07, .4, 0x14101a], [0, .02, .62, .06, .16, .8, 0xb0a6b4], [0, 0, .2, .2, .1, .07, 0xd89a34]],
  balta: [[0, 0, .4, .07, .07, 1, 0x6e452d], [0, .16, .8, .08, .34, .26, 0x9a96b0], [0, .3, .8, .06, .08, .36, 0xd8d4ea]],
  arbalet: [[0, 0, .35, .1, .12, .8, 0x7a4a2c], [0, .04, .66, .78, .06, .08, 0xb07a4a], [-.36, .04, .56, .06, .05, .2, 0xb07a4a], [.36, .04, .56, .06, .05, .2, 0xb07a4a], [0, .09, .45, .03, .03, .7, 0xffe2a0]],
  kristal: [[0, 0, .3, .13, .16, .6, 0x4a4478], [0, .02, .7, .09, .09, .34, 0x7ff5ff], [0, .14, .32, .07, .1, .22, 0x7ff5ff], [0, -.14, .16, .09, .2, .1, 0x35305c]],
  parca: [[0, 0, .3, .28, .28, .28, 0xcdb8ff], [0, 0, .3, .2, .34, .2, 0x9b6fc0]],
  cekic: [[0, 0, .3, .07, .07, .7, 0x6e452d], [0, 0, .62, .2, .3, .2, 0x8b88a4]],
}[k]);
let KAG, BG; export const bombaGeo = () => { // videodaki gibi siyah küp, parlayan kareler
  if (BG) return BG; const l = [[0, 0, 0, .8, .8, .8, 0x1c1a22]], T = 0xffb08a, k = .19;
  for (const s of [-1, 1]) for (const [a, b] of [[-k, k], [k, -k]]) l.push([a, b, s * .4, .24, .24, .05, T], [s * .4, a, b, .05, .24, .24, T], [a, s * .4, b, .24, .05, .24, T]);
  return BG = kutular(l);
};
export const bombaMat = () => new THREE.MeshBasicMaterial({ vertexColors: true });

const KG = {};
const kanatGeo = (dost, s) => KG[dost + '' + s] ??= kutular([0, 1, 2, 3, 4, 5].flatMap(i => { // basamaklı ışık kanadı
  const x = s * (.16 + i * .27), b = [1.05, 1.25, 1.2, 1, .72, .4][i], R = dost ? [0xffe9a8, 0xffc24a, 0xff9a3c, 0xf0702c, 0xd8503c, 0xb83a5a] : [0xffe0f6, 0xff9ede, 0xf06fd0, 0xb85ae0, 0x7a5af0, 0x4a6af0];
  return [[x, -b / 2 + .12 + i * .045, 0, .26, b, .06, R[i]], [x, .16 + i * .045, .01, .27, .1, .1, dost ? 0x7a3a22 : 0x35205f]]; }));

export class Model {
  constructor(tur, i = 0) {
    const g = GIYSI[tur](i); this.kok = new THREE.Group(); this.ic = new THREE.Group(); this.ic.rotation.order = 'YXZ'; this.kok.add(this.ic); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const p = (l, x, y, z) => { const m = new THREE.Mesh(kutular(l), this.mat); m.position.set(x, y, z); this.ic.add(m); return m; };
    this.govde = p(g.govde, 0, .7, 0); this.bas = p([...(g.yuzsuz ? [] : yuz(g.ten, g.goz)), ...g.bas], 0, 1.34, 0);
    const kol = [[0, -.2, 0, .19, .44, .22, g.kol], [0, -.5, 0, .17, .16, .19, g.el]], ba = [[0, -.27, 0, .23, .5, .25, g.bacak], [0, -.6, .03, .25, .2, .31, g.ayak]];
    this.kolL = p(kol, .38, 1.28, 0); this.kolR = p(kol, -.38, 1.28, 0); this.bacL = p(ba, .14, .7, 0); this.bacR = p(ba, -.14, .7, 0);
    this.el = new THREE.Mesh(silahGeo('kilic'), this.mat); this.el.position.set(0, -.52, .08); this.kolR.add(this.el);
    const dost = tur === 'oyuncu' || tur === 'biz' || tur === 'kral'; this.kanat = [1, -1].map(s => { const m = new THREE.Mesh(kanatGeo(dost, s), Model.kMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .92 })); m.position.set(s * .1, 1.22, -.24); m.visible = false; this.ic.add(m); return m; }); this.ac = 0; this.yat = 0;
    this.golge = new THREE.Mesh(Model.gGeo ??= new THREE.CircleGeometry(.42, 10).rotateX(-Math.PI / 2), Model.gMat ??= new THREE.MeshBasicMaterial({ color: 0x0a0618, transparent: true, opacity: .38, depthWrite: false })); this.kok.add(this.golge);
    this.can = new THREE.Group(); const sp = (c, s) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, fog: false, depthTest: true })); q.scale.set(s, .1, 1); return q; };
    this.canA = sp(0x1a1230, .96); this.canB = sp(0xff6f91, .9); this.canB.renderOrder = 2; this.canA.renderOrder = 1; this.can.add(this.canA, this.canB); this.can.position.y = 2.35; this.kok.add(this.can); this.can.visible = false;
    this.faz = Math.random() * 6;
    if (tur === 'imparator') { // topladığı parçalardan dönen halka
      this.kok.scale.setScalar(1.75); this.bacL.visible = this.bacR.visible = this.el.visible = false; this.patron = true; const R = [0x9b6fc0, 0xb9b2d0, 0xc98fd0, 0x5f74d0, 0x7f8f9c, 0xd9b4c8]; const l = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, b = .13 + (i * 7 % 5) * .025; l.push([Math.cos(a) * .92, Math.sin(a) * .92, (i % 3 - 1) * .06, b, b, b, R[i % 6], a * 2.3]); }
      this.halka = new THREE.Mesh(kutular(l), this.mat); this.halka.position.set(0, 1.45, -.36); this.ic.add(this.halka); for (const s of [this.kolL, this.kolR]) { const m = new THREE.Mesh(kutular([[0, -.38, 0, .3, .16, .32, 0xe0a13a], [0, -.58, .09, .1, .1, .04, 0xffffff]]), this.mat); s.add(m); } }
  }
  kalkan(a) { if (a && !this.ka) { this.ka = new THREE.Mesh(KAG ??= kutular([[0, 0, 0, .95, 1.25, .1, 0xd89a34], [0, 0, .06, .8, 1.1, .05, 0x7d1c38], [0, 0, .1, .26, .26, .05, 0xf2ecff, .785]]), this.mat); this.ka.position.set(.2, .95, .5); this.ic.add(this.ka); } if (this.ka) this.ka.visible = a; }
  silah(k) { if (this.sk !== k) { this.sk = k; this.el.geometry = silahGeo(k); } }
  guncelle(v, dt, zemin) {
    const hiz = Math.hypot(v.vx, v.vz); this.faz += dt * hiz * 2.3; const s = Math.sin(this.faz) * Math.min(1, hiz / 3) * .85;
    this.ic.rotation.y = v.yon;
    const uc = v.ucus || v.inis, ya = 1 - Math.exp(-dt * 9), hx = Math.hypot(v.vx, v.vz), egim = v.ucus ? 1.35 - Math.atan2(v.vy, Math.max(4, hx)) * .8 : 0; this.yat += (egim - this.yat) * ya; this.ac += ((uc ? 1 : 0) - this.ac) * ya;
    this.ic.rotation.x = this.yat; this.ic.rotation.z = (v.yatis || 0) + (v.takla > 0 ? v.takla / .6 * 6.283 * (v.taklaYon || 1) : 0); this.ic.position.y = Math.sin(Math.min(1.57, this.yat)) * .7;
    this.kanat.forEach((k, i) => { const s = i ? -1 : 1; k.visible = !this.patron && (!!v.kanatli || this.ac > .05); k.rotation.set(.12, s * (1.25 - this.ac * 1.15), s * (-.5 + this.ac * .55) + s * this.ac * Math.sin(performance.now() * .006 + this.faz) * .07); k.scale.setScalar(.55 + this.ac * .5); }); this.bacL.rotation.x = v.yerde ? s : .5; this.bacR.rotation.x = v.yerde ? -s : -.4; if (v.ucus) { this.bacL.rotation.x = .12; this.bacR.rotation.x = -.05; }
    const n = Math.sin(performance.now() * .002 + this.faz) * .04; this.bas.rotation.x = n; this.govde.scale.y = 1 + n * .3;
    if (v.tasiyor) { this.kolL.rotation.x = this.kolR.rotation.x = -2.9; this.el.visible = false; }
    else {
      this.el.visible = true; this.kolL.rotation.x = -s * .8; const uz = this.sk === 'arbalet' || this.sk === 'kristal', k = Math.max(0, v.salla) / .28;
      this.kolR.rotation.x = uz ? -1.45 - k * .35 : k > 0 ? -2.5 + Math.cos(k * Math.PI) * -1.3 + .3 : s * .8 - .25; this.el.rotation.x = uz ? 1.5 : .35;
    }
    if (v.ucus && !v.tasiyor && v.salla < 0) { this.kolL.rotation.x = .5; this.kolR.rotation.x = .5; this.el.rotation.x = 2.6; this.bas.rotation.x = -.8; }
    if (this.patron) { const h = v.hal, k = 1 - Math.exp(-dt * 7), yuk = h === 'cek' || h === 'yagmur' || h === 'darbeHazir' || h === 'fuze', at = h === 'firlat' || h === 'halka'; this.pz = (this.pz ?? .3) + ((yuk ? 2.55 : at ? 1.45 : h === 'yorgun' ? .08 : .42) - (this.pz ?? .3)) * k; const x = at ? -.5 - Math.abs(Math.sin(performance.now() * .008)) * .7 : 0;
      this.kolL.rotation.set(x, 0, this.pz); this.kolR.rotation.set(x, 0, -this.pz); this.bas.rotation.x = h === 'yorgun' ? .45 : n; this.ic.rotation.x = h === 'yorgun' ? .22 : 0; this.halka.rotation.z += dt * (h === 'yorgun' ? .2 : yuk ? 4 : 1); this.halka.scale.setScalar(yuk ? 1.25 : 1); this.el.visible = false; }
    this.golge.position.y = Math.max(-6, (zemin < 0 ? -99 : zemin) - v.y) + .03; this.golge.visible = zemin >= 0;
    this.mat.emissive.setHex(v.isabet > 0 ? 0x9a1f2c : v.koruma > 0 && (v.koruma * 8 | 0) % 2 ? 0x444466 : 0);
    if (this.takim !== v.takim) { this.takim = v.takim; this.canB.material.color.setHex(v.takim ? 0xff6f91 : 0x7fe08a); } const o = v.can / v.canMax; this.can.visible = !v.oyuncu && !v.patron && o < .999 && v.can > 0; this.canB.scale.x = .9 * Math.max(.01, o);
  }
  sil() { this.kok.traverse(o => { if (o.geometry && o !== this.golge && o !== this.el && o !== this.ka && !this.kanat.includes(o) && o.isMesh) o.geometry.dispose(); }); this.mat.dispose(); this.canA.material.dispose(); this.canB.material.dispose(); this.kok.removeFromParent(); }
}
export { silahGeo };
