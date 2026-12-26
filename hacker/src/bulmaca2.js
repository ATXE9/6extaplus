// İkinci dalga mini oyunlar: labirent, kelime, lamba, kablo, dalga, dosya eşleme
import {ses} from './ses.js';
const el=(e,c,h='')=>{const d=document.createElement(e);d.className=c;d.innerHTML=h;return d;},ras=n=>Math.floor(Math.random()*n),kar=a=>{for(let i=a.length-1;i>0;i--){const j=ras(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const INK='#241a35';
export const KELIME=[['KEDİ','Klavyenin üstünde uyur'],['BÖREK','Nermin Teyze\'nin tarifi'],['SİMİT','Susamlı halka'],['VAPUR','İskeleden kalkar'],['MARTI','Simidini çalar'],['BALİNA','Holdingin adı'],['BAYKUŞ','Gece gören dostun'],['MODEM','İnternetin kutusu'],['ŞİFRE','Kimseye söylenmez'],['KLAVYE','Tuşlarla dolu'],['PENCERE','Perdenin arkasında'],['KÖSTEBEK','Aramızdaki hain'],['FIRTINA','Rüzgârın kızgını'],['MAHALLE','Herkesin birbirini tanıdığı yer'],['RADYO','Bekçileri kandırır'],['LAMBA','Masanı aydınlatır'],['KUMBARA','Bozuk para yutar'],['APARTMAN','En üst katında oturuyorsun'],['KÜTÜPHANE','Sessiz olunan yer'],['TENEFFÜS','Zil çalınca başlar']];
export const EK={
 labirent:{ad:'Labirentten çık',not:'Parmağını sürükleyip mercan noktayı yeşil çıkışa götür.',
  kur(K,z,g,bitti){
   const n=z<4?7:z<9?9:11,D=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]],m=Array(n*n).fill(0),y=[0],gor=new Set([0]);
   while(y.length){const h=y[y.length-1],x=h%n,s=(h/n)|0,L=D.filter(([a,b])=>x+a>=0&&x+a<n&&s+b>=0&&s+b<n&&!gor.has(h+a+b*n));if(!L.length){y.pop();continue;}const [a,b,p,q]=L[ras(L.length)],o=h+a+b*n;m[h]|=p;m[o]|=q;gor.add(o);y.push(o);}
   const c=el('canvas','lb'),B=594,k=B/n;c.width=c.height=B+12;K.append(c);const x=c.getContext('2d');let ben=0,izi=[0],bit=false;const son=n*n-1;
   const ciz=()=>{x.setTransform(1,0,0,1,6,6);x.fillStyle='#ecd8b0';x.fillRect(-6,-6,B+12,B+12);x.fillStyle='#8fd0b5';x.fillRect((n-1)*k,(n-1)*k,k,k);
     x.lineJoin=x.lineCap='round';x.lineWidth=k*.34;x.strokeStyle='#f2a7a0';x.beginPath();izi.forEach((h,i)=>x[i?'lineTo':'moveTo']((h%n+.5)*k,(((h/n)|0)+.5)*k));x.stroke();
     x.lineWidth=8;x.strokeStyle=INK;x.beginPath();m.forEach((v,h)=>{const a=h%n*k,b=((h/n)|0)*k;if(!(v&1)){x.moveTo(a,b);x.lineTo(a+k,b);}if(!(v&8)){x.moveTo(a,b);x.lineTo(a,b+k);}if(!(v&2)){x.moveTo(a+k,b);x.lineTo(a+k,b+k);}if(!(v&4)){x.moveTo(a,b+k);x.lineTo(a+k,b+k);}});x.stroke();
     x.beginPath();x.arc((ben%n+.5)*k,(((ben/n)|0)+.5)*k,k*.3,0,7);x.fillStyle='#e8604c';x.fill();x.lineWidth=6;x.stroke();};
   const git=(X,Y)=>{for(let i=0;i<n*2&&!bit;i++){const dx=X-ben%n,dy=Y-((ben/n)|0);if(!dx&&!dy)break;const yatay=dx?dx>0?1:3:-1,dik=dy?dy>0?2:0:-1,sira=Math.abs(dx)>=Math.abs(dy)?[yatay,dik]:[dik,yatay];const d=sira.find(q=>q>=0&&(m[ben]&D[q][2]));if(d==null)break;ben+=D[d][0]+D[d][1]*n;const e=izi.indexOf(ben);e>=0?izi.length=e+1:izi.push(ben);ses.cal('tik');if(ben===son){bit=true;setTimeout(bitti,220);}}ciz();};
   const P=e=>{const r=c.getBoundingClientRect();git(Math.min(n-1,Math.max(0,((e.clientX-r.left)/r.width*n)|0)),Math.min(n-1,Math.max(0,((e.clientY-r.top)/r.height*n)|0)));};
   c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);P(e);};c.onpointermove=e=>{if(e.buttons)P(e);};ciz();
   const yol=()=>{const o={0:-1},q=[0];while(q.length){const h=q.shift();for(const [a,b,p] of D)if(m[h]&p){const t=h+a+b*n;if(!(t in o)){o[t]=h;q.push(t);}}}const r=[];for(let h=son;h>=0;h=o[h])r.unshift(h);return r;};
   return {coz:bitti,yol,n,c};
  }},
 kelime:{ad:'Kelimeyi çöz',not:'Karışan harflere doğru sırayla dokun.',
  kur(K,z,g,bitti,hata){
   const L=KELIME.filter(([k])=>z<4?k.length<=6:z<8?k.length>4&&k.length<8:k.length>5),[kel,ip]=L[ras(L.length)];let H;do H=kar([...kel]);while(H.join('')===kel);
   K.append(el('p','ipk',ip));const u=el('div','kl'),a=el('div','kl alt'),s=el('button','d kucuk','Temizle');K.append(u,a,s);let sec=[],bit=false;
   const bt=H.map((h,i)=>{const b=el('button','hrf',h);b.onclick=()=>{if(sec.includes(i)||bit)return;ses.cal('tik');sec.push(i);ciz();if(sec.length===H.length){if(sec.map(j=>H[j]).join('')===kel){bit=true;setTimeout(bitti,300);}else{bit=true;hata(5,'Yanlış kelime!');setTimeout(()=>{sec=[];bit=false;ciz();},350);}}};a.append(b);return b;});
   const ciz=()=>{u.innerHTML=H.map((_,i)=>`<span class="hrf ${sec[i]!=null?'':'bos'}">${sec[i]!=null?H[sec[i]]:''}</span>`).join('');bt.forEach((b,i)=>b.classList.toggle('bitik',sec.includes(i)));};s.onclick=()=>{if(!bit){sec=[];ciz();}};ciz();
   return {coz:bitti,kel};
  }},
 lamba:{ad:'Hepsini yak',not:'Dokunduğun lamba, yanındakileri de açıp kapatır. Hepsi yansın.',
  kur(K,z,g,bitti){
   const n=z<8?3:4,m=Array(n*n).fill(true),bas=i=>{const x=i%n,y=(i/n)|0;[[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{if(x+a>=0&&x+a<n&&y+b>=0&&y+b<n)m[i+a+b*n]=!m[i+a+b*n];});};
   const P=kar([...Array(n*n).keys()]).slice(0,z<5?2:z<8?3:4);P.forEach(bas);const G=el('div','lm');G.style.setProperty('--n',n);K.append(G);let bit=false;
   const B=m.map((_,i)=>{const b=el('button','','<svg viewBox="0 0 40 46" stroke="#241a35" stroke-width="2.6" stroke-linejoin="round"><path d="M20 3Q36 5 34 20 33 27 27 32H13Q7 27 6 20 4 5 20 3Z"/><path fill="#8d86a3" d="M14 32H26L25 42H15Z"/></svg>');b.setAttribute('aria-label','Lamba '+(i+1));b.onclick=()=>{if(bit)return;ses.cal('tik');bas(i);ciz();};G.append(b);return b;});
   const ciz=()=>{B.forEach((b,i)=>b.classList.toggle('yan',m[i]));if(m.every(Boolean)){bit=true;setTimeout(bitti,300);}};ciz();return {coz:bitti,P,B};
  }},
 kablo:{ad:'Kabloyu takip et',not:'Yanan fişin kablosu hangi prize gidiyor? Prize dokun.',
  kur(K,z,g,bitti,hata){
   const n=z<5?4:z<9?5:6,tur=z<8?2:3;let k=0,kay,per,bit=false;const w=el('div','kb'),c=el('canvas',''),du=el('small','','');c.width=520;c.height=n*88;c.style.aspectRatio=520/(n*88);w.append(c);const sag=el('div','kb-s');w.append(sag);K.append(w,du);const x=c.getContext('2d');
   const B=[...Array(n)].map((_,i)=>{const b=el('button','','<i></i><i></i>');b.setAttribute('aria-label','Priz '+(i+1));b.onclick=()=>{if(bit)return;if(per[2][kay]===i){k++;ses.cal('iyi');if(k>=tur){bit=true;setTimeout(bitti,250);}else yeni();}else hata(8,'Yanlış priz!');};sag.append(b);return b;});
   const yeni=()=>{per=[0,1,2].map(()=>kar([...Array(n).keys()]));kay=ras(n);du.textContent=`${k}/${tur} kablo bulundu`;x.clearRect(0,0,520,c.height);const Y=i=>i*88+44;
     kar([...Array(n).keys()]).forEach(i=>{const p=[i,...per.map(q=>q[i])];const yol=()=>{x.beginPath();x.moveTo(26,Y(p[0]));for(let s=0;s<3;s++){const a=26+s*165,b=a+165;x.bezierCurveTo(a+82,Y(p[s]),b-82,Y(p[s+1]),b,Y(p[s+1]));}};x.lineCap='butt';yol();x.lineWidth=25;x.strokeStyle=INK;x.stroke();yol();x.lineWidth=15;x.strokeStyle=['#b79ad6','#8fd0b5'][i%2];x.stroke();});
     for(let i=0;i<n;i++){x.beginPath();x.arc(28,Y(i),24,0,7);x.fillStyle=i===kay?'#e8604c':'#ecd8b0';x.fill();x.lineWidth=6;x.strokeStyle=INK;x.stroke();if(i===kay){x.beginPath();x.arc(28,Y(i),9,0,7);x.fillStyle='#fff6e0';x.fill();}}};yeni();
   return {coz:bitti,dogru:()=>per[2][kay],B};
  }},
 dalga:{ad:'Frekansı tuttur',not:'Kolları kaydır, sarı dalgan mor dalganın üstüne otursun.',
  kur(K,z,g,bitti){
   const say=z<8?2:3,tol=Math.max(4,8-z*.3)+g.kahve,AD=['Boy','Sıklık','Kaydırma'],h=[...Array(3)].map(()=>15+ras(71)),v=h.map((q,i)=>i<say?(q>50?ras(20):100-ras(20)):q);let tut=0,bit=false;
   const c=el('canvas','dl');c.width=600;c.height=280;K.append(c);const x=c.getContext('2d'),S=[];for(let i=0;i<say;i++){const l=el('label','kol',`<span>${AD[i]}</span>`),r=document.createElement('input');r.type='range';r.min=0;r.max=100;r.value=v[i];r.oninput=()=>v[i]=+r.value;l.append(r);K.append(l);S.push(r);}
   const yol=(d,t)=>{x.beginPath();for(let i=0;i<=600;i+=8){const y=140-(18+d[0]*1.02)*Math.sin(i*(.008+d[1]*.00042)+d[2]*.0628+t);i?x.lineTo(i,y):x.moveTo(i,y);}};
   return {coz:bitti,h,S,kare(t,dt){if(bit)return;x.fillStyle='#fff6e0';x.fillRect(0,0,600,280);x.lineJoin='round';yol(h,t);x.lineWidth=26;x.strokeStyle='#b79ad6';x.stroke();yol(v,t);x.lineWidth=13;x.strokeStyle=INK;x.stroke();const ok=v.every((q,i)=>Math.abs(q-h[i])<=tol);x.lineWidth=6;x.strokeStyle=ok?'#8fd0b5':'#f2b544';x.stroke();tut=ok?tut+dt:0;if(tut>.45){bit=true;bitti();}}};
  }},
 cift:{ad:'Dosyaları eşle',not:'Kartları aç, aynı şekilleri bul.',
  kur(K,z,g,bitti,hata,sek){
   const ns=z<5?4:6,D=kar([...Array(ns).keys(),...Array(ns).keys()]),G=el('div','cf');K.append(G);let ac=[],bul=0,kilit=true,bit=false;
   const B=D.map((d,i)=>{const b=el('button','ac',sek(d));b.setAttribute('aria-label','Dosya '+(i+1));b.onclick=()=>{if(kilit||bit||b.classList.contains('ac'))return;ses.cal('tik');b.classList.add('ac');ac.push(i);if(ac.length===2){const [p,q]=ac;ac=[];if(D[p]===D[q]){ses.cal('iyi');B[p].classList.add('tm');B[q].classList.add('tm');if(++bul===ns){bit=true;setTimeout(bitti,300);}}else{kilit=true;setTimeout(()=>{B[p].classList.remove('ac');B[q].classList.remove('ac');kilit=false;},600);}}};G.append(b);return b;});
   setTimeout(()=>{B.forEach(b=>b.classList.remove('ac'));kilit=false;},1300+g.kahve*300);return {coz:bitti,D,B,hazir:()=>!kilit};
  }},
};
