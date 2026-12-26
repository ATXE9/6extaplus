// Dört mini oyun. Her biri: (kutu, zorluk, güç, bitti, hata) -> {kare?, coz}
import {ses} from './ses.js';
import {EK} from './bulmaca2.js';
const el=(e,c,h='')=>{const d=document.createElement(e);d.className=c;d.innerHTML=h;return d;},ras=n=>Math.floor(Math.random()*n);
const SEKIL=[['#e8604c','<circle cx="20" cy="20" r="13"/>'],['#f2b544','<path d="M20 5 35 33 5 32Z"/>'],['#5b9fd0','<path d="M7 8 33 7 32 33 8 32Z"/>'],['#5f9e62','<path d="M20 4 34 20 20 36 6 20Z"/>'],['#9a72c9','<path d="M20 4l4 11 12 1-9 8 3 12-10-7-10 7 3-12-9-8 12-1Z"/>'],['#f2a7a0','<path d="M14 5h12v9h9v12h-9v9H14v-9H5V14h9Z"/>']];
const sek=i=>`<svg viewBox="0 0 40 40" fill="${SEKIL[i][0]}" stroke="#241a35" stroke-width="2.6" stroke-linejoin="round">${SEKIL[i][1]}</svg>`;

export const BULMACA={
 sifre:{ad:'Şifreyi kır',not:'Şekilleri diz. <b class="y">✓</b> yeri doğru, <b class="s">⇄</b> var ama yeri yanlış, <b class="k">✕</b> hiç yok.',
  kur(K,z,g,bitti,hata){
   const uz=z<4?3:4,cs=z<3?4:z<8?5:6,hak=5+(g.sozluk>1?1:0)+(g.sozluk>2?1:0);let kod,sira,gir;
   const liste=el('div','sf-liste'),tus=el('div','sf-tus');K.append(liste,tus);
   const satir=(d,s)=>{const r=el('div','sf-satir');for(let i=0;i<uz;i++)r.append(el('div','sf-goz '+(s?s[i]:''),(d[i]!=null?sek(d[i]):(s?'':''))+(s?`<i>${{y:'✓',s:'⇄',k:'✕'}[s[i]]}</i>`:'')));return r;};
   const ciz=()=>{liste.innerHTML='';sira.forEach(x=>liste.append(satir(x.d,x.s)));const a=satir(gir);a.classList.add('aktif');liste.append(a);liste.append(el('small','',`${hak-sira.length} deneme kaldı`));};
   const yeni=()=>{const H=[...Array(cs).keys()].sort(()=>Math.random()-.5);kod=H.slice(0,uz);sira=[];gir=[];ciz();if(g.sozluk>0){gir=[kod[0]];ciz();}};
   const dene=()=>{const s=gir.map((x,i)=>kod[i]===x?'y':kod.includes(x)?'s':'k');sira.push({d:gir,s});gir=[];
     if(s.every(x=>x==='y')){ciz();liste.lastChild.remove();return bitti();}
     ses.cal('hata');if(sira.length>=hak){hata(12,'Şifre değişti!');yeni();}else ciz();};
   for(let i=0;i<cs;i++){const b=el('button','sf-b',sek(i));b.setAttribute('aria-label','Şekil '+(i+1));b.onclick=()=>{if(gir.length>=uz||gir.includes(i))return;ses.cal('tik');gir.push(i);ciz();if(gir.length===uz)setTimeout(dene,160);};tus.append(b);}
   const s=el('button','sf-b','⌫');s.setAttribute('aria-label','Sil');s.onclick=()=>{if(gir.length<uz)gir.pop();ciz();};tus.append(s);yeni();
   return {coz:()=>bitti()};
  }},
 halka:{ad:'Radarı atlat',not:'İbre <b class="y">yeşil</b> dilime girince dokun.',
  kur(K,z,g,bitti,hata){
   const c=el('canvas','hl');c.width=c.height=560;K.append(c);const x=c.getContext('2d'),say=z<4?3:z<8?4:5;let a=0,yon=1,n=0,hedef,titre=0,parla=0,son=0;
   const gen=Math.max(.34,.78-z*.03),hiz=(1.7+z*.11)*(1-.12*g.kahve);const yeni=()=>{hedef=a+yon*(1.4+Math.random()*3);};yeni();
   const fark=()=>{let d=(a-hedef)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return Math.abs(d);};
   const vur=()=>{if(son)return;if(fark()<gen/2+.05){n++;parla=1;yon*=-1;ses.cal('iyi');if(n>=say){son=1;setTimeout(bitti,250);}else yeni();}else{titre=1;hata(6,'Iskaladın!');}};
   c.addEventListener('pointerdown',e=>{e.preventDefault();vur();});
   const yay=(r,b,s,k,renk)=>{x.beginPath();x.arc(0,0,r,b,s);x.lineWidth=k;x.strokeStyle=renk;x.stroke();};
   return {coz:()=>bitti(),kare(t,dt){a+=yon*hiz*dt*(1+n*.12);titre=Math.max(0,titre-dt*3);parla=Math.max(0,parla-dt*3);const w=Math.sin(Math.floor(t*6)*9)*1.5;
     x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,560,560);x.translate(280+Math.sin(t*70)*titre*9+w,280-w);x.lineCap='butt';
     yay(200,0,7,74,'#241a35');yay(200,0,7,62,titre?'#f2a7a0':'#5b3f78');yay(200,hedef-gen/2-.03,hedef+gen/2+.03,70,'#241a35');yay(200,hedef-gen/2,hedef+gen/2,60,'#8fd0b5');
     x.save();x.rotate(a);x.lineCap='round';x.lineWidth=20;x.strokeStyle='#241a35';x.beginPath();x.moveTo(60,0);x.lineTo(236,0);x.stroke();x.lineWidth=10;x.strokeStyle='#f2b544';x.stroke();x.restore();
     x.beginPath();x.arc(0,0,92+parla*14,0,7);x.fillStyle=parla?'#8fd0b5':'#e8604c';x.fill();x.lineWidth=7;x.strokeStyle='#241a35';x.stroke();
     x.fillStyle='#241a35';x.font='90px "Caveat Brush"';x.textAlign='center';x.textBaseline='middle';x.fillText(`${n}/${say}`,0,6);}};
  }},
 hafiza:{ad:'Işıkları hatırla',not:'Sırayı izle, sonra aynı sırayla dokun.',
  kur(K,z,g,bitti,hata){
   const uz=Math.min(8,3+Math.floor(z/2.4)),kutu=el('div','hf'),du=el('small','','İzle…');K.append(kutu,du);let dizi,i=0,izle=true,bit=false;const P=[],bekle=m=>new Promise(r=>setTimeout(r,m)),hiz=Math.max(260,470-z*14)*(1+.12*g.kahve);
   const goster=async()=>{izle=true;kutu.classList.add('izle');du.textContent='İzle…';await bekle(550);for(const p of dizi){if(bit)return;P[p].classList.add('yan');ses.pad(p);await bekle(hiz);P[p].classList.remove('yan');await bekle(120);}i=0;izle=false;kutu.classList.remove('izle');du.textContent=`Sıra sende: 0/${uz}`;};
   for(let n=0;n<9;n++){const b=el('button','');b.setAttribute('aria-label','Işık '+(n+1));b.onclick=()=>{if(izle||bit)return;b.classList.add('yan');setTimeout(()=>b.classList.remove('yan'),170);
     if(dizi[i]===n){ses.pad(n);i++;du.textContent=`Sıra sende: ${i}/${uz}`;if(i>=uz){izle=true;bit=true;setTimeout(bitti,250);}}else{izle=true;hata(8,'Yanlış ışık!');b.classList.add('yanlis');setTimeout(()=>{b.classList.remove('yanlis');goster();},500);}};P.push(b);kutu.append(b);}
   dizi=[];while(dizi.length<uz){const n=ras(9);if(n!==dizi[dizi.length-1])dizi.push(n);}goster();
   return {coz:()=>bitti(),dizi,kapat(){bit=true;}};
  }},
 akis:{ad:'Boruları bağla',not:'Parçalara dokunup çevir. Mercan rengi akış sağdaki çıkışa ulaşsın.',
  kur(K,z,g,bitti,hata){
   const n=z<7?4:5,D=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]],ters={1:4,2:8,4:1,8:2};let yol;const bas=ras(n),sonY=ras(n);
   const ara=(x,y,v)=>{v.push(x+y*n);if(x===n-1&&y===sonY&&v.length>=n+1){yol=v.slice();return true;}for(const [a,b] of [...D].sort(()=>Math.random()-.5)){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<n&&Y<n&&!v.includes(X+Y*n)&&v.length<n*2+3&&ara(X,Y,v))return true;}v.pop();return false;};ara(0,bas,[]);
   if(!yol){yol=[];for(let y=bas;y!==sonY;y+=Math.sign(sonY-bas))yol.push(y*n);for(let x=0;x<n;x++)yol.push(x+sonY*n);}
   const m=Array.from({length:n*n},()=>Math.random()<.5?3:Math.random()<.75?5:7);
   yol.forEach((h,i)=>{const yb=(a,b)=>{const dx=b%n-a%n,dy=Math.floor(b/n)-Math.floor(a/n);return D.find(d=>d[0]===dx&&d[1]===dy)[2];};m[h]=(i?yb(h,yol[i-1]):8)|(i<yol.length-1?yb(h,yol[i+1]):2);});
   const don=q=>((q<<1)|(q>>3))&15,aci=Array(n*n).fill(0),taban=m.slice();
   m.forEach((_,i)=>{const r=(yol.includes(i)?1:0)+ras(yol.includes(i)?3:4);for(let j=0;j<r;j++){m[i]=don(m[i]);aci[i]+=90;}});
   const G=el('div','ak');G.style.setProperty('--n',n);G.style.setProperty('--b',bas);G.style.setProperty('--s',sonY);G.append(el('i','gir'),el('i','cik'));K.append(G);let bit=false;
   const H=m.map((_,i)=>{const b=el('button','');b.setAttribute('aria-label','Boru '+(i+1));const p=[[1,'M50 50V-4'],[2,'M50 50H104'],[4,'M50 50V104'],[8,'M50 50H-4']].filter(q=>taban[i]&q[0]).map(q=>q[1]).join('');
     b.innerHTML=`<svg viewBox="0 0 100 100" fill="none" stroke-linecap="round"><path d="${p}" stroke="#241a35" stroke-width="38"/><path class="su" d="${p}" stroke-width="24"/></svg>`;b.onclick=()=>{if(bit)return;ses.cal('tik');m[i]=don(m[i]);aci[i]+=90;ciz();};G.append(b);return b;});
   const ciz=()=>{const d=new Set();if(m[bas*n]&8){const q=[bas*n];d.add(q[0]);while(q.length){const h=q.pop(),x=h%n,y=Math.floor(h/n);for(const [a,b,k] of D){const X=x+a,Y=y+b,o=X+Y*n;if((m[h]&k)&&X>=0&&Y>=0&&X<n&&Y<n&&(m[o]&ters[k])&&!d.has(o)){d.add(o);q.push(o);}}}}
     H.forEach((b,i)=>{b.firstChild.style.transform=`rotate(${aci[i]}deg)`;b.classList.toggle('dolu',d.has(i));});const c=n-1+sonY*n;if(d.has(c)&&(m[c]&2)&&!bit){bit=true;setTimeout(bitti,350);}};ciz();
   return {coz:()=>bitti(),yolVar:()=>taban,m,H};
  }},
 ...EK,
};
export {sek};
