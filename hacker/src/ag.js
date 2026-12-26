// Hack edilen ağ: kâğıt renkli bir gökte asılı adalar
import {THREE,Kit,R,malzemeler,gokyuzu} from './cizim.js';
export const TUR={
  giris:{ad:'Giriş kapısı',not:'Buradan girer, buradan kaçarsın.',c:'#8fd0b5'},
  sifre:{ad:'Kilit',not:'Şifreyi bul.',c:'#f2a7a0',b:'sifre'},
  halka:{ad:'Radar',not:'Doğru anda dokun.',c:'#7fb3d8',b:'halka'},
  hafiza:{ad:'Hafıza kulesi',not:'Işık sırasını tekrarla.',c:'#b79ad6',b:'hafiza'},
  akis:{ad:'Boru hattı',not:'Boruları çevirip bağla.',c:'#f2b544',b:'akis'},
  role:{ad:'Röle',not:'Savunmasız. Bedava geçiş.',c:'#c9d49a'},
  kamera:{ad:'Kamera',not:'Çözersen bekçiler 3 tur uyur.',c:'#e8886f',b:'halka'},
  kasa:{ad:'Kasa',not:'Yolun dışında ama içinde para var.',c:'#e0a24e',b:'sifre'},
  labirent:{ad:'Çit labirenti',not:'Çıkışı bul.',c:'#a9cf96',b:'labirent'},
  kelime:{ad:'Kütüphane',not:'Karışık kelimeyi çöz.',c:'#e9b08f',b:'kelime'},
  lamba:{ad:'Jeneratör',not:'Bütün lambaları yak.',c:'#f5d98a',b:'lamba'},
  kablo:{ad:'Santral',not:'Doğru kabloyu takip et.',c:'#9cc6c9',b:'kablo'},
  dalga:{ad:'Verici',not:'Frekansı tuttur.',c:'#d6a3cf',b:'dalga'},
  cift:{ad:'Arşiv',not:'Dosyaları eşle.',c:'#c4b08e',b:'cift'},
  hedef:{ad:'Hedef sunucu',not:'Veri burada. Alınca alarm çalar!',c:'#e8604c',b:'akis'},
};
const kar=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function agUret(z,r=Math.random){
  const satir=3+Math.min(5,Math.floor(z/2.3)),D=[],kat=[];
  for(let s=0;s<=satir;s++){const n=s===0||s===satir?1:(s%2?2:3)-(z<2&&s>1?1:0);kat[s]=[];
    for(let i=0;i<n;i++){const id=D.length;D.push({id,s,x:(i-(n-1)/2)*3.7+(n>1?(r()-.5)*.7:0),z:-s*3.5+(r()-.5)*.8,y:(r()-.5)*.9,k:[],tur:null,acik:s===0,iz:false});kat[s].push(id);}}
  const bag=(a,b)=>{if(a!==b&&!D[a].k.includes(b)){D[a].k.push(b);D[b].k.push(a);}};
  for(let s=1;s<=satir;s++){const A=kat[s-1],B=kat[s],yak=(i,L)=>[...L].sort((p,q)=>Math.abs(D[p].x-D[i].x)-Math.abs(D[q].x-D[i].x));
    B.forEach(b=>bag(b,yak(b,A)[0]));A.forEach(a=>bag(a,yak(a,B)[0]));if(s===satir)A.forEach(a=>bag(a,B[0]));}
  for(let s=1;s<satir;s++)for(let i=1;i<kat[s].length;i++)if(r()<.62)bag(kat[s][i-1],kat[s][i]);
  D[0].tur='giris';const h=D[D.length-1];h.tur='hedef';
  const orta=kar(D.slice(1,-1),r),ozel=[];if(z>=2)ozel.push('kasa');if(z>=3)ozel.push('kamera');if(z>=2)ozel.push('role');if(z>=7)ozel.push('kasa','role');
  const T=kar(['hafiza','sifre','kelime','labirent',...(z>=2?['halka','cift']:[]),...(z>=3?['akis','lamba']:[]),...(z>=4?['kablo','dalga']:[])],r);
  orta.forEach((d,i)=>d.tur=ozel[i]&&i<orta.length-2?ozel[i]:T[i%T.length]);
  const zor=[...T];D.forEach(d=>{if(d.tur==='hedef')d.b=zor[orta.length%zor.length];if(d.tur==='kamera'||d.tur==='kasa')d.b=zor[Math.floor(r()*zor.length)];});
  return D;
}
export function mesafe(D,a){const m=Array(D.length).fill(99),q=[a];m[a]=0;while(q.length){const x=q.shift();for(const y of D[x].k)if(m[y]>m[x]+1){m[y]=m[x]+1;q.push(y);}}return m;}

export function agSahne(D,bekciler){
  const S=new THREE.Scene(),gok=gokyuzu('#f6e3bd','#f3c795','#e88f78');S.add(gok);
  const M=malzemeler({gunes:[.45,.85,.4],golge:'#8a4f80',golgeGuc:.62,sis:'#f3cfa0',sisBas:30,sisSon:75});
  const k=new Kit(.09),V=d=>[d.x,d.y,d.z];
  D.forEach(d=>d.k.filter(b=>b>d.id).forEach(b=>{const e=D[b],dx=e.x-d.x,dz=e.z-d.z,L=Math.hypot(dx,dz),a=Math.atan2(dx,dz),n=Math.max(2,Math.round((L-2.3)/.42));
    for(let i=0;i<=n;i++){const u=(1.12+(L-2.24)*i/n)/L;k.kutu(.6,.1,.27,i%2?'#d9925f':'#c67d4f',{p:[d.x+dx*u,d.y+(e.y-d.y)*u-.12-Math.sin(u*Math.PI)*.28,d.z+dz*u],r:[0,a,(i%3-1)*.06]});}}));
  const halkalar=[],izler=[],bayrak=[];let mucevher;
  D.forEach(d=>{const [x,y,z]=V(d),t=TUR[d.tur],o=(a,b,c)=>[x+a,y+b,z+c];
    k.sil(1.2,1.05,.35,t.c,{p:o(0,-.18,0),n:13}).koni(1,1.7,'#9b5a78',{p:o(0,-1.2,0),r:[Math.PI,.4,0],n:9}).koni(.4,.8,'#84496f',{p:o(.45,-.9,.3),r:[Math.PI,0,0],n:6});
    k.ekle(new THREE.CircleGeometry(.62,14),'#7c5470',{p:o(.1,.03,-.25),r:[-Math.PI/2,0,0],nl:1});
    const q=(a,b,c)=>o(a,b,c-.35);
    ({giris(){k.kutu(.25,1.5,.3,R.kagit,{p:q(-.5,.75,0)}).kutu(.25,1.5,.3,R.kagit,{p:q(.5,.75,0)}).kutu(1.4,.3,.4,R.petrol,{p:q(0,1.6,0)}).kutu(.75,1.4,.1,'#2f6f78',{p:q(0,.72,-.05),e:.6});},
      sifre(){k.kutu(.95,.8,.45,R.hardal,{p:q(0,.45,0)}).simit(.32,.09,R.gri,{p:q(0,.85,0),yay:Math.PI}).top(.12,R.murekkep,{p:q(0,.52,.22),nl:1}).kutu(.09,.25,.06,R.murekkep,{p:q(0,.36,.23),nl:1});},
      halka(){k.sil(.1,.2,.7,R.koyu,{p:q(0,.35,0),n:6}).sil(.75,.2,.3,R.kagit,{p:q(0,1,.1),r:[.9,0,0],n:14}).sil(.04,.04,.55,R.mercan,{p:q(0,1.2,.35),r:[.9,0,0],n:5}).top(.11,R.mercan,{p:q(0,1.37,.58)});},
      hafiza(){k.kutu(.9,1.5,.6,R.erik,{p:q(0,.75,0)});for(let i=0;i<9;i++)k.kutu(.2,.2,.08,[R.nane,R.hardal,R.pembe][(i*2)%3],{p:q(-.26+(i%3)*.26,.45+Math.floor(i/3)*.32,.31),e:.7,nl:1});},
      akis(){k.simit(.42,.13,R.petrol,{p:q(-.12,.45,0),yay:Math.PI}).sil(.13,.13,.5,R.petrol,{p:q(.3,.25,0)}).sil(.13,.13,.5,R.petrol,{p:q(-.54,.25,0)}).sil(.05,.05,.3,R.murekkep,{p:q(-.12,1.05,0),n:5}).simit(.22,.06,R.mercan,{p:q(-.12,1.2,0),r:[1.2,0,0]});},
      labirent(){[[-.5,0,.16,1],[.5,0,.16,1],[0,-.45,.9,.16],[-.15,.1,.6,.16],[.2,.45,.6,.16]].forEach(([a,c,w,e])=>k.kutu(w,.6,e,R.yesil,{p:q(a,.32,c+.1)}));k.top(.12,R.mercan,{p:q(.15,.75,-.35)});},
      kelime(){k.kutu(1.2,1.3,.5,R.koyuahsap,{p:q(0,.66,0)});for(let i=0;i<12;i++)k.kutu(.14,.38+(i%3)*.04,.1,[R.mercan,R.hardal,R.nane,R.mavi][i%4],{p:q(-.42+(i%6)*.17,.35+Math.floor(i/6)*.58,.25),nl:1});k.kutu(.6,.1,.45,R.kagit,{p:q(0,1.38,0),r:[0,.3,0]});},
      lamba(){k.kutu(1,.6,.7,R.kiremit,{p:q(0,.32,0)}).sil(.1,.1,.35,R.gri,{p:q(0,.8,0)}).top(.36,R.hardal,{p:q(0,1.25,0),e:.8}).kutu(.3,.3,.06,R.murekkep,{p:q(-.2,.35,.36),nl:1});},
      kablo(){k.kutu(1.1,1.2,.4,R.petrol,{p:q(0,.62,0)});for(let i=0;i<6;i++)k.sil(.09,.09,.08,R.murekkep,{p:q(-.32+(i%3)*.32,.55+Math.floor(i/3)*.42,.22),r:[Math.PI/2,0,0],nl:1});k.simit(.32,.05,R.mercan,{p:q(0,.6,.27),yay:Math.PI,r:[0,0,Math.PI]}).simit(.18,.05,R.hardal,{p:q(.15,.95,.27),yay:Math.PI,r:[0,0,Math.PI]});},
      dalga(){k.sil(.05,.08,1.7,R.koyu,{p:q(0,.85,0),n:5}).kutu(.7,.07,.07,R.koyu,{p:q(0,1.05,0)}).kutu(.45,.07,.07,R.koyu,{p:q(0,1.4,0)}).top(.13,R.mercan,{p:q(0,1.75,0),e:.7});[.28,.45].forEach(s=>k.simit(s,.04,R.erik,{p:q(0,1.75,0),yay:1.2,r:[0,0,-.6]}).simit(s,.04,R.erik,{p:q(0,1.75,0),yay:1.2,r:[0,0,2.54]}));},
      cift(){[-.3,.3].forEach((a,i)=>{k.kutu(.55,1.3,.6,i?R.mavi:R.gri,{p:q(a,.66,0)});for(let j=0;j<3;j++)k.kutu(.42,.32,.06,R.kagit,{p:q(a,.28+j*.4,.31)}).kutu(.14,.05,.05,R.murekkep,{p:q(a,.3+j*.4,.36),nl:1});});},
      role(){k.koni(.35,1.3,R.kagit,{p:q(0,.65,0),n:5}).simit(.22,.04,R.mercan,{p:q(0,1.35,0),r:[.3,0,0]}).top(.12,R.mercan,{p:q(0,1.4,0)});},
      kamera(){k.sil(.09,.12,1.1,R.koyu,{p:q(0,.55,0),n:6}).kutu(.6,.45,.8,R.kagit,{p:q(0,1.25,.1),r:[.25,.3,0]}).sil(.2,.2,.2,R.murekkep,{p:q(.13,1.16,.52),r:[1.8,0,-.3]}).top(.1,R.mercan,{p:q(.16,1.14,.63),e:1,nl:1});},
      kasa(){k.kutu(1.1,.95,.8,'#7a5aa6',{p:q(0,.5,0)}).kutu(.85,.7,.1,'#9778c2',{p:q(0,.5,.42)}).simit(.17,.05,R.hardal,{p:q(0,.5,.5)}).sil(.16,.16,.07,R.hardal,{p:q(.5,1.02,0)}).sil(.16,.16,.07,R.hardal,{p:q(.42,1.1,.06)});},
      hedef(){k.kutu(1.2,2,.8,R.gece,{p:q(0,1,-.1)});for(let i=0;i<4;i++)k.kutu(.95,.28,.1,i%2?R.petrol:R.erik,{p:q(0,.35+i*.42,.33)}).top(.06,R.hardal,{p:q(.32,.35+i*.42,.42),e:1,nl:1});
        mucevher=new Kit(.02).ekle(new THREE.OctahedronGeometry(.36),R.hardal,{e:.5}).mesh(M);mucevher.position.set(...q(0,2.65,0));S.add(mucevher);}
    })[d.tur]();
    const mal=M.boya('#ffffff'),h=new Kit(.05).simit(1.24,.09,'#ffffff',{r:[Math.PI/2,0,0],n:22}).mesh(M,mal);h.position.set(x,y-.02,z);S.add(h);halkalar.push(h);
    const iz=new Kit(.03);[[-.1,0],[.12,.22],[-.1,.44]].forEach(([a,b])=>iz.ekle(new THREE.CircleGeometry(.1,9),R.murekkep,{p:[a,0,b],r:[-Math.PI/2,0,0],s:[.8,1.3,1],nl:1}));
    const im=iz.mesh(M);im.position.set(x+.72,y+.04,z+.15);im.visible=false;S.add(im);izler.push(im);
    const b=new Kit(.03).sil(.04,.04,1,R.murekkep,{p:[0,.5,0],n:5}).kutu(.5,.32,.05,R.nane,{p:[.26,.82,0]}).mesh(M);b.position.set(x-.85,y,z+.1);b.visible=false;S.add(b);bayrak.push(b);
  });
  // süs bulutları
  for(let i=0;i<9;i++){const x=(i%2?1:-1)*(8+(i*3.1)%5),z=4-i*4;[0,.9,1.7].forEach((a,j)=>k.top(.8-(j%2)*-.25,'#fbeed2',{p:[x+a,-2.6-(i%3),z],s:[1.2,.55,.8]}));}
  S.add(k.mesh(M));
  const oy=new THREE.Group(),ov=new Kit(.04).koni(.5,1.15,R.petrol,{p:[0,.58,0],n:9}).top(.36,R.petrol,{p:[0,1.12,0]}).top(.27,R.murekkep,{p:[0,1.1,.14],nl:1}).top(.06,R.hardal,{p:[-.1,1.13,.4],e:1,nl:1}).top(.06,R.hardal,{p:[.1,1.13,.4],e:1,nl:1}).koni(.16,.4,R.petrol,{p:[0,1.5,-.12],r:[-.5,0,0]}).simit(.3,.08,R.mercan,{p:[0,.85,0],r:[1.5,0,0]}).mesh(M);oy.add(ov);S.add(oy);
  const veri=new Kit(.02).ekle(new THREE.OctahedronGeometry(.24),R.hardal,{e:.6}).mesh(M);veri.visible=false;S.add(veri);
  const yer=i=>new THREE.Vector3(D[i].x+(i?.1:0),D[i].y+.02,D[i].z+.45);
  oy.position.copy(yer(0));
  const bk=bekciler.map(b=>{const G=new Kit(.04).top(.5,R.mercan,{p:[0,.75,0]}).top(.3,R.kagit,{p:[0,.8,.28],nl:1}).top(.14,R.murekkep,{p:[0,.8,.52],nl:1}).sil(.34,.4,.22,R.gece,{p:[0,1.24,0]}).kutu(.5,.07,.35,R.murekkep,{p:[0,1.15,.35]}).top(.08,R.hardal,{p:[0,1.28,.38],e:1,nl:1}).kutu(.2,.2,.35,R.gece,{p:[-.22,.14,.05]}).kutu(.2,.2,.35,R.gece,{p:[.22,.14,.05]}).mesh(M);
    const ok=new Kit(.02).kutu(.18,.08,.7,R.mercan,{p:[0,0,0],e:.7}).koni(.3,.45,R.mercan,{p:[0,0,.55],r:[Math.PI/2,0,0],n:4,e:.7}).mesh(M);S.add(G,ok);G.position.copy(yer(b.n));return {G,ok,b};});
  const yem=new Kit(.03).kutu(.5,.35,.3,R.pembe,{p:[0,.3,0]}).sil(.03,.03,.5,R.murekkep,{p:[.12,.7,0],n:4}).top(.08,R.mercan,{p:[.12,.95,0],e:1}).mesh(M);yem.visible=false;S.add(yem);
  let zip=0;const yon=new THREE.Vector3();
  return {S,gok,yer,oy,zipla(){zip=1;},
    kare(t,dt,d){const h=yer(d.n);yon.subVectors(h,oy.position);const u=Math.hypot(yon.x,yon.z);const pay=Math.min(1,dt*7);oy.position.lerp(h,pay);
      ov.position.y=Math.min(1,u)*.5+Math.abs(Math.sin(t*2.2))*.06;if(u>.3)oy.rotation.y=Math.atan2(yon.x,yon.z);else oy.rotation.y*=1-Math.min(1,dt*4);zip=Math.max(0,zip-dt*2);ov.rotation.y=zip*zip*9;
      ov.boya.uniforms.uTint;oy.scale.setScalar(d.golge>0?.72:1);
      veri.visible=d.veri;veri.position.set(oy.position.x,oy.position.y+2.1+Math.sin(t*3)*.1,oy.position.z);veri.rotation.y=t*2;if(mucevher){mucevher.visible=!d.veri;mucevher.rotation.y=t*1.4;}
      yem.visible=d.yem>0;if(d.yem>0){yem.position.copy(yer(d.yemN));yem.position.x-=.6;yem.rotation.z=Math.sin(t*20)*.08;}
      const kom=D[d.n].k;halkalar.forEach((m,i)=>{const gid=kom.includes(i)&&!d.mesgul,c=D[i].acik?R.nane:gid?R.hardal:'#fbf0d8';m.boya.uniforms.uTint.value.set(c);const s=gid?1.04+Math.sin(t*5)*.05:1;m.scale.set(s,1,s);
        izler[i].visible=D[i].iz;bayrak[i].visible=D[i].acik&&i>0;});
      bk.forEach(({G,ok,b})=>{const p=yer(b.n);p.x+=.35;p.z-=.05;const q=G.position,f=p.clone().sub(q);q.lerp(p,Math.min(1,dt*5));const uyku=d.uyku>0;G.children[0].position.y=G.children[1].position.y=uyku?-.12:Math.abs(Math.sin(t*4+b.n))*.12;
        G.rotation.z=uyku?.5:0;if(Math.hypot(f.x,f.z)>.3)G.rotation.y=Math.atan2(f.x,f.z);else if(!uyku)G.rotation.y=Math.sin(t+b.n)*.7;
        ok.visible=!uyku&&b.sonra!==b.n;if(ok.visible){const A=D[b.n],B=D[b.sonra],v=.42+Math.sin(t*5)*.04;ok.position.set(A.x+(B.x-A.x)*v,A.y+(B.y-A.y)*v+.35,A.z+(B.z-A.z)*v);ok.rotation.y=Math.atan2(B.x-A.x,B.z-A.z);}});
    },
    sil(){S.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose();});}
  };
}
