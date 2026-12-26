// Apartmanın en üst katındaki oda. Geliştirmeler odada gerçekten görünür.
import {THREE,Kit,R,malzemeler,gokyuzu} from './cizim.js';
import {yuruyucu} from './yuru.js';
// Yürürken dolaşılan eşyalar [x1,x2,z1,z2]
const SABIT=[[-4.2,-1.95,.95,4.2],[-2.1,3.1,-4.3,-2.3],[-.2,1,-1.95,-.8],[3.05,4.2,-.95,.05],[2.05,3.25,2.15,3.3]];
const ESYA={vantilator:[-2.9,-2.1,-2.3,-1.5],akvaryum:[-4.3,-3.2,-1.7,-.35],kahve:[3,4.2,.4,1.45],lav:[-1.95,-1.2,1.2,1.9],puf:[-1.75,-.3,2.05,3.45],gitar:[3.25,4.2,1.8,2.6],pikap:[.5,1.6,2.5,3.4],arcade:[-4.3,-2.95,-.4,.95]};
const engeller=g=>[...SABIT,...Object.keys(ESYA).filter(i=>g[i]>0).map(i=>ESYA[i]),...(g.islemci>2?[[-3.2,-2,-4.3,-2.85]]:[])];
const HARF={B:'110101110101110',A:'010101111101101',Y:'101101010010010',K:'101101110101101',U:'101101101101111','Ş':'011100010001110010'};
export function binaKur(k){
  // bina
  k.kutu(8.9,24,8.9,'#a9564e',{p:[0,-12.35,0]}).kutu(9.5,.5,9.5,'#e3b483',{p:[0,-.55,0]});
  for(let kat=0;kat<5;kat++)for(let i=0;i<3;i++){const y=-3-kat*3.6,x=-2.8+i*2.8,yan=(kat*3+i)%4;
    const c=yan===1?R.hardal:yan===2?'#4e5d8c':'#3a3163',e=yan===1?1:0;
    k.kutu(1.5,1.9,.2,R.kagit,{p:[x,y,4.45]}).kutu(1.15,1.5,.2,c,{p:[x,y,4.52],e}).kutu(.09,1.5,.1,R.kagit,{p:[x,y,4.65],nl:1}).kutu(1.8,.18,.45,'#e3b483',{p:[x,y-1.02,4.6]});
    const c2=yan===3?R.hardal:'#3a3163';k.kutu(.2,1.9,1.5,R.kagit,{p:[4.45,y,x]}).kutu(.2,1.5,1.15,c2,{p:[4.52,y,x],e:yan===3?1:0}).kutu(.45,.18,1.8,'#e3b483',{p:[4.6,y-1.02,x]});
    if(yan===0)k.kutu(.5,.3,.3,R.mercan,{p:[x-.3,y-.8,4.75]}).top(.24,R.yesil,{p:[x-.35,y-.5,4.75]}).top(.2,R.yesil,{p:[x-.05,y-.55,4.75]});}
  for(let i=0;i<14;i++)k.kutu(.8,.13,.08,'#c4705c',{p:[-3.9+(i*2.9)%7.9,-1.4-((i*1.7)%16),4.47],nl:1});
  // tabela
  k.kutu(.95,9.6,.35,R.gece,{p:[4.95,-7,5.1]});
  [...'BAYKUŞ'].forEach((h,n)=>[...HARF[h]].forEach((b,i)=>{if(b==='1')k.kutu(.2,.2,.12,n?R.pembe:R.hardal,{p:[4.73+(i%3)*.22,-3.05-n*1.5-Math.floor(i/3)*.22,5.32],e:1,j:.02,nl:1});}));
  // uzaktaki şehir
  const sehir=[[-15,-9,5,-3],[-11,-16,6,1],[-4,-19,5,-2],[4,-20,6,2],[11,-16,5,-1],[16,-9,5,-4],[-18,-1,5,-6],[18,0,4,-7],[-13,8,4,-10],[13,9,4,-11]];
  sehir.forEach(([x,z,w,y],n)=>{k.kutu(w,30,w,['#5a4482','#6b4880','#4c4a86'][n%3],{p:[x,y-15,z]});
    for(let i=0;i<9;i++)if((i*7+n)%3)k.kutu(.5,.7,.1,R.hardal,{p:[x-w*.32+(i%3)*w*.32,y-1.5-Math.floor(i/3)*1.9,z+w/2+.04],e:.9,nl:1});
    if(n%2)k.sil(.08,.08,2.4,R.murekkep,{p:[x,y+1,z],n:4});});
}
export function kediModel(M){
  const kedi=new THREE.Group();
  const T='#f3a35c';kedi.add(new Kit(.04).top(.42,T,{p:[0,.38,0],s:[.9,.95,1.05]}).top(.2,R.kagit,{p:[0,.32,.3],s:[1,1.1,.7],nl:1}).sil(.09,.1,.34,T,{p:[-.14,.15,.36],n:6}).sil(.09,.1,.34,T,{p:[.14,.15,.36],n:6}).mesh(M));
  const kkafa=new Kit(.03).top(.34,T,{s:[1.1,.95,1]}).koni(.13,.26,T,{p:[-.2,.32,0],r:[0,0,.25],n:4}).koni(.13,.26,T,{p:[.2,.32,0],r:[0,0,-.25],n:4}).top(.055,R.murekkep,{p:[-.13,.05,.32],nl:1}).top(.055,R.murekkep,{p:[.13,.05,.32],nl:1}).top(.12,R.kagit,{p:[0,-.09,.29],s:[1.2,.8,.7],nl:1}).top(.04,R.mercan,{p:[0,-.04,.38],nl:1}).mesh(M);
  kkafa.position.set(0,.9,.18);kedi.add(kkafa);
  const kuyruk=new Kit(.03).simit(.32,.08,T,{p:[0,.32,0],yay:Math.PI*1.1,r:[0,Math.PI/2,0]}).mesh(M);kuyruk.position.set(0,.1,-.45);kedi.add(kuyruk);
  const tasma=new Kit(.02).simit(.24,.06,R.mercan,{r:[1.5,0,0]}).top(.08,R.hardal,{p:[0,-.05,.26],e:.5}).mesh(M);tasma.position.set(0,.68,.12);kedi.add(tasma);
  const sapka=new Kit(.03).koni(.2,.42,'#7a5aa6',{p:[0,.5,0]}).top(.08,R.hardal,{p:[0,.72,0]}).mesh(M);kkafa.add(sapka);
  return {kedi,kkafa,kuyruk,tasma,sapka};
}
export function odaKur(){
  const S=new THREE.Scene();
  const gok=gokyuzu('#2b2150','#5a3b7a','#e07a63',{yildiz:1,ay:1});S.add(gok);
  const M=malzemeler({gunes:[.35,.85,.62],golge:'#43306e',golgeGuc:.6,sis:'#7d4d80',sisBas:9,sisSon:42,
    isiklar:[{p:[3,3.4,-1.6],c:'#7a4c14',r:6.5},{p:[.4,2.6,-2],c:'#1c5a58',r:3.6}]});
  const k=new Kit(.07);
  binaKur(k);
  // oda kabuğu
  k.kutu(9,.35,9,'#8b4a3d',{p:[0,-.18,0]});
  for(let i=0;i<8;i++)k.kutu(1.08,.06,8.7,i%2?'#d07a52':'#c46c49',{p:[-3.85+i*1.1,.01,.05],nl:1,j:.03});
  k.kutu(9,5.3,.3,'#3d8389',{p:[0,2.6,-4.35]}).kutu(.3,5.3,8.7,'#34727b',{p:[-4.35,2.6,0]});
  k.kutu(8.7,.35,.1,R.kagit,{p:[.05,.2,-4.15]}).kutu(.1,.35,8.4,R.kagit,{p:[-4.15,.2,.1]});
  k.kutu(9.3,.22,.55,'#e3b483',{p:[0,5.3,-4.35]}).kutu(.55,.22,9,'#e3b483',{p:[-4.35,5.3,.1]});
  // halı
  k.sil(2.3,2.35,.07,R.mercan,{p:[.5,.07,.4],n:22}).sil(1.8,1.8,.08,R.hardal,{p:[.5,.13,.4],n:22,nl:1,j:.03}).sil(1.25,1.25,.08,'#7c3f66',{p:[.5,.19,.4],n:22,nl:1,j:.03});
  // pencere
  k.kutu(.2,2.5,2.6,R.kagit,{p:[-4.18,3,1.1]}).kutu(.2,2.1,2.2,'#6c5aa8',{p:[-4.12,3,1.1],e:.8}).kutu(.12,2.1,.1,R.kagit,{p:[-3.99,3,1.1]}).kutu(.12,.1,2.2,R.kagit,{p:[-3.99,3,1.1]});
  k.kutu(.1,.7,.5,'#3a3163',{p:[-4.01,2.3,.4],nl:1}).kutu(.1,1,.4,'#3a3163',{p:[-4.01,2.45,1.7],nl:1}).kutu(.45,.12,2.9,'#e3b483',{p:[-3.98,1.7,1.1]});
  // yatak
  k.golge(-2.75,2.5,1.5,1.9,'#93503f',.05);
  k.kutu(2,.5,3.1,R.koyuahsap,{p:[-3,.35,2.6]}).kutu(1.9,.4,2.9,R.kagit,{p:[-3,.75,2.6]}).kutu(2.05,.3,2,'#7a5aa6',{p:[-3,.97,3.1]}).kutu(2.08,.32,.35,R.pembe,{p:[-3,.98,2.1]}).kutu(1.3,.35,.7,'#fff6e0',{p:[-3,1.1,1.55],r:[.2,0,0]}).kutu(2.1,1.5,.2,R.koyuahsap,{p:[-3,.85,1.02]});
  // masa
  k.golge(.5,-2.6,2.9,1.2,'#8e4c3f',.05);
  k.kutu(5,.2,1.6,R.ahsap,{p:[.5,1.6,-3.2]});[[-1.8,-3.8],[-1.8,-2.6],[2.8,-3.8],[2.8,-2.6]].forEach(([x,z])=>k.kutu(.18,1.55,.18,R.koyuahsap,{p:[x,.78,z]}));
  k.kutu(1.1,1.2,1.3,'#d98e57',{p:[2.2,.95,-3.2]}).kutu(.9,.45,.1,R.ahsap,{p:[2.2,1.2,-2.53]}).kutu(.9,.45,.1,R.ahsap,{p:[2.2,.65,-2.53]});
  // lamba
  k.sil(.25,.3,.1,R.mercan,{p:[2.65,1.75,-3.5]}).sil(.05,.05,1.2,R.murekkep,{p:[2.65,2.3,-3.5],n:5}).koni(.45,.5,R.mercan,{p:[2.6,3,-3.35],r:[.25,0,.15]}).top(.17,'#ffe9a8',{p:[2.58,2.76,-3.28],e:1});
  // klavye, kahve kupası, pizza kutusu, kitap
  k.kutu(1.2,.09,.42,R.kagit,{p:[.3,1.76,-2.75]});for(let i=0;i<12;i++)k.kutu(.13,.05,.1,i%5?'#7a5aa6':R.mercan,{p:[-.12+(i%6)*.17,1.83,-2.84+Math.floor(i/6)*.16],nl:1,j:.01});
  k.sil(.14,.12,.28,R.pembe,{p:[1.25,1.85,-2.8]}).simit(.09,.03,R.pembe,{p:[1.42,1.86,-2.8]});
  k.kutu(1.1,.12,1.1,R.kagit,{p:[2.6,.12,2.7],r:[0,.4,0]}).kutu(1.08,.13,1.08,'#eed3a4',{p:[2.65,.25,2.72],r:[0,.6,0]}).sil(.32,.32,.02,R.mercan,{p:[2.65,.33,2.72],nl:1});
  // raf ve kitaplar (sol duvar)
  k.kutu(.7,.14,2.5,R.ahsap,{p:[-3.85,2.6,-2.4]});['#e8604c','#f2b544','#8fd0b5','#7a5aa6','#f2a7a0','#5b9fd0'].forEach((c,i)=>k.kutu(.5,.7+(i%3)*.12,.17,c,{p:[-3.85,3.05+(i%3)*.06,-3.4+i*.2],r:[i===5?.2:0,0,0]}));
  // posterler
  k.kutu(1.2,1.6,.06,R.kagit,{p:[-2.7,3.4,-4.16],r:[0,0,.04]}).kutu(1,1.05,.08,R.mercan,{p:[-2.7,3.55,-4.14],r:[0,0,.04],nl:1}).top(.3,R.hardal,{p:[-2.7,3.55,-4.1],s:[1,1,.1],nl:1}).kutu(.8,.1,.08,R.murekkep,{p:[-2.72,2.82,-4.13],nl:1});
  k.kutu(.8,.8,.06,R.hardal,{p:[3.6,3.9,-4.16],r:[0,0,-.1]}).kutu(.5,.08,.08,R.murekkep,{p:[3.6,4,-4.13],nl:1}).kutu(.4,.08,.08,R.murekkep,{p:[3.56,3.82,-4.13],nl:1});
  // saksı
  k.golge(3.6,-.3,.65,.6,'#93503f',.05);k.sil(.38,.28,.6,R.hardal,{p:[3.6,.32,-.45]});for(let i=0;i<7;i++){const a=i*.9;k.koni(.16,1.2,i%2?R.yesil:'#4b8660',{p:[3.6+Math.cos(a)*.28,1.05+(i%3)*.12,-.45+Math.sin(a)*.28],r:[Math.sin(a)*.5,0,-Math.cos(a)*.5],n:5});}
  // sandalye
  k.golge(.4,-1.2,.85,.75,'#5e3050',.16);k.sil(.55,.5,.16,R.koyu,{p:[.4,.95,-1.35]}).sil(.08,.08,.8,R.murekkep,{p:[.4,.5,-1.35],n:6}).kutu(1.1,.1,.18,R.koyu,{p:[.4,.16,-1.35]}).kutu(.18,.1,1.1,R.koyu,{p:[.4,.16,-1.35]});
  S.add(k.mesh(M));

  // hacker
  const ben=new THREE.Group();ben.position.set(.4,1,-1.4);S.add(ben);
  const g=new Kit(.05);g.sil(.42,.58,1.05,R.hardal,{p:[0,.55,0]}).simit(.38,.13,'#d9962f',{p:[0,1.08,.04],r:[1.4,0,0]}).kutu(.34,.26,.7,'#4a5f9a',{p:[-.26,.1,-.4]}).kutu(.34,.26,.7,'#4a5f9a',{p:[.26,.1,-.4]}).kutu(.3,.6,.28,'#4a5f9a',{p:[-.26,-.2,-.72]}).kutu(.3,.6,.28,'#4a5f9a',{p:[.26,-.2,-.72]}).kutu(.34,.2,.5,R.mercan,{p:[-.26,-.55,-.8]}).kutu(.34,.2,.5,R.mercan,{p:[.26,-.55,-.8]});
  ben.add(g.mesh(M));
  const kafa=new Kit(.06).top(.52,'#f0b58c',{s:[1,.95,.95]}).top(.56,R.murekkep,{p:[0,.09,.07],s:[1.02,.95,.98]}).koni(.16,.4,R.murekkep,{p:[.1,.62,.05],r:[0,0,-.5]}).koni(.13,.34,R.murekkep,{p:[-.12,.6,.12],r:[.4,0,.5]})
    .simit(.6,.07,R.mercan,{p:[0,.06,0],yay:Math.PI}).sil(.2,.2,.18,R.mercan,{p:[.58,.02,0],r:[0,0,Math.PI/2]}).sil(.2,.2,.18,R.mercan,{p:[-.58,.02,0],r:[0,0,Math.PI/2]}).mesh(M);
  kafa.position.y=1.55;ben.add(kafa);
  const kol=[-1,1].map(s=>{const G=new Kit(.04).sil(.15,.17,.75,R.hardal,{p:[0,-.02,-.36],r:[1.35,0,0],n:7}).top(.15,'#f0b58c',{p:[0,.08,-.78]}).mesh(M);G.position.set(s*.46,.8,-.05);G.rotation.y=s*.22;ben.add(G);return G;});

  // geliştirmeler: her seviye bir parça
  const parca={};const P=(id,sv,f,j=.05)=>{const q=new Kit(j);f(q);const m=q.mesh(M);S.add(m);(parca[id]=parca[id]||[])[sv]=m;m.visible=false;return m;};
  const ekran=(q,x,y,z,w,h,ry=0,c='#255e66')=>q.kutu(w,h,.14,R.koyu,{p:[x,y,z],r:[0,ry,0]}).kutu(w-.18,h-.18,.05,c,{p:[x+Math.sin(ry)*.08,y,z+Math.cos(ry)*.08],r:[0,ry,0],e:1,nl:1,j:.01});
  P('islemci',0,q=>{ekran(q,.3,2.35,-3.35,1.5,1);q.kutu(1.5,.1,.5,R.gri,{p:[.3,1.77,-3.25]});});
  P('islemci',1,q=>{ekran(q,.3,2.6,-3.45,2,1.25);q.kutu(.16,.4,.12,R.koyu,{p:[.3,1.9,-3.5]}).kutu(.7,.07,.4,R.koyu,{p:[.3,1.74,-3.45]}).kutu(.55,.95,.8,'#d9cdb8',{p:[-1.5,2.18,-3.3]}).kutu(.35,.07,.05,R.murekkep,{p:[-1.5,2.45,-2.88],nl:1}).top(.05,R.nane,{p:[-1.35,2.1,-2.88],e:1,nl:1});});
  P('islemci',2,q=>{ekran(q,-.7,2.65,-3.5,1.8,1.2,.18);ekran(q,1.25,2.65,-3.5,1.8,1.2,-.18,'#7c3f66');q.kutu(.16,.4,.12,R.koyu,{p:[-.7,1.9,-3.55]}).kutu(.16,.4,.12,R.koyu,{p:[1.25,1.9,-3.55]}).kutu(.6,1.2,1,R.erik,{p:[-1.45,.75,-3.2]}).simit(.18,.04,R.nane,{p:[-1.45,1,-2.66],e:1}).simit(.18,.04,R.mercan,{p:[-1.45,.5,-2.66],e:1});});
  P('islemci',3,q=>{ekran(q,-.7,2.55,-3.5,1.8,1.15,.18);ekran(q,1.25,2.55,-3.5,1.8,1.15,-.18,'#7c3f66');ekran(q,.3,3.85,-3.75,2.6,1.15,0,'#b5552f');
    q.kutu(.16,.4,.12,R.koyu,{p:[-.7,1.9,-3.55]}).kutu(.16,.4,.12,R.koyu,{p:[1.25,1.9,-3.55]}).kutu(1.1,2.5,1.1,R.koyu,{p:[-2.6,1.3,-3.45]});for(let i=0;i<5;i++)q.kutu(.9,.32,.1,i%2?R.petrol:R.erik,{p:[-2.6,.45+i*.45,-2.88]}).top(.06,[R.nane,R.hardal,R.mercan][i%3],{p:[-2.3,.45+i*.45,-2.8],e:1,nl:1});});
  const modem=(q,n)=>{q.kutu(.6,.18,.8,R.kagit,{p:[-3.8,2.78,-1.7]});for(let i=0;i<n;i++)q.sil(.035,.035,.7+n*.12,R.murekkep,{p:[-3.95,3.2,-2+i*.28],n:5}).top(.09,R.mercan,{p:[-3.95,3.6+n*.06,-2+i*.28],e:1});};
  P('modem',1,q=>modem(q,1));P('modem',2,q=>modem(q,2));P('modem',3,q=>{modem(q,3);q.sil(.8,.25,.35,R.kagit,{p:[-3.6,5.95,-3],r:[.7,0,-.5],n:14}).sil(.05,.05,.7,R.mercan,{p:[-3.35,6.3,-2.7],r:[.7,0,-.5],n:5}).sil(.08,.1,.7,R.koyu,{p:[-3.9,5.6,-3.3],n:6});});
  P('sozluk',1,q=>q.kutu(.55,.14,.7,R.mercan,{p:[2,1.77,-2.9],r:[0,.3,0]}));
  P('sozluk',2,q=>q.kutu(.55,.14,.7,R.mercan,{p:[2,1.77,-2.9],r:[0,.3,0]}).kutu(.52,.14,.66,R.nane,{p:[2,1.92,-2.9],r:[0,-.1,0]}));
  P('sozluk',3,q=>{q.kutu(.55,.14,.7,R.mercan,{p:[2,1.77,-2.9],r:[0,.3,0]}).kutu(.52,.14,.66,R.nane,{p:[2,1.92,-2.9],r:[0,-.1,0]}).kutu(.5,.14,.62,R.mavi,{p:[2,2.07,-2.9],r:[0,.2,0]});for(let i=0;i<5;i++)q.kutu(.34,.34,.03,[R.hardal,R.pembe,R.nane][i%3],{p:[-1.5+(i%3)*.4,4.4-Math.floor(i/3)*.42,-4.17],r:[0,0,(i-2)*.07]});});
  const kahve=(q,n)=>{q.kutu(1.2,1.1,1,R.ahsap,{p:[3.6,.58,.9]}).kutu(.65,.85,.6,[R.koyu,R.mercan,R.petrol][n-1],{p:[3.6,1.57,.9]}).kutu(.45,.3,.4,R.murekkep,{p:[3.6,1.45,1.12],nl:1}).sil(.12,.1,.2,R.kagit,{p:[3.6,1.38,1.2]});
    if(n>1)q.sil(.2,.2,.4,'#8a5238',{p:[3.45,2.18,.85]});if(n>2)q.sil(.12,.12,.55,R.hardal,{p:[3.8,2.25,.85]}).simit(.18,.05,R.hardal,{p:[3.8,2.55,.85]});};
  P('kahve',1,q=>kahve(q,1));P('kahve',2,q=>kahve(q,2));P('kahve',3,q=>kahve(q,3));
  const perde=(q,c,n)=>{q.sil(.05,.05,3.3,R.hardal,{p:[-3.88,4.4,1.1],r:[Math.PI/2,0,0],n:6});for(let i=0;i<3+n;i++)[-1,1].forEach(s=>q.sil(.13,.17,2.7,c,{p:[-3.86,3,1.1+s*(1.5-i*.24)],n:7}));};
  P('perde',1,q=>perde(q,R.pembe,0));P('perde',2,q=>perde(q,R.mercan,1));P('perde',3,q=>perde(q,'#7a5aa6',2));

  P('kapi',0,q=>q.kutu(1.2,3,.12,R.kagit,{p:[3.6,1.5,-4.14]}).kutu(1,2.8,.12,R.ahsap,{p:[3.6,1.42,-4.06]}).top(.08,R.hardal,{p:[3.25,1.4,-3.95]}));
  const raf2=q=>q.kutu(.65,.13,1.9,R.ahsap,{p:[-3.88,4.05,-2.9]});
  for(let n=1;n<4;n++){
    P('vantilator',n,q=>{q.golge(-2.5,-1.9,.5,.45,'#93503f',.05).sil(.3,.38,.12,R.kagit,{p:[-2.5,.12,-1.9]}).sil(.05,.05,1.3+n*.15,R.koyu,{p:[-2.5,.8,-1.9],n:5});const y=1.5+n*.15;q.simit(.42+n*.04,.05,[R.nane,R.mercan,R.hardal][n-1],{p:[-2.5,y,-1.8],r:[0,.6,0]}).sil(.12,.12,.3,R.koyu,{p:[-2.5,y,-1.85],r:[Math.PI/2,0,-.6]});for(let i=0;i<3;i++)q.kutu(.16,.62,.03,R.kagit,{p:[-2.47,y,-1.76],r:[0,.6,i*2.09+.3]});});
    P('telsiz',n,q=>{raf2(q);q.kutu(.45,.5+n*.06,.55,R.yesil,{p:[-3.85,4.42,-3.45]}).kutu(.05,.2,.35,R.kagit,{p:[-3.6,4.5,-3.45],nl:1}).top(.06,R.mercan,{p:[-3.6,4.28,-3.35],e:1,nl:1});for(let i=0;i<n;i++)q.sil(.025,.025,.7,R.murekkep,{p:[-3.9,5,-3.62+i*.17],n:4});});
    P('kumbara',n,q=>{raf2(q);const s=.8+n*.14;q.top(.27*s,R.pembe,{p:[-3.85,4.4,-2.4],s:[.9,.9,1.2]}).sil(.09,.09,.1,'#e88f88',{p:[-3.85,4.4,-2.02],r:[Math.PI/2,0,0]}).koni(.07,.14,R.pembe,{p:[-3.75,4.4+.25*s,-2.25],n:4});for(let i=0;i<n;i++)q.sil(.11,.11,.05,R.hardal,{p:[-3.65,4.15+i*.06,-2.75],n:10});});
    P('akvaryum',n,q=>{q.golge(-3.55,-1,.65,.8,'#93503f',.05).kutu(.8,.9,1.2,R.erik,{p:[-3.65,.48,-1]}).kutu(.7,.75,1.1,'#7fc4d6',{p:[-3.65,1.32,-1],e:.45}).kutu(.78,.08,1.18,R.murekkep,{p:[-3.65,1.72,-1]});for(let i=0;i<n;i++)q.top(.11,[R.mercan,R.hardal,R.pembe][i],{p:[-3.29,1.2+i*.17,-1.3+i*.28],s:[.4,.8,1.3],nl:1}).koni(.08,.12,[R.mercan,R.hardal,R.pembe][i],{p:[-3.29,1.2+i*.17,-1.47+i*.28],r:[Math.PI/2,0,0],n:4,nl:1});q.koni(.06,.4,R.yesil,{p:[-3.29,1.15,-.6],n:4,nl:1});});
    P('kapi',n,q=>{q.kutu(1.2,3,.12,R.kagit,{p:[3.6,1.5,-4.14]}).kutu(1,2.8,.12,[R.koyuahsap,'#7f8aa8','#5a6388'][n-1],{p:[3.6,1.42,-4.06]}).top(.08,R.hardal,{p:[3.25,1.4,-3.95]});for(let i=0;i<n+1;i++)q.kutu(.8,.1,.08,n>1?R.koyu:R.ahsap,{p:[3.6,.6+i*.6,-3.97]});if(n>2)q.kutu(.3,.22,.3,R.kagit,{p:[3.1,3.2,-3.95],r:[.3,.4,0]}).top(.06,R.mercan,{p:[3.15,3.15,-3.77],e:1,nl:1});});
    P('robot',n,q=>{q.sil(.42,.45,.2,[R.kagit,R.nane,R.hardal][n-1],{p:[0,.18,3.85],n:14}).sil(.18,.18,.06,R.mercan,{p:[0,.31,3.85],e:.6});if(n>1)q.sil(.02,.02,.35,R.murekkep,{p:[.2,.45,3.7],n:4}).top(.06,R.mercan,{p:[.2,.65,3.7],e:1});if(n>2)q.koni(.16,.3,R.erik,{p:[-.1,.48,3.85]});});
  }
  P('isik',1,q=>{for(let i=0;i<13;i++){const a=i/12,d=Math.abs(Math.sin(a*Math.PI*3))*.28,c=[R.mercan,R.hardal,R.nane,R.pembe][i%4];q.kutu(.72,.03,.03,R.murekkep,{p:[-4+a*8.2,4.98-d,-4.1],nl:1}).top(.1,c,{p:[-4+a*8.2,4.86-d,-4.05],e:1}).kutu(.03,.03,.72,R.murekkep,{p:[-4.1,4.98-d,-4+a*8.2],nl:1}).top(.1,c,{p:[-4.05,4.86-d,-4+a*8.2],e:1});}});
  P('neon',1,q=>q.simit(.26,.05,R.hardal,{p:[2.25,4.2,-4.08],e:1}).simit(.26,.05,R.hardal,{p:[2.83,4.2,-4.08],e:1}).koni(.1,.22,R.mercan,{p:[2.54,3.98,-4.08],r:[Math.PI,0,0],e:1,n:4}).kutu(.4,.06,.06,R.nane,{p:[2.2,4.58,-4.08],r:[0,0,-.4],e:1}).kutu(.4,.06,.06,R.nane,{p:[2.88,4.58,-4.08],r:[0,0,.4],e:1}));
  P('lav',1,q=>q.sil(.34,.34,.08,R.ahsap,{p:[-1.55,.75,1.55],n:12}).sil(.06,.1,.7,R.koyuahsap,{p:[-1.55,.38,1.55],n:6}).koni(.2,.25,R.erik,{p:[-1.55,.92,1.55]}).sil(.1,.17,.65,R.mercan,{p:[-1.55,1.35,1.55],e:.9}).top(.09,R.hardal,{p:[-1.47,1.25,1.66],e:1,nl:1}).top(.06,R.hardal,{p:[-1.5,1.5,1.65],e:1,nl:1}).koni(.1,.15,R.erik,{p:[-1.55,1.75,1.55]}));
  P('puf',1,q=>q.golge(-1,2.75,.8,.7,'#93503f',.05).top(.72,'#9a72c9',{p:[-1,.42,2.75],s:[1,.68,1]}).top(.5,'#b08bd8',{p:[-1.12,.85,2.62],s:[1,.55,.9]}).top(.09,R.hardal,{p:[-1.12,1.14,2.62]}));
  P('gitar',1,q=>q.golge(3.7,2.2,.45,.4,'#93503f',.05).top(.42,R.kiremit,{p:[3.7,.55,2.2],s:[1,1,.35],r:[-.15,.5,0]}).top(.32,R.kiremit,{p:[3.7,1.02,2.14],s:[1,1,.4],r:[-.15,.5,0]}).sil(.12,.12,.06,R.murekkep,{p:[3.77,.82,2.33],r:[1.4,0,-.5],nl:1}).kutu(.12,1.2,.07,R.koyuahsap,{p:[3.68,1.8,2.03],r:[-.15,.5,0]}).kutu(.22,.32,.08,R.murekkep,{p:[3.66,2.5,1.93],r:[-.15,.5,0]}));
  P('pikap',1,q=>q.golge(1.05,2.95,.65,.6,'#93503f',.05).kutu(1.05,.6,.85,R.petrol,{p:[1.05,.33,2.95]}).kutu(1,.2,.8,R.ahsap,{p:[1.05,.73,2.95]}).sil(.32,.32,.04,R.murekkep,{p:[.95,.86,2.95],n:16}).sil(.11,.11,.05,R.mercan,{p:[.95,.88,2.95]}).kutu(.05,.05,.5,R.kagit,{p:[1.4,.92,2.95],r:[0,-.4,0]}));
  const at=P('arcade',1,q=>q.golge(-3.4,.35,.7,.6,'#93503f',.05).kutu(.9,1.1,.8,R.petrol,{p:[-3.6,.57,.35]}).kutu(.6,1,.8,R.petrol,{p:[-3.75,1.6,.35]}).kutu(.7,.28,.86,R.mercan,{p:[-3.68,2.15,.35]}).kutu(.06,.55,.6,'#a5f0cf',{p:[-3.42,1.6,.35],e:1}).kutu(.08,.1,.15,R.erik,{p:[-3.38,1.7,.25],nl:1}).sil(.03,.03,.2,R.murekkep,{p:[-3.3,1.2,.15],n:5}).top(.07,R.mercan,{p:[-3.3,1.32,.15]}).top(.05,R.hardal,{p:[-3.25,1.15,.5],nl:1}));
  at.scale.setScalar(1.35);at.position.set(1.45,0,-.12);

  const {kedi,kkafa,kuyruk,tasma,sapka}=kediModel(M);kedi.position.set(1.7,.17,1.2);kedi.rotation.y=.5;kedi.visible=false;S.add(kedi);

  const yur=yuruyucu(S,M,{bas:[1.5,-.5],engel:SABIT},{kedi,kkafa,kuyruk},.05);yur.ben.visible=false;let ayakta=false;
  const kalk=()=>{if(ayakta)return;ayakta=true;ben.visible=false;yur.ben.visible=true;yur.kon(1.5,-1);};
  const otur=()=>{ayakta=false;yur.dur();ben.visible=true;yur.ben.visible=false;};
  // ekrandaki akan satırlar
  const sat=[];for(let i=0;i<5;i++){const m=new Kit(.01).kutu(1,.06,.02,[R.nane,R.hardal,R.pembe][i%3],{p:[.5,0,0],e:1,nl:1}).mesh(M);S.add(m);sat.push(m);}
  let sv={};
  return {S,gok,kedi,kalk,otur,ben:yur.ben,serbest:yur.serbest,rota:yur.rota,get dolu(){return yur.dolu;},get yuruyor(){return yur.yuruyor;},get ayakta(){return ayakta;},
    git(a,b,f){kalk();yur.git(a,b,f);},gir(){kalk();yur.kon(3.5,-2.5);if(kedi.visible)kedi.position.set(2.8,.05,-1.6);},
    durak:{is:[1.5,-1],uyu:[-1.6,.6],salon:[3.5,-3]},noktalar:{is:[.3,2.5,-3.4],uyu:[-3,1,2.6],kedi:[1.7,.7,1.2],salon:[3.6,1.6,-4]},
    guncelle(g,zipla){sv={...g};yur.engelle(engeller(g));if(ayakta)yur.kon(yur.ben.position.x,yur.ben.position.z);for(const id in parca)parca[id].forEach((m,i)=>{const v=i===g[id];if(v&&zipla===id)m.userData.z=1;m.visible=v;});
      kedi.visible=g.kedi>0;tasma.visible=g.kedi>1;sapka.visible=g.kedi>2;if(zipla==='kedi')kedi.userData.z=1;},
    hedefMi:0,
    kare(t,dt,mir){const y=Math.sin(t*2)*.02;kafa.position.y=1.55+y;kafa.rotation.z=Math.sin(t*.8)*.06;kafa.rotation.x=-.05+Math.sin(t*3.2)*.04;kol.forEach((q,i)=>q.rotation.x=Math.max(0,Math.sin(t*11+i*2.4))*.13);
      kkafa.rotation.y=Math.sin(t*.6)*.5;kkafa.rotation.z=mir?Math.sin(t*18)*.09:0;kuyruk.rotation.y=Math.sin(t*1.7)*.5;if(ayakta)yur.kare(t,dt,mir);
      const x0=sv.islemci>=2?-1.4:-.25,w=1.1,yb=sv.islemci>=1?2.95:2.65;sat.forEach((m,i)=>{m.position.set(x0,yb-i*.15,sv.islemci>=2?-3.2:sv.islemci===1?-3.33:-3.24);m.rotation.y=sv.islemci>=2?.18:0;m.scale.x=w*(.2+.8*Math.abs(Math.sin(Math.floor(t*3+i*.4)*1.7+i)));});
      (parca.robot||[]).forEach(m=>{if(m){m.position.x=.6+Math.sin(t*.45)*2.2;}});
      for(const m of [...Object.values(parca).flat(),kedi])if(m&&m.userData.z>0){m.userData.z=Math.max(0,m.userData.z-dt*1.6);const q=m.userData.z;m.position.y=(m===kedi?ayakta?.05:.17:0)+Math.abs(Math.sin(q*9))*q*.5;}}
  };
}
