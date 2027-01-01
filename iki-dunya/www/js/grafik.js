// Görüntü kalitesi: güneş yönü ve pişmiş gölge, bulutlar, güneş, fener parıltısı, parlama süzgeci.
import * as THREE from '../lib/three.module.min.js';

export const GRAFIK = ['Düşük', 'Orta', 'Yüksek'];
export const gr = { d: 1 }; // 0 düşük, 1 orta, 2 yüksek
export const GUN = [.6, .66, .45]; // güneşe doğru

// Noktadan güneşe ışın: önünde blok varsa gölge. ust: haritadaki en yüksek blok
export function gunesli(blok, x, y, z, ust) {
  const k = .8, a = GUN[0] * k, b = GUN[1] * k, c = GUN[2] * k; x += a * .5; y += b * .5; z += c * .5;
  for (let i = 0; i < 46 && y <= ust + 1; i++) { if (blok(Math.floor(x), Math.floor(y), Math.floor(z))) return false; x += a; y += b; z += c; }
  return true;
}

// Dünyanın malzemesi: çimler rüzgârda sallanır
export function ruzgar(mat) {
  const u = { zaman: { value: 0 } };
  mat.onBeforeCompile = s => { s.uniforms.zaman = u.zaman; s.vertexShader = 'attribute float sal;uniform float zaman;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x+=sal*(sin(zaman*1.7+position.x*.6+position.z*.4)*.13+.04);transformed.z+=sal*sin(zaman*1.3+position.z*.7)*.07;'); };
  return u;
}

// Bir tutam çim: üç üçgen yaprak, iki yüzü de görünür. Bazen ucunda çiçek olur.
export function cimEkle(D, x, y, z, rs, taraf, karma, isik) {
  const n = 3 + (rs * 97 % 1 > .6), ci = karma(x, z, 41) < .09, R = taraf ? [[.42, .3, .55], [.72, .45, .8]] : [[.24, .42, .16], [.55, .74, .3]];
  for (let i = 0; i < n; i++) {
    const a = karma(x * 3 + i, z, 42) * 6.283, ox = x + .2 + karma(x, z * 3 + i, 43) * .6, oz = z + .2 + karma(z, x * 3 + i, 44) * .6, h = .22 + karma(x + i, z + i, 45) * .34, g = .07, cx = Math.cos(a) * g, cz = Math.sin(a) * g, e = D.P.length / 3, ton = D.ton;
    D.P.push(ox - cx, y, oz - cz, ox + cx, y, oz + cz, ox + cz * 1.4, y + h, oz - cx * 1.4); D.U.push(.05, .05, .06, .05, .055, .06); D.S.push(0, 0, 255);
    for (const k of [0, 0, 1]) for (let c = 0; c < 3; c++) D.C.push(Math.min(1, R[k][c] * isik[c] * ton[c])); D.X.push(e, e + 1, e + 2, e, e + 2, e + 1);
  }
  if (ci) { const e = D.P.length / 3, ox = x + .5, oz = z + .5, b = .1, yy = y + .34, r = [[1, .82, .25], [1, .5, .62], [.95, .95, 1], [.62, .55, 1]][karma(x, z, 46) * 4 | 0];
    for (const [p, q] of [[1, 0], [0, 1]]) { const f = D.P.length / 3; D.P.push(ox - b * p, yy, oz - b * q, ox + b * p, yy, oz + b * q, ox + b * p, yy + b * 2, oz + b * q, ox - b * p, yy + b * 2, oz - b * q); D.U.push(.05, .05, .06, .05, .06, .06, .05, .06); for (let i = 0; i < 4; i++) { D.S.push(200); D.C.push(...r); } D.X.push(f, f + 1, f + 2, f, f + 2, f + 3, f, f + 2, f + 1, f, f + 3, f + 2); } void e; }
}

// Fenerlerin çevresindeki yumuşak ışık halesi
export class Hale {
  constructor() {
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { zaman: { value: 0 }, yuk: { value: 400 } },
      vertexShader: 'attribute vec3 renk;uniform float zaman,yuk;varying vec3 r;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float u=length(p.xyz);p.xyz-=normalize(p.xyz)*min(1.1,u*.5);gl_Position=projectionMatrix*p;gl_PointSize=min(260.,yuk*3.1/max(1.,-p.z));float s=.9+.1*sin(zaman*7.+position.x*3.+position.z*5.);r=renk*s*.42*smoothstep(75.,30.,u)*smoothstep(1.,4.,u);}',
      fragmentShader: 'varying vec3 r;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(r*a*a,1.);}' });
  }
  kur(kok, l) { // l: [x,y,z,[r,g,b]]
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(i => i.slice(0, 3)), 3)); g.setAttribute('renk', new THREE.Float32BufferAttribute(l.flatMap(i => i[3]), 3));
    const p = new THREE.Points(g, this.m); p.frustumCulled = false; p.renderOrder = 5; kok.add(p); return p;
  }
}

// Bloklu bulutlar ve güneş; gökyüzü grubuna takılır, hep oyuncunun çevresindedir
export class Bulut {
  constructor(kok, karma) {
    const g = new THREE.BoxGeometry(1, 1, 1), c = []; for (const q of [.86, .8, 1.06, .68, .9, .78]) for (let i = 0; i < 4; i++) c.push(q, q, q); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, fog: false, depthWrite: false }); this.k = []; const K = 17;
    for (let i = 0; i < K; i++) { const a = i / K * 6.283 + karma(i, 1, 90) * .3, r = 190 + karma(i, 2, 90) * 130, y = 58 + karma(i, 3, 90) * 80, n = 3 + (karma(i, 4, 90) * 3 | 0); for (let j = 0; j < n; j++) this.k.push({ a, r, y: y + (j % 2) * 5, dx: (j - n / 2) * 13, dz: (karma(i, j, 91) - .5) * 16, w: 16 + karma(i, j, 92) * 20, h: 5 + karma(i, j, 93) * 6, d: 12 + karma(i, j, 94) * 14 }); }
    this.k.sort((a, b) => b.r - a.r); this.m = new THREE.InstancedMesh(g, this.mat, this.k.length); this.m.frustumCulled = false; this.m.renderOrder = -5; kok.add(this.m); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.Y = new THREE.Vector3(0, 1, 0); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(); this.son = -9;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), h = x.createRadialGradient(64, 64, 12, 64, 64, 64); h.addColorStop(0, 'rgba(255,255,255,.75)'); h.addColorStop(.3, 'rgba(255,255,255,.28)'); h.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = h; x.fillRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.fillRect(48, 48, 32, 32);
    this.gunes = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); this.gunes.renderOrder = -6; this.gunes.scale.setScalar(190); const L = Math.hypot(GUN[0], GUN[2]); this.gunes.position.set(GUN[0] / L * 380, 150, GUN[2] / L * 380); kok.add(this.gunes);
  }
  guncelle(t, ufuk, orta, gor, gunesGor, gece) { // gor: bulut saydamlığı, gunesGor: güneşinki
    this.m.visible = gr.d > 0 && gor > .02; this.gunes.visible = gunesGor > .02; this.gunes.material.opacity = gunesGor; this.gunes.material.color.setHex(gece ? 0xaebcff : 0xffdca0); if (!this.m.visible) return;
    this.mat.opacity = .78 * gor; this.mat.color.copy(ufuk).lerp(orta, .25); const c = this.mat.color, a = gece ? .12 : .45; c.r += (1 - c.r) * a; c.g += (1 - c.g) * a; c.b += (1 - c.b) * a;
    if (t - this.son < .2 && t >= this.son) return; this.son = t; this.k.forEach((b, i) => { const q = b.a + t * .0022, s = Math.sin(q), k = Math.cos(q); this.Q.setFromAxisAngle(this.Y, -q); this.m.setMatrixAt(i, this.M.compose(this.p.set(k * (b.r + b.dz) - s * b.dx, b.y, s * (b.r + b.dz) + k * b.dx), this.Q, this.s.set(b.d, b.h, b.w))); }); this.m.instanceMatrix.needsUpdate = true;
  }
}

// Yüksek ayarda: parlak yerler hafifçe taşar, kenarlar koyulaşır, renkler canlanır
export class Parlama {
  constructor(c) {
    this.c = c; const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', S = (f, un) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: 'varying vec2 u;' + f, uniforms: un, depthTest: false, depthWrite: false });
    const o = { type: THREE.UnsignedByteType, depthBuffer: false }; this.a = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }); this.b = new THREE.WebGLRenderTarget(4, 4, o); this.d = new THREE.WebGLRenderTarget(4, 4, o);
    this.sec = S('uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;float m=max(c.r,max(c.g,c.b)),n=min(c.r,min(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.,m)*(.35+.65*(m-n)/max(m,.01)),1.);}', { t: { value: this.a.texture } });
    this.bul = S('uniform sampler2D t;uniform vec2 y;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+y*1.38).rgb+texture2D(t,u-y*1.38).rgb)*.316;c+=(texture2D(t,u+y*3.23).rgb+texture2D(t,u-y*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}', { t: { value: null }, y: { value: new THREE.Vector2() } });
    this.son = S('uniform sampler2D t,p;void main(){vec3 c=texture2D(t,u).rgb+texture2D(p,u).rgb*.75;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);vec2 q=u-.5;c*=1.-dot(q,q)*.42;gl_FragColor=vec4(c,1.);}', { t: { value: this.a.texture }, p: { value: this.b.texture } });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.sec); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.k = new THREE.Camera(); this.v = new THREE.Vector2();
  }
  gec(m, h) { this.q.material = m; this.c.setRenderTarget(h); this.c.render(this.s, this.k); }
  ciz(sahne, kam) {
    const v = this.c.getDrawingBufferSize(this.v); if (this.a.width !== v.x || this.a.height !== v.y) { this.a.setSize(v.x, v.y); const w = Math.max(2, v.x >> 2), h = Math.max(2, v.y >> 2); this.b.setSize(w, h); this.d.setSize(w, h); }
    this.c.setRenderTarget(this.a); this.c.render(sahne, kam); this.gec(this.sec, this.b); const B = this.bul.uniforms; for (const k of [1, 2]) { B.t.value = this.b.texture; B.y.value.set(k / this.b.width, 0); this.gec(this.bul, this.d); B.t.value = this.d.texture; B.y.value.set(0, k / this.b.height); this.gec(this.bul, this.b); } this.gec(this.son, null);
  }
}
