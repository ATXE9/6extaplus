// Ev içinde yürüyen karakter: yol bulma, animasyon, peşinden gelen kedi
import {THREE,Kit,R} from './cizim.js';
const N=17,AD=.5,ko=i=>i*AD-4;
export function yuruyucu(S,M,{bas,engel},kd,taban=0){
  // yürüyen karakter (yüzü +z)
  const ben=new THREE.Group(),gv=new Kit(.04).sil(.34,.46,.85,R.hardal,{p:[0,1.05,0]}).simit(.3,.1,'#d9962f',{p:[0,1.46,0],r:[1.5,0,0]}).kutu(.42,.22,.05,'#d9962f',{p:[0,.88,.42]}).mesh(M);ben.add(gv);
  const kf=new Kit(.04).top(.44,'#f0b58c',{s:[1,.96,.95]}).top(.48,R.murekkep,{p:[0,.11,-.09],s:[1.02,.93,.95]}).koni(.14,.32,R.murekkep,{p:[.1,.55,0],r:[0,0,-.5]}).top(.055,R.murekkep,{p:[-.15,-.02,.41],nl:1}).top(.055,R.murekkep,{p:[.15,-.02,.41],nl:1}).top(.07,R.pembe,{p:[-.26,-.13,.34],nl:1}).top(.07,R.pembe,{p:[.26,-.13,.34],nl:1}).kutu(.13,.035,.04,R.mercan,{p:[0,-.17,.4],nl:1})
    .simit(.51,.06,R.mercan,{p:[0,.05,0],yay:Math.PI}).sil(.17,.17,.15,R.mercan,{p:[.49,.02,0],r:[0,0,Math.PI/2]}).sil(.17,.17,.15,R.mercan,{p:[-.49,.02,0],r:[0,0,Math.PI/2]}).mesh(M);kf.position.y=1.92;ben.add(kf);
  const uz=(s,y,f)=>{const q=new Kit(.03);f(q);const m=q.mesh(M);m.position.set(s,y,0);ben.add(m);return m;};
  const bc=[-1,1].map(s=>uz(s*.2,.66,q=>q.kutu(.26,.55,.28,'#4a5f9a',{p:[0,-.28,0]}).kutu(.28,.16,.42,R.mercan,{p:[0,-.57,.06]})));
  const kl=[-1,1].map(s=>uz(s*.42,1.35,q=>q.sil(.11,.13,.6,R.hardal,{p:[s*.05,-.27,0],r:[0,0,s*.16],n:7}).top(.12,'#f0b58c',{p:[s*.1,-.6,0]})));
  ben.add(new Kit(.03).golge(0,0,.5,.45,'#6b3b3f',.035).mesh(M));S.add(ben);
  let dolu=[];
  const serbest=(x,z)=>{let i=-1,m=1e9;dolu.forEach((d,j)=>{if(d)return;const q=(ko(j%N)-x)**2+(ko((j/N)|0)-z)**2;if(q<m){m=q;i=j;}});return i;};
  const rota=(a,h)=>{const o=Array(N*N).fill(-2),q=[a];o[a]=-1;while(q.length){const c=q.shift();if(c===h)break;const x=c%N,z=(c/N)|0;for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const X=x+i,Z=z+j,n=X+Z*N;if(X<0||Z<0||X>=N||Z>=N||dolu[n]||o[n]!==-2||(i&&j&&(dolu[x+Z*N]||dolu[X+z*N])))continue;o[n]=c;q.push(n);}}if(o[h]===-2)return [];const r=[];for(let c=h;c>=0;c=o[c])r.unshift([ko(c%N),ko((c/N)|0)]);return r;};
  let yol=[],var_=null,faz=0,hiz=0;
  const kon=(x,z)=>{const i=serbest(x,z);ben.position.set(ko(i%N),taban,ko((i/N)|0));};
  // engeller değişince ızgara yenilenir; kapalı köşeler hedef olamaz
  const engelle=E=>{dolu=[];for(let z=0;z<N;z++)for(let x=0;x<N;x++){const X=ko(x),Z=ko(z);dolu.push(X<-3.6||Z<-3.3||X>3.9||Z>3.9||E.some(([a,c,d,e])=>X>a-.22&&X<c+.22&&Z>d-.22&&Z<e+.22));}
    const a=serbest(...bas),u=dolu.map((d,i)=>!d&&(i===a||rota(a,i).length>0));dolu=u.map(v=>!v);};
  engelle(engel);kon(...bas);
  return {ben,serbest,rota,engelle,get dolu(){return dolu;},get yuruyor(){return yol.length>0;},dur(){yol=[];var_=null;},
    kon(x,z){kon(x,z);ben.rotation.y=.2;yol=[];var_=null;},
    git(x,z,f){const a=serbest(ben.position.x,ben.position.z),h=serbest(x,z);yol=rota(a,h);if(yol.length>1)yol.shift();var_=f||null;if(!yol.length&&f){var_=null;f();}},
    kare(t,dt,mir){const p=ben.position;let git=0;
      if(yol.length){const [x,z]=yol[0],dx=x-p.x,dz=z-p.z,u=Math.hypot(dx,dz),s=3.4*dt;if(u<=s){p.x=x;p.z=z;yol.shift();if(!yol.length&&var_){const f=var_;var_=null;f();}}else{p.x+=dx/u*s;p.z+=dz/u*s;}
        if(u>.01){let a=Math.atan2(dx,dz)-ben.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));ben.rotation.y+=a*Math.min(1,dt*12);}git=1;}
      hiz+=(git-hiz)*Math.min(1,dt*10);faz+=dt*11*hiz;const s=Math.sin(faz)*hiz;bc[0].rotation.x=s*.7;bc[1].rotation.x=-s*.7;kl[0].rotation.x=-s*.6;kl[1].rotation.x=s*.6;gv.position.y=Math.abs(Math.cos(faz))*.05*hiz;kf.position.y=1.92+gv.position.y+Math.sin(t*2)*.012;kf.rotation.z=Math.sin(t*.9)*.05;
      if(kd.kedi.visible){const q=kd.kedi.position,dx=p.x-q.x,dz=p.z-q.z,u=Math.hypot(dx,dz);if(u>1.15){const v=Math.min(u-1.1,2.9*dt);q.x+=dx/u*v;q.z+=dz/u*v;kd.kedi.rotation.y=Math.atan2(dx,dz);q.y=taban+Math.abs(Math.sin(t*11))*.09;}else q.y=taban;kd.kkafa.rotation.z=mir?Math.sin(t*18)*.09:0;kd.kuyruk.rotation.y=Math.sin(t*2)*.5;}}
  };
}
