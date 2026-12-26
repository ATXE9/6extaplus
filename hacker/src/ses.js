// Bütün sesler kodla üretilir, dosya yok
let c,ana,acik=true,muz,adim=0;
const AK=[[45,52,57,60,64],[41,48,57,60,65],[48,55,60,64,67],[43,50,59,62,67]];
const hz=m=>440*2**((m-69)/12);
function nota(f,t,d,tip='triangle',v=.1,kes=2400){const o=c.createOscillator(),g=c.createGain(),b=c.createBiquadFilter();b.frequency.value=kes;o.type=tip;o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(b).connect(g).connect(ana);o.start(t);o.stop(t+d+.05);}
export const ses={
  baslat(){if(!c){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;c=new A();ana=c.createGain();ana.gain.value=acik?.7:0;ana.connect(c.destination);
      let son=c.currentTime+.1;muz=setInterval(()=>{if(c.state!=='running'||!acik){son=Math.max(son,c.currentTime+.1);return;}
        while(son<c.currentTime+.5){const k=AK[(adim>>3)%4],s=adim%8;if(s===0)nota(hz(k[0]-12),son,2.2,'sine',.16,500);
          if([0,3,5,6].includes(s))nota(hz(k[1+((adim*5+(adim>>4))%4)]),son,1,'triangle',ses.gerilim?.05:.035,1400);
          if(ses.gerilim&&s%2===0)nota(hz(k[0]),son,.16,'square',.025,500);son+=ses.gerilim?.22:.34;adim++;}},120);}
    if(c.state==='suspended')c.resume();},
  gerilim:false,
  ayar(a){acik=a;if(ana)ana.gain.value=a?.7:0;},
  duraklat(d){if(c)d?c.suspend():c.resume();},
  cal(n){if(!c||!acik||c.state!=='running')return;const t=c.currentTime,N=(l,d=.08,tip,v)=>l.forEach((m,i)=>nota(hz(m),t+i*d,.22,tip,v));
    ({tik:()=>nota(900+Math.random()*300,t,.05,'square',.04),adim:()=>N([64,71],.06),iyi:()=>N([67,72,76],.07),hata:()=>N([50,44],.11,'sawtooth',.08),
      para:()=>N([76,83,88],.06,'square',.05),alarm:()=>N([69,63,69,63],.14,'square',.07),yakala:()=>N([55,49,43,37],.09,'sawtooth',.1),
      kazan:()=>N([60,64,67,72,76,79],.09),mir:()=>{for(let i=0;i<9;i++)nota(52+i%2*6,t+i*.09,.1,'sawtooth',.12,260);},
      p:()=>{}}[n]||(()=>{}))();},
  pad(i){if(c&&acik)nota(hz([60,62,64,67,69,72,74,76,79][i]),c.currentTime,.35,'triangle',.14);}
};
