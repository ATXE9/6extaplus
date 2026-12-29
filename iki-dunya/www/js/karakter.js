// Kutulardan yapılmış özgün karakterler, silahlar ve bomba.
import * as THREE from '../lib/three.module.min.js';

const P_ = [.86, .8, 1.06, .6, .98, .74];
export function kutular(liste) { // [x,y,z, en,boy,derinlik, renk] -> tek geometri
  const P = [], N = [], C = [], X = []; let n = 0; const r = new THREE.Color();
  for (const [x, y, z, w, h, d, renk] of liste) {
    const g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position.array, m = g.attributes.normal.array; r.setHex(renk);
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
  biz: i => { const m = [0x8a5a3c, 0x4f7a57, 0x5a6aa8, 0xa2474b, 0x7d5f9c][i % 5], s = [0x3a2a24, 0xc98a3a, 0x6b3b22, 0x2c2433, 0x8c4a2a][i % 5]; return { ten: [0xe8b48c, 0xc98f68, 0xf0c8a0][i % 3], kol: m, el: 0xe8b48c, bacak: 0x4a4258, ayak: 0x3a2a24,
    bas: [[0, .52, 0, .58, .13, .56, i % 2 ? 0xd9b45c : s], [0, .3, -.25, .54, .4, .06, s], ...(i % 2 ? [[0, .47, 0, .78, .05, .76, 0xd9b45c]] : [])], govde: [[0, .31, 0, .54, .62, .32, m], [0, .22, .17, .36, .42, .02, 0xe9dcc4], [0, .6, 0, .56, .08, .36, 0xf0a24a]] }; },
  muhafiz: i => { const z = [0x2b2433, 0x3a2433, 0x241f2e, 0x3d1a2c][i], P = 0xe2d6c4, K = 0xff3b4e; return { ten: 0xe2d6c4, goz: K, kol: z, el: 0x1a1520, bacak: 0x1f1a28, ayak: 0x14101a, // geçici görünüş: animasyondaki muhafızlara göre değişecek
    bas: [[0, .5, -.02, .6, .16, .58, z], [0, .28, -.27, .58, .5, .06, z], [0, .06, .24, .3, .1, .06, 0x1a1520], ...(i === 1 ? [[0, .62, -.05, .42, .14, .42, z]] : i === 2 ? [[-.34, .62, 0, .1, .34, .1, P], [.34, .62, 0, .1, .34, .1, P]] : i === 3 ? [[0, .74, 0, .1, .36, .3, K]] : [[0, .66, 0, .1, .2, .5, K]])],
    govde: [[0, .31, 0, .56, .62, .34, z], [0, .34, .18, .18, .18, .04, K], [0, .05, 0, .6, .12, .4, 0x14101a], [-.36, .56, 0, .24, .16, .4, P], [.36, .56, 0, .24, .16, .4, P]] }; },
  rakip: i => { const m = [0x7a4fc0, 0xc25aa8, 0x3f4fae, 0x9a3f8c, 0x4c7fc4][i % 5]; return { ten: [0xf0c8a8, 0xb98260, 0xe0aa84][i % 3], kol: m, el: 0xf0c8a8, bacak: 0x26284f, ayak: 0x1b1a38,
    bas: [[0, .51, 0, .56, .12, .54, 0x2c2250], [0, .3, -.25, .56, .44, .07, 0x2c2250], [.2, .62, .12, .16, .1, .16, 0xff8fd0], [.2, .68, .12, .07, .06, .07, 0xffe26a], [-.12, .62, -.05, .13, .09, .13, 0xffe9f7]], govde: [[0, .31, 0, .54, .62, .32, m], [0, .12, 0, .6, .22, .38, m], [0, .24, 0, .57, .07, .36, 0xffb8f0]] }; },
};
const SG = {};
const silahGeo = k => SG[k] ??= kutular({
  kilic: [[0, 0, .05, .06, .06, .26, 0x6e452d], [0, 0, .2, .26, .07, .06, 0x8c5a35], [0, 0, .6, .09, .05, .78, 0xd3a063], [0, 0, 1.02, .05, .05, .1, 0xe6bd86]],
  pala: [[0, 0, .1, .07, .07, .4, 0x14101a], [0, .02, .62, .06, .16, .8, 0x6b5a78], [0, .1, .96, .06, .14, .22, 0xff3b4e]],
  balta: [[0, 0, .4, .07, .07, 1, 0x6e452d], [0, .16, .8, .08, .34, .26, 0x9a96b0], [0, .3, .8, .06, .08, .36, 0xd8d4ea]],
  arbalet: [[0, 0, .35, .1, .12, .8, 0x7a4a2c], [0, .04, .66, .78, .06, .08, 0xb07a4a], [-.36, .04, .56, .06, .05, .2, 0xb07a4a], [.36, .04, .56, .06, .05, .2, 0xb07a4a], [0, .09, .45, .03, .03, .7, 0xffe2a0]],
  kristal: [[0, 0, .3, .13, .16, .6, 0x4a4478], [0, .02, .7, .09, .09, .34, 0x7ff5ff], [0, .14, .32, .07, .1, .22, 0x7ff5ff], [0, -.14, .16, .09, .2, .1, 0x35305c]],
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
    this.govde = p(g.govde, 0, .7, 0); this.bas = p([...yuz(g.ten, g.goz), ...g.bas], 0, 1.34, 0);
    const kol = [[0, -.2, 0, .19, .44, .22, g.kol], [0, -.5, 0, .17, .16, .19, g.el]], ba = [[0, -.27, 0, .23, .5, .25, g.bacak], [0, -.6, .03, .25, .2, .31, g.ayak]];
    this.kolL = p(kol, .38, 1.28, 0); this.kolR = p(kol, -.38, 1.28, 0); this.bacL = p(ba, .14, .7, 0); this.bacR = p(ba, -.14, .7, 0);
    this.el = new THREE.Mesh(silahGeo('kilic'), this.mat); this.el.position.set(0, -.52, .08); this.kolR.add(this.el);
    const dost = tur === 'oyuncu' || tur === 'biz'; this.kanat = [1, -1].map(s => { const m = new THREE.Mesh(kanatGeo(dost, s), Model.kMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .92 })); m.position.set(s * .1, 1.22, -.24); m.visible = false; this.ic.add(m); return m; }); this.ac = 0; this.yat = 0;
    this.golge = new THREE.Mesh(Model.gGeo ??= new THREE.CircleGeometry(.42, 10).rotateX(-Math.PI / 2), Model.gMat ??= new THREE.MeshBasicMaterial({ color: 0x0a0618, transparent: true, opacity: .38, depthWrite: false })); this.kok.add(this.golge);
    this.can = new THREE.Group(); const sp = (c, s) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ color: c, fog: false, depthTest: true })); q.scale.set(s, .1, 1); return q; };
    this.canA = sp(0x1a1230, .96); this.canB = sp(tur === 'lider' || tur === 'rakip' || tur === 'muhafiz' ? 0xff6f91 : 0x7fe08a, .9); this.canB.renderOrder = 2; this.canA.renderOrder = 1; this.can.add(this.canA, this.canB); this.can.position.y = 2.35; this.kok.add(this.can); this.can.visible = false;
    this.faz = Math.random() * 6;
  }
  kalkan(a) { if (a && !this.ka) { this.ka = new THREE.Mesh(KAG ??= kutular([[0, 0, 0, .95, 1.25, .1, 0x3a2f48], [0, 0, .06, .7, 1, .05, 0xe2d6c4], [0, 0, .1, .24, .34, .05, 0xff3b4e]]), this.mat); this.ka.position.set(.2, .95, .5); this.ic.add(this.ka); } if (this.ka) this.ka.visible = a; }
  silah(k) { if (this.sk !== k) { this.sk = k; this.el.geometry = silahGeo(k); } }
  guncelle(v, dt, zemin) {
    const hiz = Math.hypot(v.vx, v.vz); this.faz += dt * hiz * 2.3; const s = Math.sin(this.faz) * Math.min(1, hiz / 3) * .85;
    this.ic.rotation.y = v.yon;
    const uc = v.ucus || v.inis, ya = 1 - Math.exp(-dt * 9), hx = Math.hypot(v.vx, v.vz), egim = v.ucus ? 1.35 - Math.atan2(v.vy, Math.max(4, hx)) * .8 : 0; this.yat += (egim - this.yat) * ya; this.ac += ((uc ? 1 : 0) - this.ac) * ya;
    this.ic.rotation.x = this.yat; this.ic.rotation.z = (v.yatis || 0) + (v.takla > 0 ? v.takla / .6 * 6.283 * (v.taklaYon || 1) : 0); this.ic.position.y = Math.sin(Math.min(1.57, this.yat)) * .7;
    this.kanat.forEach((k, i) => { const s = i ? -1 : 1; k.visible = !!v.kanatli || this.ac > .05; k.rotation.set(.12, s * (1.25 - this.ac * 1.15), s * (-.5 + this.ac * .55) + s * this.ac * Math.sin(performance.now() * .006 + this.faz) * .07); k.scale.setScalar(.55 + this.ac * .5); }); this.bacL.rotation.x = v.yerde ? s : .5; this.bacR.rotation.x = v.yerde ? -s : -.4; if (v.ucus) { this.bacL.rotation.x = .12; this.bacR.rotation.x = -.05; }
    const n = Math.sin(performance.now() * .002 + this.faz) * .04; this.bas.rotation.x = n; this.govde.scale.y = 1 + n * .3;
    if (v.tasiyor) { this.kolL.rotation.x = this.kolR.rotation.x = -2.9; this.el.visible = false; }
    else {
      this.el.visible = true; this.kolL.rotation.x = -s * .8; const uz = this.sk === 'arbalet' || this.sk === 'kristal', k = Math.max(0, v.salla) / .28;
      this.kolR.rotation.x = uz ? -1.45 - k * .35 : k > 0 ? -2.5 + Math.cos(k * Math.PI) * -1.3 + .3 : s * .8 - .25; this.el.rotation.x = uz ? 1.5 : .35;
    }
    if (v.ucus && !v.tasiyor && v.salla < 0) { this.kolL.rotation.x = .5; this.kolR.rotation.x = .5; this.el.rotation.x = 2.6; this.bas.rotation.x = -.8; }
    this.golge.position.y = Math.max(-6, (zemin < 0 ? -99 : zemin) - v.y) + .03; this.golge.visible = zemin >= 0;
    this.mat.emissive.setHex(v.isabet > 0 ? 0x9a1f2c : v.koruma > 0 && (v.koruma * 8 | 0) % 2 ? 0x444466 : 0);
    const o = v.can / v.canMax; this.can.visible = !v.oyuncu && o < .999 && v.can > 0; this.canB.scale.x = .9 * Math.max(.01, o);
  }
  sil() { this.kok.traverse(o => { if (o.geometry && o !== this.golge && o !== this.el && o !== this.ka && !this.kanat.includes(o) && o.isMesh) o.geometry.dispose(); }); this.mat.dispose(); this.canA.material.dispose(); this.canB.material.dispose(); this.kok.removeFromParent(); }
}
export { silahGeo };
