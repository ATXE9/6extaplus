// Çizim stili: guaj boya gölgeleme + titreyen mürekkep kontur + hafif yamuk şekiller
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

export const R = {
  murekkep:'#241a35', kagit:'#f7ead0', mercan:'#e8604c', hardal:'#f2b544', nane:'#8fd0b5',
  petrol:'#2f6f78', erik:'#5b3f78', pembe:'#f2a7a0', kiremit:'#c8674a', gece:'#33285a',
  ahsap:'#b9774a', koyuahsap:'#8a5238', gri:'#8d86a3', koyu:'#443659', mavi:'#5b9fd0', yesil:'#5f9e62',
};

export const ortak = { uT:{value:0}, uBoil:{value:0} };
const GURULTU = `
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export function malzemeler({gunes=[.5,.8,.6], golge='#3b2a63', golgeGuc=.55, sis='#4a3a78', sisBas=26, sisSon=70, isiklar=[]}={}) {
  const L = [0,1].map(i => isiklar[i] || {p:[0,-99,0], c:'#000000', r:1});
  const u = {
    uT:ortak.uT, uBoil:ortak.uBoil, uGunes:{value:new THREE.Vector3(...gunes).normalize()},
    uGolge:{value:new THREE.Color(golge)}, uGuc:{value:golgeGuc}, uSis:{value:new THREE.Color(sis)}, uSisA:{value:new THREE.Vector2(sisBas,sisSon)},
    uLP:{value:L.map(l=>new THREE.Vector4(...l.p,l.r))}, uLC:{value:L.map(l=>new THREE.Color(l.c))},
  };
  const boya = (tint) => new THREE.ShaderMaterial({
    uniforms:{...u, uTint:{value:new THREE.Color(tint||'#ffffff')}, uParla:{value:0}},
    vertexShader:`attribute vec3 color;attribute float aE;varying vec3 vC,vN,vW,vP;varying float vE;
    void main(){vC=color;vE=aE;vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;uniform vec3 uGunes,uGolge,uSis,uTint,uLC[2];uniform vec4 uLP[2];uniform vec2 uSisA;uniform float uGuc,uParla;
    varying vec3 vC,vN,vW,vP;varying float vE;${GURULTU}
    void main(){vec3 n=normalize(vN);vec3 b=vC*uTint;
      float leke=ns(vP*2.6),firca=ns(vP*vec3(3.,19.,5.)+leke*2.);
      float l=dot(n,uGunes)*.5+.5+(leke-.5)*.22+(firca-.5)*.12;
      float a=smoothstep(.44,.49,l),yy=smoothstep(.84,.88,l);
      b*=.93+firca*.13;b=mix(b,b*vec3(1.05,.97,1.06),leke);
      vec3 s=mix(b*uGolge*1.5,b,1.-uGuc);
      float tara=smoothstep(.52,.72,sin((vW.x-vW.y*1.1+vW.z)*13.+leke*3.)*.5+.5)*(1.-a);
      vec3 c=mix(s,b,a);c=mix(c,c*.8,tara*.5);c=mix(c,min(b*1.12+.05,1.),yy*.7);
      for(int i=0;i<2;i++){vec3 d=uLP[i].xyz-vW;float m=length(d);float k=max(dot(n,d/m),0.)*.75+.25;
        k*=1.-smoothstep(0.,uLP[i].w,m+(leke-.5)*1.4);k=smoothstep(.1,.16,k)*.45+smoothstep(.36,.42,k)*.45;c+=b*uLC[i]*k;}
      c=mix(c,vC*uTint*(.96+firca*.1),vE);c+=uParla;
      float f=smoothstep(uSisA.x,uSisA.y,length(vW.xz));c=mix(c,uSis,f*.85);
      gl_FragColor=vec4(min(c,1.),1.);}`
  });
  const kontur = new THREE.ShaderMaterial({ side:THREE.BackSide,
    uniforms:{...u,uK:{value:new THREE.Color(R.murekkep)},uKal:{value:.0042}},
    vertexShader:`attribute vec3 aS;uniform float uBoil,uKal;varying vec3 vW;
    void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 c=projectionMatrix*viewMatrix*w;
      vec3 q=floor(position*7.)+uBoil*3.7;float r=fract(sin(dot(q,vec3(12.98,78.23,37.7)))*4375.5);
      vec3 n=mat3(viewMatrix)*(mat3(modelMatrix)*aS);float L=length(aS);
      if(L>.01){vec2 d=normalize(n.xy+1e-5)*min(1.,length(n.xy)*2.);float k=uKal*(.55+r*.9);
        c.xy+=d*k*min(c.w,34.)*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*1.6;}
      gl_Position=c;}`,
    fragmentShader:`precision highp float;uniform vec3 uK,uSis;uniform vec2 uSisA;varying vec3 vW;
    void main(){gl_FragColor=vec4(mix(uK,uSis,smoothstep(uSisA.x,uSisA.y,length(vW.xz))*.85),1.);}`
  });
  return { boya, ana:boya(), kontur };
}

const _m=new THREE.Matrix4(), _n=new THREE.Matrix3(), _v=new THREE.Vector3(), _q=new THREE.Quaternion(), _e=new THREE.Euler();
const has=(a,b,c,s)=>{const t=Math.sin(a*127.1+b*311.7+c*74.7+s*19.3)*43758.5453;return t-Math.floor(t)-.5;};

// Çok sayıda parçayı tek geometride toplar: telefonda az çizim çağrısı
export class Kit {
  constructor(j=.05){this.p=[];this.n=[];this.s=[];this.c=[];this.e=[];this.i=[];this.j=j;}
  ekle(g,renk,o={}){
    const {p=[0,0,0],r=[0,0,0],s=1,e=0,j=this.j,nl=false}=o;
    _q.setFromEuler(_e.set(...r));
    _m.compose(new THREE.Vector3(...p),_q,Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));
    _n.getNormalMatrix(_m);
    const P=g.attributes.position,N=g.attributes.normal,bas=this.p.length/3,harita=new Map(),kl=[],col=new THREE.Color(renk);
    for(let i=0;i<P.count;i++){
      const key=[0,1,2].map(k=>Math.round(P.array[i*3+k]*500)).join();
      _v.fromBufferAttribute(N,i).applyMatrix3(_n).normalize();
      const nx=_v.x,ny=_v.y,nz=_v.z; this.n.push(nx,ny,nz);
      let h=harita.get(key); if(!h) harita.set(key,h={v:[0,0,0],g:new Set()});
      const nk=[nx,ny,nz].map(t=>Math.round(t*20)).join();
      if(!h.g.has(nk)){h.g.add(nk);h.v[0]+=nx;h.v[1]+=ny;h.v[2]+=nz;} kl.push(key);
      _v.fromBufferAttribute(P,i).applyMatrix4(_m);
      const a=Math.round(_v.x*200)/200,b=Math.round(_v.y*200)/200,c=Math.round(_v.z*200)/200;
      this.p.push(_v.x+has(a,b,c,1)*j,_v.y+has(a,b,c,2)*j,_v.z+has(a,b,c,3)*j);
      this.c.push(col.r,col.g,col.b); this.e.push(e);
    }
    for(const k of kl){const v=harita.get(k).v,l=Math.hypot(...v)||1; nl?this.s.push(0,0,0):this.s.push(v[0]/l,v[1]/l,v[2]/l);}
    if(g.index) for(const x of g.index.array) this.i.push(bas+x); else for(let x=0;x<P.count;x++) this.i.push(bas+x);
    g.dispose(); return this;
  }
  kutu(w,h,d,c,o){return this.ekle(new THREE.BoxGeometry(w,h,d),c,o);}
  sil(a,b,h,c,o={}){return this.ekle(new THREE.CylinderGeometry(a,b,h,o.n||10),c,o);}
  top(r,c,o={}){return this.ekle(new THREE.SphereGeometry(r,o.n||12,o.n2||9),c,o);}
  koni(r,h,c,o={}){return this.ekle(new THREE.ConeGeometry(r,h,o.n||8),c,o);}
  simit(r,t,c,o={}){return this.ekle(new THREE.TorusGeometry(r,t,6,o.n||18,o.yay||Math.PI*2),c,o);}
  golge(x,z,a,b,c,y=.03){return this.ekle(new THREE.CircleGeometry(1,16),c,{p:[x,y,z],r:[-Math.PI/2,0,0],s:[a,b,1],nl:true,j:.08});}
  mesh(M,mal){
    const g=new THREE.BufferGeometry(),f=(a,n)=>new THREE.Float32BufferAttribute(a,n);
    g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('aS',f(this.s,3));
    g.setAttribute('color',f(this.c,3));g.setAttribute('aE',f(this.e,1));g.setIndex(this.i);
    const G=new THREE.Group(),a=new THREE.Mesh(g,mal||M.ana),b=new THREE.Mesh(g,M.kontur);
    G.add(a,b);G.boya=a.material;return G;
  }
}

export function gokyuzu(ust,orta,alt,{yildiz=0,ay=0}={}){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
    uniforms:{a:{value:new THREE.Color(ust)},b:{value:new THREE.Color(orta)},c:{value:new THREE.Color(alt)},uBoil:ortak.uBoil,uO:{value:.5},uY:{value:yildiz},uAy:{value:ay}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader:`precision highp float;varying vec2 v;uniform vec3 a,b,c;uniform float uBoil,uO,uY,uAy;${GURULTU}
    void main(){vec2 p=vec2(v.x*uO,v.y);float f=ns(vec3(p.x*5.,p.y*34.,1.)),g=ns(vec3(p*7.,4.));
      float y=v.y+(f-.5)*.1+(g-.5)*.14;y=floor(y*9.+f*.7)/9.;
      vec3 k=y>.5?mix(b,a,(y-.5)*2.):mix(c,b,max(y,0.)*2.);k*=.96+f*.08;
      vec2 q=p*24.,i=floor(q);float r=h3(vec3(i,2.));vec2 d=fract(q)-vec2(.3+r*.4,.3+fract(r*7.)*.4);
      float s=step(abs(d.x)+abs(d.y),.05+.05*fract(r*13.+uBoil*.37))*step(.86,r)*step(.5,v.y)*uY;k=mix(k,vec3(1.,.93,.78),s);
      vec2 mm=p-vec2(uO*.8,.79);float w=ns(vec3(p*30.,uBoil))*.004;float ay=1.-step(.062+w,length(mm));float oy=1.-step(.056+w,length(mm-vec2(-.026,.014)));
      k=mix(k,vec3(.14,.1,.21),(1.-step(.067+w,length(mm)))*uAy*(1.-oy));k=mix(k,vec3(.98,.86,.6),ay*(1.-oy)*uAy);
      gl_FragColor=vec4(k,1.);}`}));
  m.frustumCulled=false;m.renderOrder=-10;return m;
}
export {THREE};
