// Gündüz: 3D sınıf
import {THREE,Kit,R,malzemeler,gokyuzu} from './cizim.js';
export function okulKur(){
  const S=new THREE.Scene(),gok=gokyuzu('#6fb0cf','#b9ded6','#f8dfa8');S.add(gok);
  const M=malzemeler({gunes:[.4,.85,.6],golge:'#5a5a9c',golgeGuc:.55,sis:'#c7e0cf',sisBas:14,sisSon:55});
  const k=new Kit(.07);
  k.kutu(8.9,24,8.9,'#e0b36a',{p:[0,-12.35,0]}).kutu(9.5,.5,9.5,'#f7ead0',{p:[0,-.55,0]});
  for(let q=0;q<5;q++)for(let i=0;i<3;i++){const y=-3-q*3.6,x=-2.8+i*2.8;k.kutu(2.1,1.9,.2,R.kagit,{p:[x,y,4.45]}).kutu(1.8,1.6,.2,'#5b9fb5',{p:[x,y,4.52]}).kutu(.09,1.6,.1,R.kagit,{p:[x,y,4.65],nl:1}).kutu(.2,1.9,2.1,R.kagit,{p:[4.45,y,x]}).kutu(.2,1.6,1.8,'#4b8aa3',{p:[4.52,y,x]}).kutu(.1,1.6,.09,R.kagit,{p:[4.65,y,x],nl:1});}
  for(let i=0;i<11;i++){const a=i/10;k.koni(.28,.5,[R.mercan,R.hardal,R.petrol][i%3],{p:[-4.3+a*8.6,-1.25-Math.sin(a*Math.PI)*.35,4.75],r:[Math.PI,0,0],n:4});}
  [[-14,-8],[-8,-15],[2,-19],[10,-15],[15,-7],[-16,2],[17,2]].forEach(([x,z],n)=>{k.top(3.4,['#6fae74','#84bd7c','#5f9e78'][n%3],{p:[x,-6-(n%3),z],s:[1,1.15,1]}).sil(.5,.7,14,R.koyuahsap,{p:[x,-14,z]});});
  k.kutu(9,.35,9,'#a8734c',{p:[0,-.18,0]});for(let i=0;i<8;i++)k.kutu(8.7,.06,1.08,i%2?'#d9a86c':'#cf9a5f',{p:[.05,.01,-3.85+i*1.1],nl:1,j:.03});
  k.kutu(9,5.3,.3,'#f0c98a',{p:[0,2.6,-4.35]}).kutu(.3,5.3,8.7,'#e6b877',{p:[-4.35,2.6,0]}).kutu(8.7,1.5,.1,'#7fb0a4',{p:[.05,.75,-4.17]}).kutu(.1,1.5,8.5,'#6fa397',{p:[-4.17,.75,.05]});
  k.kutu(9.3,.22,.55,R.kagit,{p:[0,5.3,-4.35]}).kutu(.55,.22,9,R.kagit,{p:[-4.35,5.3,.1]});
  // tahta
  k.kutu(5,2.5,.16,R.koyuahsap,{p:[.5,3.1,-4.12]}).kutu(4.6,2.1,.1,'#2f6a58',{p:[.5,3.1,-4.02]}).kutu(4.6,.12,.35,R.ahsap,{p:[.5,1.85,-3.95]});
  [[-1.2,3.75,1.3],[-1.3,3.4,1],[-1.05,3.05,1.6],[1.6,3.7,.7],[1.75,2.6,1.2],[-1.3,2.55,.9]].forEach(([x,y,w])=>k.kutu(w,.08,.03,'#f4f0dc',{p:[x+w/2-.2,y,-3.95],nl:1,j:.03}));k.simit(.36,.035,'#f4f0dc',{p:[1.9,3.2,-3.95],nl:1}).kutu(.72,.05,.03,'#f2a7a0',{p:[1.9,3.2,-3.94],nl:1});
  // saat, harita, pencereler
  k.sil(.42,.42,.12,R.kagit,{p:[3.75,4.3,-4.1],r:[Math.PI/2,0,0],n:16}).kutu(.05,.28,.04,R.murekkep,{p:[3.75,4.4,-4.02],nl:1}).kutu(.2,.05,.04,R.mercan,{p:[3.85,4.3,-4.02],nl:1});
  for(const z of [-2.1,1.7])k.kutu(.2,2.3,2.5,R.kagit,{p:[-4.18,3.2,z]}).kutu(.2,1.9,2.1,'#a8dbe0',{p:[-4.12,3.2,z],e:.9}).kutu(.12,1.9,.1,R.kagit,{p:[-3.99,3.2,z]}).kutu(.12,.1,2.1,R.kagit,{p:[-3.99,3.2,z]}).top(.5,'#6fae74',{p:[-4.03,2.7,z+.5],s:[.1,1,1],nl:1});
  // öğretmen masası, dünya küresi, kitaplık
  k.kutu(2,.18,1,R.ahsap,{p:[2.8,1.3,-2.75]}).kutu(1.8,1.2,.8,'#c98852',{p:[2.8,.65,-2.75]}).sil(.05,.2,.3,R.koyuahsap,{p:[3.4,1.5,-2.8]}).top(.32,R.mavi,{p:[3.4,1.92,-2.8]}).top(.18,R.yesil,{p:[3.5,2.02,-2.62],nl:1}).kutu(.5,.12,.65,R.mercan,{p:[2.5,1.46,-2.7]}).kutu(.46,.12,.6,R.nane,{p:[2.52,1.58,-2.7],r:[0,.2,0]}).top(.13,R.mercan,{p:[2.05,1.5,-2.6]});
  const sira=[[-2.3,-.5],[.3,-.5],[2.9,-.5],[-2.3,2.1],[.3,2.1],[2.9,2.1]];
  sira.forEach(([x,z],i)=>{k.golge(x,z+.3,1.05,1.1,'#a9764a',.05).kutu(1.6,.14,.9,R.ahsap,{p:[x,1.15,z]});[[-.65,-.3],[.65,-.3],[-.65,.3],[.65,.3]].forEach(([a,b])=>k.sil(.05,.05,1.1,R.koyu,{p:[x+a,.58,z+b],n:5}));k.kutu(.55,.05,.4,R.kagit,{p:[x-.2,1.25,z],r:[0,.15,0]}).sil(.03,.03,.4,[R.mercan,R.petrol,R.hardal][i%3],{p:[x+.35,1.26,z],r:[Math.PI/2,0,.4],n:5}).kutu(.85,.1,.7,R.petrol,{p:[x,.7,z+1]}).kutu(.85,.8,.1,R.petrol,{p:[x,1.15,z+1.33]});[[-.32,.75],[.32,.75],[-.32,1.25],[.32,1.25]].forEach(([a,b])=>k.sil(.04,.04,.68,R.koyu,{p:[x+a,.35,z+b],n:5}));});
  S.add(k.mesh(M));
  const kisi=(x,z,mont,sac,o={})=>{const G=new THREE.Group();G.position.set(x,o.y??.72,z);
    const g=new Kit(.05).sil(.3,.44,.9,mont,{p:[0,.45,0]}).sil(.11,.13,.6,mont,{p:[-.36,.55,-.3],r:[1.2,0,.1],n:7}).sil(.11,.13,.6,mont,{p:[.36,.55,-.3],r:[1.2,0,-.1],n:7}).top(.12,'#f0b58c',{p:[-.34,.66,-.62]}).top(.12,'#f0b58c',{p:[.34,.66,-.62]});G.add(g.mesh(M));
    const h=new Kit(.05).top(.4,o.ten||'#f0b58c',{s:[1,.96,.95]}).top(.43,sac,{p:[0,.08,.07],s:[1.03,.95,.97]});if(o.at)h.top(.17,sac,{p:[0,.1,.5]}).top(.13,sac,{p:[0,-.15,.58]});if(o.topuz)h.top(.2,sac,{p:[0,.5,.1]});if(o.kulak)h.simit(.46,.055,R.mercan,{p:[0,.05,0],yay:Math.PI}).sil(.15,.15,.14,R.mercan,{p:[.45,.02,0],r:[0,0,Math.PI/2]}).sil(.15,.15,.14,R.mercan,{p:[-.45,.02,0],r:[0,0,Math.PI/2]});
    const H=h.mesh(M);H.position.y=1.25;G.add(H);S.add(G);return {G,H,f:x*2+z};};
  const L=[kisi(.3,1.62+1.45,R.hardal,R.murekkep,{kulak:1}),kisi(-2.3,.5,R.mercan,'#7a4028',{at:1}),kisi(.3,.5,R.nane,'#3d2a4a',{ten:'#c98a62'}),kisi(2.9,.5,R.erik,'#c8763a',{topuz:1}),kisi(-2.3,3.07,R.mavi,'#3d2a4a',{ten:'#d99a70'}),kisi(2.9,3.07,R.pembe,R.murekkep,{at:1,ten:'#c98a62'})];
  // öğretmen: baykuş gözlüklü
  const og=new THREE.Group();og.position.set(-1.9,0,-2.7);S.add(og);
  og.add(new Kit(.05).koni(.75,2,R.petrol,{p:[0,1,0],n:10}).sil(.3,.36,.6,R.petrol,{p:[0,1.6,0]}).simit(.26,.08,R.mercan,{p:[0,1.92,0],r:[1.5,0,0]}).sil(.1,.12,.75,R.petrol,{p:[-.4,1.5,.15],r:[-.6,0,-.3],n:7}).kutu(.45,.55,.1,R.hardal,{p:[-.55,1.3,.45],r:[-.3,0,0]}).mesh(M));
  const kol=new Kit(.04).sil(.1,.12,.8,R.petrol,{p:[0,.35,0],n:7}).top(.11,'#f0b58c',{p:[0,.78,0]}).sil(.025,.025,.9,R.koyuahsap,{p:[0,1.2,0],n:5}).mesh(M);kol.position.set(.32,1.65,.05);og.add(kol);
  const ok=new Kit(.04).top(.42,'#f0b58c',{s:[1,1,.95]}).top(.46,'#b9b2c6',{p:[0,.12,-.08],s:[1.03,.9,.95]}).top(.24,'#b9b2c6',{p:[0,.58,-.05]}).simit(.13,.03,R.murekkep,{p:[-.16,.02,.4]}).simit(.13,.03,R.murekkep,{p:[.16,.02,.4]}).top(.045,R.murekkep,{p:[-.16,.02,.41],nl:1}).top(.045,R.murekkep,{p:[.16,.02,.41],nl:1}).kutu(.18,.04,.04,R.mercan,{p:[0,-.2,.38],nl:1}).mesh(M);ok.position.y=2.3;og.add(ok);
  return {S,gok,kare(t){L.forEach(({H,f,G})=>{H.rotation.x=Math.sin(t*1.3+f)*.09-.06;H.rotation.z=Math.sin(t*.7+f*2)*.08;G.scale.y=1+Math.sin(t*2+f)*.012;});kol.rotation.z=-.7+Math.sin(t*1.6)*.25;ok.rotation.y=Math.sin(t*.8)*.4;og.position.x=-1.9+Math.sin(t*.35)*.25;og.rotation.y=.35+Math.sin(t*.35)*.2;}};
}
