// Evin yürünebilen odaları: mutfak ve salon
import {THREE,Kit,R,malzemeler,gokyuzu} from './cizim.js';
import {binaKur,kediModel} from './oda.js';
const N=17,AD=.5,hc=v=>Math.max(0,Math.min(N-1,Math.round((v+4)/AD))),ko=i=>i*AD-4;
function kapi(k,x,renk){k.kutu(1.25,3,.12,R.kagit,{p:[x,1.5,-4.14]}).kutu(1.02,2.8,.12,renk,{p:[x,1.42,-4.06]}).kutu(.7,.9,.06,R.kagit,{p:[x,2,-3.99],nl:1}).kutu(.6,.8,.07,renk,{p:[x,2,-3.98],nl:1}).top(.08,R.hardal,{p:[x-.36,1.35,-3.96]}).golge(x,-3.4,.7,.4,'#7d4a44',.05);}
function pencere(k,z){k.kutu(.2,2.3,2.4,R.kagit,{p:[-4.18,3.1,z]}).kutu(.2,1.9,2,'#6c5aa8',{p:[-4.12,3.1,z],e:.8}).kutu(.12,1.9,.1,R.kagit,{p:[-3.99,3.1,z]}).kutu(.12,.1,2,R.kagit,{p:[-3.99,3.1,z]}).kutu(.1,.8,.5,'#3a3163',{p:[-4.01,2.5,z-.5],nl:1}).kutu(.45,.12,2.7,'#e3b483',{p:[-3.98,1.9,z]});}
function kabuk(k,arka,sol){k.kutu(9,.35,9,'#8b4a3d',{p:[0,-.18,0]}).kutu(9,5.3,.3,arka,{p:[0,2.6,-4.35]}).kutu(.3,5.3,8.7,sol,{p:[-4.35,2.6,0]}).kutu(9.3,.22,.55,'#e3b483',{p:[0,5.3,-4.35]}).kutu(.55,.22,9,'#e3b483',{p:[-4.35,5.3,.1]});}

function mutfak(k,P){
  kabuk(k,'#79b39f','#6aa390');
  for(let i=0;i<8;i++)for(let j=0;j<8;j++)k.kutu(1.08,.06,1.08,(i+j)%2?'#f3e2c0':'#d9866a',{p:[-3.85+i*1.1,.01,-3.85+j*1.1],nl:1,j:.02});
  for(let i=0;i<13;i++)for(let j=0;j<2;j++)k.kutu(.42,.42,.06,(i+j)%2?R.kagit:'#f2c9a0',{p:[-3.85+i*.45,2.05+j*.45,-4.17],nl:1,j:.02});
  // tezgâh, evye, ocak
  k.golge(-1.2,-3,3,.9,'#a7604c',.05).kutu(5.6,1.35,1.2,R.petrol,{p:[-1.35,.72,-3.55]}).kutu(5.8,.16,1.35,R.kagit,{p:[-1.35,1.47,-3.5]});
  for(let i=0;i<5;i++)if(i!==3)k.kutu(.95,1,.08,'#3f8790',{p:[-3.6+i*1.1,.72,-2.93]}).kutu(.3,.07,.08,R.hardal,{p:[-3.6+i*1.1,1.08,-2.87],nl:1});
  k.kutu(1.2,.08,.8,R.gri,{p:[-2.9,1.55,-3.5]}).kutu(1,.08,.6,'#5a5478',{p:[-2.9,1.58,-3.5],nl:1}).sil(.05,.05,.6,R.gri,{p:[-2.9,1.85,-3.95],n:6}).sil(.045,.045,.4,R.gri,{p:[-2.9,2.15,-3.78],r:[Math.PI/2,0,0],n:6});
  for(let i=0;i<4;i++)k.sil(.26,.18,.07,[R.kagit,R.pembe,R.kagit,R.nane][i],{p:[-1.95,1.6+i*.07,-3.5],n:14});
  k.kutu(1.15,1.4,.1,R.kagit,{p:[-.3,.72,-2.9]}).kutu(.8,.6,.06,R.murekkep,{p:[-.3,.62,-2.84],nl:1}).kutu(.6,.4,.06,'#e8904c',{p:[-.3,.62,-2.82],e:.8,nl:1}).kutu(1.15,.07,1.1,R.koyu,{p:[-.3,1.58,-3.5]});
  for(const [a,b] of [[-.55,-3.75],[-.05,-3.75],[-.55,-3.25],[-.05,-3.25]])k.simit(.15,.03,R.mercan,{p:[a,1.63,b],r:[Math.PI/2,0,0],e:.6});
  k.sil(.34,.3,.42,R.mercan,{p:[-.5,1.86,-3.5],n:14}).sil(.36,.36,.06,'#f2a7a0',{p:[-.5,2.09,-3.5],n:14}).top(.06,R.murekkep,{p:[-.5,2.16,-3.5]}).kutu(.9,.07,.12,R.mercan,{p:[-.5,1.95,-3.5]});
  k.kutu(1.4,.5,.9,R.kagit,{p:[-.3,4.1,-3.85]}).kutu(.7,1,.6,R.kagit,{p:[-.3,4.7,-4]});
  k.kutu(2.4,1.1,.7,R.petrol,{p:[-2.6,3.9,-3.95]}).kutu(1.05,.9,.07,'#3f8790',{p:[-3.17,3.9,-3.58]}).kutu(1.05,.9,.07,'#3f8790',{p:[-2.03,3.9,-3.58]}).kutu(.07,.25,.06,R.hardal,{p:[-2.72,3.7,-3.52]}).kutu(.07,.25,.06,R.hardal,{p:[-2.48,3.7,-3.52]});
  k.kutu(.7,.06,.45,R.ahsap,{p:[.9,1.58,-3.4],r:[0,.2,0]}).top(.13,R.mercan,{p:[.8,1.7,-3.4]}).top(.12,R.mercan,{p:[1.05,1.7,-3.3]});
  // buzdolabı
  k.golge(2.3,-3,.8,.9,'#a7604c',.05).kutu(1.25,3.2,1.2,'#f2a7a0',{p:[2.35,1.62,-3.5]}).kutu(1.28,.06,1.22,'#c9746e',{p:[2.35,2.25,-3.48]}).kutu(.08,.7,.1,R.kagit,{p:[1.87,1.6,-2.85]}).kutu(.08,.4,.1,R.kagit,{p:[1.87,2.6,-2.85]}).kutu(.25,.3,.03,R.hardal,{p:[2.5,2.65,-2.88],r:[0,0,.1],nl:1}).kutu(.3,.22,.03,R.nane,{p:[2.55,1.75,-2.88],r:[0,0,-.1],nl:1}).kutu(.7,.4,.6,R.ahsap,{p:[2.4,3.42,-3.55]});
  kapi(k,3.65,R.mercan);pencere(k,.2);
  // masa ve sandalyeler
  k.golge(-1.7,1.6,1.9,1.4,'#a7604c',.05).sil(1.25,1.25,.14,R.ahsap,{p:[-1.8,1.35,1.5],n:20}).sil(1.0,1.0,.03,R.kagit,{p:[-1.8,1.44,1.5],n:20,nl:1}).sil(.12,.2,1.3,R.koyuahsap,{p:[-1.8,.68,1.5],n:8}).sil(.6,.65,.1,R.koyuahsap,{p:[-1.8,.08,1.5],n:12});
  [[-1.8,3.05,Math.PI],[-.3,1.9,-Math.PI/2-.2],[-3.3,1.4,Math.PI/2]].forEach(([x,z,a])=>{const s=Math.sin(a),c=Math.cos(a);k.sil(.4,.36,.12,R.mercan,{p:[x,.85,z],n:12}).kutu(.75,.8,.1,R.koyuahsap,{p:[x-s*.36,1.35,z-c*.36],r:[0,a,0]});[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]].forEach(([p,q])=>k.sil(.05,.05,.8,R.koyuahsap,{p:[x+p,.4,z+q],n:5}));});
  k.sil(.4,.25,.2,R.petrol,{p:[-1.8,1.56,1.4],n:14}).top(.15,R.mercan,{p:[-1.9,1.72,1.4]}).top(.15,R.hardal,{p:[-1.68,1.72,1.48]}).top(.14,R.yesil,{p:[-1.78,1.76,1.27]}).sil(.13,.1,.22,R.kagit,{p:[-1.15,1.57,1.8]}).sil(.13,.1,.22,R.kagit,{p:[-2.4,1.57,1.9]});
  k.sil(.45,.35,.75,R.hardal,{p:[3.6,.4,-.2]}).top(.5,R.yesil,{p:[3.6,1.05,-.2],s:[1,.8,1]}).top(.09,R.mercan,{p:[3.75,1.2,.2]}).top(.09,R.mercan,{p:[3.9,.95,.1]});
  P('sarkit',q=>{for(const x of [-2.4,-1.2])q.sil(.02,.02,1.4,R.murekkep,{p:[x,4.6,1.5],n:4}).koni(.42,.45,R.hardal,{p:[x,3.8,1.5]}).top(.15,'#ffe9a8',{p:[x,3.6,1.5],e:1});q.kutu(3.3,.08,.08,R.koyu,{p:[-2.65,5.3,1.5]});});
  P('baharat',q=>{q.kutu(1.5,.1,.35,R.ahsap,{p:[1,3.2,-4]});for(let i=0;i<5;i++)q.sil(.1,.1,.28,[R.mercan,R.hardal,R.yesil,R.pembe,R.erik][i],{p:[.42+i*.29,3.4,-4],n:8}).sil(.105,.105,.07,R.kagit,{p:[.42+i*.29,3.57,-4],n:8});q.kutu(1.2,.05,.05,R.koyu,{p:[1,2.95,-4]});[.6,1,1.4].forEach((x,i)=>q.sil(.17,.17,.05,[R.gri,R.kiremit,R.gri][i],{p:[x,2.62,-3.98],r:[Math.PI/2,0,0],n:12}).kutu(.05,.2,.04,R.murekkep,{p:[x,2.85,-3.98]}));});
  return {bas:[3.5,-2.6],engel:[[-4.3,1.6,-4.3,-2.85],[1.65,3,-4.3,-2.85],[-3.05,-.55,.25,2.75],[-2.2,-1.4,2.7,3.4],[-.65,0,1.5,2.25],[-3.7,-2.9,1,1.8],[3.1,4.2,-.7,.35]],
    pin:[{id:'ocak',ad:'Yemek yap',p:[-.3,.55,-2.6],d:[-.3,-2.2]},{id:'bulasik',ad:'Bulaşık',p:[-2.9,2.6,-3.4],d:[-2.7,-2.2]},{id:'dolap',ad:'Dolap',p:[2.35,3.6,-3.3],d:[2.3,-2.2]},{id:'salon',ad:'Salon',p:[3.65,3.2,-3.9],d:[3.5,-3.1],kapi:1}]};
}
function salon(k,P,S,M){
  kabuk(k,'#b5657a','#a3586e');
  for(let i=0;i<8;i++)k.kutu(8.7,.06,1.08,i%2?'#c08050':'#b57547',{p:[.05,.01,-3.85+i*1.1],nl:1,j:.03});
  k.kutu(8.7,1.2,.08,'#8f4a63',{p:[.05,.62,-4.18]}).kutu(.08,1.2,8.5,'#82435a',{p:[-4.18,.62,.05]}).kutu(8.7,.1,.14,R.kagit,{p:[.05,1.25,-4.15]}).kutu(.14,.1,8.5,R.kagit,{p:[-4.15,1.25,.05]});
  k.sil(2.35,2.4,.07,R.petrol,{p:[-.3,.07,1],n:24}).sil(1.95,1.95,.08,R.pembe,{p:[-.3,.12,1],n:24,nl:1,j:.03}).sil(1.5,1.5,.08,R.petrol,{p:[-.3,.17,1],n:24,nl:1,j:.03}).sil(.6,.6,.08,R.hardal,{p:[-.3,.22,1],n:16,nl:1,j:.03});
  // televizyon
  k.golge(-.2,-3,1.5,.8,'#8e5a3a',.05).kutu(2.5,.8,.9,R.koyuahsap,{p:[-.2,.45,-3.6]}).kutu(.9,.5,.06,R.ahsap,{p:[-.75,.45,-3.13]}).kutu(.9,.5,.06,R.ahsap,{p:[.35,.45,-3.13]}).kutu(1.9,1.35,.7,R.hardal,{p:[-.2,1.6,-3.65]}).kutu(1.35,1.05,.08,R.murekkep,{p:[-.38,1.62,-3.28]}).sil(.09,.09,.08,R.murekkep,{p:[.56,1.9,-3.28],r:[Math.PI/2,0,0]}).sil(.09,.09,.08,R.murekkep,{p:[.56,1.6,-3.28],r:[Math.PI/2,0,0]}).sil(.025,.025,.9,R.murekkep,{p:[-.45,2.65,-3.7],r:[0,0,.4],n:4}).sil(.025,.025,.9,R.murekkep,{p:[.05,2.65,-3.7],r:[0,0,-.4],n:4});
  // kitaplık
  k.golge(-2.9,-3.1,1,.7,'#8e5a3a',.05).kutu(1.9,3.7,.8,R.koyuahsap,{p:[-3.05,1.87,-3.75]});for(let j=0;j<4;j++){k.kutu(1.65,.72,.1,'#5c3527',{p:[-3.05,.6+j*.86,-3.36],nl:1});for(let i=0;i<8;i++)if((i*3+j)%7)k.kutu(.15,.5+((i+j)%3)*.07,.3,[R.mercan,R.hardal,R.nane,R.mavi,R.pembe,R.erik][(i*2+j)%6],{p:[-3.72+i*.19,.55+j*.86,-3.3],nl:1});}
  kapi(k,1.75,R.petrol);kapi(k,3.45,R.erik);
  k.kutu(.7,.25,.05,R.kagit,{p:[1.75,3.3,-4.1]}).kutu(.7,.25,.05,R.kagit,{p:[3.45,3.3,-4.1]});
  pencere(k,-.9);
  // koltuk
  k.golge(-3.1,1.9,1.3,1.9,'#8e5a3a',.05).kutu(1.5,.65,3,R.hardal,{p:[-3.2,.5,2]}).kutu(.5,1.5,3.1,R.hardal,{p:[-3.85,.95,2]}).kutu(1.5,1,.45,'#dd9c36',{p:[-3.2,.7,.4]}).kutu(1.5,1,.45,'#dd9c36',{p:[-3.2,.7,3.6]}).kutu(1.1,.25,1.35,'#f7c76a',{p:[-3.05,.92,1.32]}).kutu(1.1,.25,1.35,'#f7c76a',{p:[-3.05,.92,2.7]}).kutu(.25,.6,.6,R.mercan,{p:[-3.4,1.3,1.1],r:[0,.2,-.25]}).kutu(.25,.6,.6,R.petrol,{p:[-3.4,1.3,2.9],r:[.1,-.2,-.25]});
  // sehpa
  k.sil(.75,.75,.1,R.ahsap,{p:[-.3,.75,1],n:18}).sil(.06,.06,.6,R.koyuahsap,{p:[-.7,.45,.8],n:5}).sil(.06,.06,.6,R.koyuahsap,{p:[.1,.45,.8],n:5}).sil(.06,.06,.6,R.koyuahsap,{p:[-.3,.45,1.45],n:5}).sil(.32,.28,.04,R.kagit,{p:[-.3,.83,1],n:14}).sil(.09,.06,.18,'#d9603f',{p:[-.42,.94,1]}).sil(.09,.06,.18,'#d9603f',{p:[-.15,.94,1.05]}).kutu(.45,.05,.3,R.erik,{p:[.15,.83,.65],r:[0,.4,0]});
  // Nermin Teyze'nin köşesi
  k.golge(2.9,.3,1.1,1,'#8e5a3a',.05).kutu(1.3,.6,1.3,R.petrol,{p:[2.9,.45,.3]}).kutu(1.7,1.75,.4,R.petrol,{p:[2.9,1.1,-.42]}).kutu(.32,.95,1.35,'#3f8790',{p:[2.12,.6,.25]}).kutu(.32,.72,1.35,'#3f8790',{p:[3.68,.5,.25]});
  k.sil(.3,.35,.1,R.koyu,{p:[4,.08,-1.3]}).sil(.05,.05,3,R.koyu,{p:[4,1.6,-1.3],n:5}).koni(.55,.6,R.hardal,{p:[4,3.2,-1.3]}).top(.17,'#ffe9a8',{p:[4,2.95,-1.3],e:1});
  k.sil(.4,.32,.4,R.ahsap,{p:[1.45,.22,-.3]}).top(.2,R.mercan,{p:[1.35,.48,-.3]}).top(.18,R.nane,{p:[1.6,.46,-.25]});
  const nt=new THREE.Group();nt.position.set(2.9,.7,.3);nt.rotation.y=.12;S.add(nt);
  nt.add(new Kit(.05).sil(.34,.52,.95,R.mercan,{p:[0,.45,0]}).kutu(.8,.3,.7,R.mercan,{p:[0,.12,.35]}).kutu(.8,.65,.2,R.mercan,{p:[0,-.2,.72]}).kutu(.24,.14,.35,R.koyu,{p:[-.2,-.58,.85]}).kutu(.24,.14,.35,R.koyu,{p:[.2,-.58,.85]}).simit(.3,.1,R.kagit,{p:[0,.88,0],r:[1.5,0,0]}).kutu(.45,.5,.05,R.nane,{p:[0,.4,.72],r:[-.5,0,0]}).mesh(M));
  const nk=new Kit(.04).top(.4,'#f0b58c',{s:[1,.97,.95]}).top(.44,'#f1ece2',{p:[0,.12,-.08],s:[1.03,.92,.95]}).top(.21,'#f1ece2',{p:[0,.52,-.15]}).simit(.12,.025,R.murekkep,{p:[-.15,0,.38]}).simit(.12,.025,R.murekkep,{p:[.15,0,.38]}).top(.04,R.murekkep,{p:[-.15,0,.38],nl:1}).top(.04,R.murekkep,{p:[.15,0,.38],nl:1}).top(.07,R.pembe,{p:[-.25,-.12,.32],nl:1}).top(.07,R.pembe,{p:[.25,-.12,.32],nl:1}).kutu(.16,.04,.04,R.mercan,{p:[0,-.18,.37],nl:1}).mesh(M);nk.position.y=1.3;nt.add(nk);
  const el=[-1,1].map(s=>{const G=new Kit(.03).sil(.1,.12,.5,R.mercan,{p:[s*-.06,0,.2],r:[1.4,0,s*.2],n:7}).top(.1,'#f0b58c',{p:[s*-.12,.04,.48]}).sil(.02,.02,.55,R.hardal,{p:[s*-.05,.12,.55],r:[0,0,s*.9],n:4}).mesh(M);G.position.set(s*.38,.55,.05);nt.add(G);return G;});
  const tv=[R.nane,R.mercan,R.mavi].map((c,i)=>{const m=new Kit(.01).kutu(1.2,.9,.05,c,{p:[-.38,1.62,-3.22],e:1,nl:1}).top(.2,R.kagit,{p:[-.6+i*.2,1.62,-3.18],s:[1,1,.1],e:1,nl:1}).kutu(.9,.12,.03,R.murekkep,{p:[-.38,1.3,-3.17],e:1,nl:1}).mesh(M);S.add(m);return m;});
  P('tablo',q=>q.kutu(1.5,1.1,.08,R.hardal,{p:[-.2,3.7,-4.14]}).kutu(1.3,.9,.08,'#5b9fb5',{p:[-.2,3.7,-4.11],nl:1}).kutu(1.3,.3,.08,R.petrol,{p:[-.2,3.4,-4.09],nl:1}).koni(.3,.4,R.kagit,{p:[-.3,3.7,-4.05],n:4,s:[1,1,.2],nl:1}).top(.12,R.hardal,{p:[.2,3.95,-4.06],s:[1,1,.2],nl:1}));
  P('cicek',q=>{q.golge(3.6,3.3,.6,.55,'#8e5a3a',.05).sil(.42,.32,.7,R.kagit,{p:[3.6,.38,3.3]});for(let i=0;i<8;i++){const a=i*.8;q.sil(.03,.04,1.1+(i%3)*.25,R.yesil,{p:[3.6+Math.cos(a)*.2,1.2,3.3+Math.sin(a)*.2],r:[Math.sin(a)*.3,0,-Math.cos(a)*.3],n:4}).top(.3,i%2?R.yesil:'#4b8660',{p:[3.6+Math.cos(a)*.42,1.65+(i%3)*.25,3.3+Math.sin(a)*.42],s:[1,.35,.8],r:[0,a,.3]});}});
  return {bas:[3.3,-2.8],engel:[[-4.3,-2.05,-4.3,-3.2],[-1.5,1.1,-4.3,-3.05],[-4.3,-2.35,.1,3.9],[-1.1,.5,.2,1.8],[1.95,3.9,-.7,1.3],[3.6,4.3,-1.6,-1],[1.05,1.85,-.7,.1],[3.1,4.2,2.8,3.9]],
    pin:[{id:'tv',ad:'Televizyon',p:[-.2,3,-3.5],d:[-.2,-2.3]},{id:'kitap',ad:'Ders çalış',p:[-3.05,4.05,-3.5],d:[-2.9,-2.5]},{id:'teyze',ad:'Nermin Teyze',p:[3.1,-.1,2.1],d:[2.6,1.9]},{id:'mutfak',ad:'Mutfak',p:[1.75,3.4,-3.9],d:[1.75,-3.1],kapi:1},{id:'oda',ad:'Odam',p:[3.45,3.4,-3.9],d:[3.45,-3.1],kapi:1}],
    kare(t){nk.rotation.x=.12+Math.sin(t*1.1)*.06;nk.rotation.z=Math.sin(t*.6)*.05;el.forEach((e,i)=>e.rotation.x=Math.sin(t*7+i*Math.PI)*.12);tv.forEach((m,i)=>m.visible=Math.floor(t*.6)%3===i);}};
}
export function evKur(ad){
  const S=new THREE.Scene(),gok=gokyuzu('#2b2150','#5a3b7a','#e07a63',{yildiz:1,ay:1});S.add(gok);
  const M=malzemeler({gunes:[.35,.85,.62],golge:'#4a3272',golgeGuc:.52,sis:'#7d4d80',sisBas:9,sisSon:42,isiklar:ad==='mutfak'?[{p:[-1.8,3.6,1.5],c:'#5c3a12',r:6},{p:[-.3,2.6,-2.6],c:'#5a3010',r:3.5}]:[{p:[3.6,2.9,-.4],c:'#704412',r:6},{p:[-.3,1.8,-2.2],c:'#1d5552',r:3.4}]});
  const k=new Kit(.06),sus={};binaKur(k);
  const b=(ad==='mutfak'?mutfak:salon)(k,(id,f)=>{const q=new Kit(.05);f(q);const m=q.mesh(M);m.visible=false;S.add(m);sus[id]=m;},S,M);S.add(k.mesh(M));
  // yürüyen karakter (yüzü +z)
  const ben=new THREE.Group(),gv=new Kit(.04).sil(.34,.46,.85,R.hardal,{p:[0,1.05,0]}).simit(.3,.1,'#d9962f',{p:[0,1.46,0],r:[1.5,0,0]}).kutu(.42,.22,.05,'#d9962f',{p:[0,.88,.42]}).mesh(M);ben.add(gv);
  const kf=new Kit(.04).top(.44,'#f0b58c',{s:[1,.96,.95]}).top(.48,R.murekkep,{p:[0,.11,-.09],s:[1.02,.93,.95]}).koni(.14,.32,R.murekkep,{p:[.1,.55,0],r:[0,0,-.5]}).top(.055,R.murekkep,{p:[-.15,-.02,.41],nl:1}).top(.055,R.murekkep,{p:[.15,-.02,.41],nl:1}).top(.07,R.pembe,{p:[-.26,-.13,.34],nl:1}).top(.07,R.pembe,{p:[.26,-.13,.34],nl:1}).kutu(.13,.035,.04,R.mercan,{p:[0,-.17,.4],nl:1})
    .simit(.51,.06,R.mercan,{p:[0,.05,0],yay:Math.PI}).sil(.17,.17,.15,R.mercan,{p:[.49,.02,0],r:[0,0,Math.PI/2]}).sil(.17,.17,.15,R.mercan,{p:[-.49,.02,0],r:[0,0,Math.PI/2]}).mesh(M);kf.position.y=1.92;ben.add(kf);
  const uz=(s,y,f)=>{const q=new Kit(.03);f(q);const m=q.mesh(M);m.position.set(s,y,0);ben.add(m);return m;};
  const bc=[-1,1].map(s=>uz(s*.2,.66,q=>q.kutu(.26,.55,.28,'#4a5f9a',{p:[0,-.28,0]}).kutu(.28,.16,.42,R.mercan,{p:[0,-.57,.06]})));
  const kl=[-1,1].map(s=>uz(s*.42,1.35,q=>q.sil(.11,.13,.6,R.hardal,{p:[s*.05,-.27,0],r:[0,0,s*.16],n:7}).top(.12,'#f0b58c',{p:[s*.1,-.6,0]})));
  ben.add(new Kit(.03).golge(0,0,.5,.45,'#6b3b3f',.035).mesh(M));S.add(ben);
  const kd=kediModel(M);kd.kedi.scale.setScalar(.9);S.add(kd.kedi);
  const dolu=[];for(let z=0;z<N;z++)for(let x=0;x<N;x++){const X=ko(x),Z=ko(z);dolu.push(X<-3.6||Z<-3.3||X>3.9||Z>3.9||b.engel.some(([a,c,d,e])=>X>a-.22&&X<c+.22&&Z>d-.22&&Z<e+.22));}
  const serbest=(x,z)=>{let i=-1,m=1e9;dolu.forEach((d,j)=>{if(d)return;const q=(ko(j%N)-x)**2+(ko((j/N)|0)-z)**2;if(q<m){m=q;i=j;}});return i;};
  const rota=(a,h)=>{const o=Array(N*N).fill(-2),q=[a];o[a]=-1;while(q.length){const c=q.shift();if(c===h)break;const x=c%N,z=(c/N)|0;for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x+i,Z=z+j,n=X+Z*N;if(X<0||Z<0||X>=N||Z>=N||dolu[n]||o[n]!==-2||(i&&j&&(dolu[x+Z*N]||dolu[X+z*N])))continue;o[n]=c;q.push(n);}}if(o[h]===-2)return [];const r=[];for(let c=h;c>=0;c=o[c])r.unshift([ko(c%N),ko((c/N)|0)]);return r;};
  {const a=serbest(...b.bas),ulas=dolu.map((d,i)=>!d&&(i===a||rota(a,i).length>0));ulas.forEach((u,i)=>{if(!u)dolu[i]=true;});} // kapalı köşeler hedef olamaz
  let yol=[],var_=null,faz=0,hiz=0;const kon=(x,z)=>{const i=serbest(x,z);ben.position.set(ko(i%N),0,ko((i/N)|0));};kon(...b.bas);
  return {S,gok,ben,pin:b.pin,dolu,serbest,rota,
    gir(nereden){const p=b.pin.find(x=>x.id===nereden)||b.pin.find(x=>x.kapi);kon(p.d[0],p.d[1]+.5);ben.rotation.y=.2;yol=[];var_=null;kd.kedi.position.set(ben.position.x-.7,0,ben.position.z+.6);},
    git(x,z,f){const a=serbest(ben.position.x,ben.position.z),h=serbest(x,z);yol=rota(a,h);if(yol.length>1)yol.shift();var_=f||null;if(!yol.length&&f){var_=null;f();}},
    guncelle(g){for(const i in sus)sus[i].visible=!!g[i];kd.kedi.visible=g.kedi>0;kd.tasma.visible=g.kedi>1;kd.sapka.visible=g.kedi>2;},
    get yuruyor(){return yol.length>0;},
    kare(t,dt,mir){b.kare&&b.kare(t);const p=ben.position;let git=0;
      if(yol.length){const [x,z]=yol[0],dx=x-p.x,dz=z-p.z,u=Math.hypot(dx,dz),s=3.4*dt;if(u<=s){p.x=x;p.z=z;yol.shift();if(!yol.length&&var_){const f=var_;var_=null;f();}}else{p.x+=dx/u*s;p.z+=dz/u*s;}
        if(u>.01){let a=Math.atan2(dx,dz)-ben.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));ben.rotation.y+=a*Math.min(1,dt*12);}git=1;}
      hiz+=(git-hiz)*Math.min(1,dt*10);faz+=dt*11*hiz;const s=Math.sin(faz)*hiz;bc[0].rotation.x=s*.7;bc[1].rotation.x=-s*.7;kl[0].rotation.x=-s*.6;kl[1].rotation.x=s*.6;gv.position.y=Math.abs(Math.cos(faz))*.05*hiz;kf.position.y=1.92+gv.position.y+Math.sin(t*2)*.012;kf.rotation.z=Math.sin(t*.9)*.05;
      if(kd.kedi.visible){const q=kd.kedi.position,dx=p.x-q.x,dz=p.z-q.z,u=Math.hypot(dx,dz);if(u>1.15){q.x+=dx/u*Math.min(u-1.1,2.9*dt);q.z+=dz/u*Math.min(u-1.1,2.9*dt);kd.kedi.rotation.y=Math.atan2(dx,dz);q.y=Math.abs(Math.sin(t*11))*.09;}else q.y=0;kd.kkafa.rotation.z=mir?Math.sin(t*18)*.09:0;kd.kuyruk.rotation.y=Math.sin(t*2)*.5;}}
  };
}
