import {THREE,ortak} from './cizim.js';
import {odaKur} from './oda.js';
import {agUret,agSahne,mesafe,TUR} from './ag.js';
import {BULMACA} from './bulmaca.js';
import {HIKAYE,YAN,GELISIM,ARAC} from './veri.js';
import {IK} from './ikon.js';
import {ses} from './ses.js';
const $=s=>document.querySelector(s),KAYIT='baykus-gece-hatti-',ras=a=>a[Math.floor(Math.random()*a.length)],kis=(x,a,b)=>Math.min(b,Math.max(a,x));
const VARS={para:60,gun:1,aranma:0,bolum:0,g:{islemci:0,modem:0,sozluk:0,kahve:0,perde:0,kedi:0},arac:{golge:1,yem:1,buz:1},yan:[],ses:true,gor:{},biten:0};
let N=null;
// ---- kayıt: 3 yer, her biri kendiliğinden kaydedilir ----
const oku=n=>{try{const k=JSON.parse(localStorage.getItem(KAYIT+n));return k&&k.g?{...structuredClone(VARS),...k,g:{...VARS.g,...k.g},arac:{...VARS.arac,...k.arac},gor:{...k.gor}}:null;}catch{return null;}};
let yer=1;try{yer=kis(+localStorage.getItem(KAYIT+'yer')||1,1,3);}catch{}
let D=oku(yer)||structuredClone(VARS);
function kaydet(){if(N)D.gorev=N.bitti?null:{...N,mesgul:false};D.tarih=Date.now();try{localStorage.setItem(KAYIT+yer,JSON.stringify(D));localStorage.setItem(KAYIT+'yer',yer);return true;}catch{return false;}}
// Kod dışarıdan gelir: yalnızca sayıları al, metinleri asla
const kodYap=()=>'BAYKUS1.'+btoa(JSON.stringify({p:D.para,n:D.gun,a:D.aranma,b:D.bolum,t:D.biten,g:D.g,r:D.arac}));
function kodOku(m){try{const k=JSON.parse(atob(m.trim().replace(/^BAYKUS1\./,''))),s=(x,b)=>{x=Math.round(Number(x));if(!Number.isFinite(x))throw 0;return kis(x,0,b);},d=structuredClone(VARS);
  d.para=s(k.p,1e7);d.gun=Math.max(1,s(k.n,1e5));d.aranma=s(k.a,99);d.bolum=s(k.b,HIKAYE.length);d.biten=s(k.t,1e5);for(const i in d.g)d.g[i]=s(k.g[i],3);for(const i in d.arac)d.arac[i]=s(k.r[i],999);d.gor={giris:1};return d;}catch{return null;}}
const tl=n=>'₺'+Math.round(n).toLocaleString('tr-TR');

// ---- görüntü ----
const cv=$('#sahne');let ren;
try{ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});}catch{$('#yukle').innerHTML='<p>Bu cihazda 3D (WebGL) açılamadı.<br>Tarayıcını güncelleyip tekrar dene.</p>';throw new Error('webgl');}
ren.outputColorSpace=THREE.LinearSRGBColorSpace;
let oran=Math.min(devicePixelRatio||1,2);const kam=new THREE.PerspectiveCamera(30,1,.5,160);
const oda=odaKur();let ag=null,mod='oda',bul=null,dalis=0,mir=0;
const sur={x:0,y:0,zum:1};
function boyut(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(oran);ren.setSize(w,h,false);kam.aspect=w/h;kam.updateProjectionMatrix();}
addEventListener('resize',boyut);boyut();

const bak=new THREE.Vector3(),hdf=new THREE.Vector3(),kp=new THREE.Vector3(.1,1,-.5);let otele=0;
function kamera(dt){
  const as=kam.aspect,tn=Math.tan(Math.PI/12);
  if(mod==='oda'){
    const d=Math.max(10.4/(2*tn*as),15/(2*tn))*(1-dalis*.72),a=.72+sur.x+Math.sin(ortak.uT.value*.2)*.03,e=.48+sur.y;
    const ac=$('#kagit').classList.contains('acik')&&as<1?1:0;otele+=(ac-otele)*Math.min(1,dt*6);
    kp.set(0,as<1?.4:1.6,0).lerp(hdf.set(.3,2.5,-3.4),dalis);bak.copy(kp);bak.y-=otele*(d*tn*.46);
    kam.position.set(bak.x+Math.sin(a)*Math.cos(e)*d,bak.y+Math.sin(e)*d,bak.z+Math.cos(a)*Math.cos(e)*d);kam.lookAt(bak);
    oda.gok.material.uniforms.uO.value=as;
  }else if(ag){
    const d=kis(10.6/(2*tn*as),19,44)*sur.zum,p=ag.oy.position;hdf.set(p.x*.45+sur.x,p.y*.5,p.z-4+sur.y);kp.lerp(hdf,Math.min(1,dt*5));
    kam.position.set(kp.x+d*.13,kp.y+d*.72,kp.z+d*.69);kam.lookAt(kp);ag.gok.material.uniforms.uO.value=as;
  }
}
let son=performance.now(),yavas=0,kareS=0;const az=matchMedia('(prefers-reduced-motion: reduce)').matches;
function kare(z){requestAnimationFrame(kare);const ham=(z-son)/1000,dt=Math.min(.05,Math.max(0,ham));son=z;const t=ortak.uT.value+=dt;if(!az)ortak.uBoil.value=Math.floor(t*5)%64;
  if(++kareS>40&&ham<.5){yavas=yavas*.96+ham*.04;if(yavas>.03&&oran>1){oran=Math.max(1,oran-.25);yavas=0;boyut();}}
  if(mod==='oda'){mir=Math.max(0,mir-dt);oda.kare(t,dt,mir>0);}
  else if(ag&&N){ag.kare(t,dt,N);if(!N.bitti&&!$('#pencere').classList.contains('acik')){if(bul)izArt(dt*.3*N.hiz*(1-.15*D.g.islemci));else if(N.veri)izArt(dt*.22*N.hiz);}}
  if(bul&&bul.o&&bul.o.kare)bul.o.kare(t,dt);
  kamera(dt);ren.render(mod==='oda'?oda.S:ag.S,kam);}

// ---- arayüz parçaları ----
let tz;function soz(m,c=''){const b=$('#soz');b.textContent=m;b.className='acik '+c;clearTimeout(tz);tz=setTimeout(()=>b.className='',2300);}
function pencere(h,dug){const p=$('#pencere');p.innerHTML=`<div class="kart">${h}<div class="dug"></div></div>`;dug.forEach(([y,f,c])=>{const b=document.createElement('button');b.className='d '+(c||'');b.textContent=y;b.onclick=()=>{ses.cal('tik');p.classList.remove('acik');f&&f();};p.querySelector('.dug').append(b);});p.classList.add('acik');}
function ust(){
  if(mod==='oda'){$('#ust').innerHTML=`<div class="rozet para">${tl(D.para)}</div><div class="rozet">${D.gun}. gün</div><button class="rozet yuv" id="kayit" aria-label="Kayıtlar">${IK.kayit}</button><button class="rozet" id="ayar" aria-label="Ayarlar">☰</button><div class="cubuk ${D.aranma>69?'cok':''}"><span>Aranma</span><div><i style="width:${D.aranma}%"></i></div><b>${Math.round(D.aranma)}</b></div>`;$('#ayar').onclick=ayar;$('#kayit').onclick=kayitlar;}
}
function izCiz(){const i=$('#izd');if(i){i.style.width=N.iz+'%';$('#izs').textContent=Math.floor(N.iz);$('#izk').classList.toggle('cok',N.iz>65);}}
function altOda(){$('#alt').className='oda';$('#alt').innerHTML=`<button class="d" data-b="dukkan">Dükkân</button><button class="d ana" data-b="is">İşler</button><button class="d" data-b="uyu">Uyu</button>`;$('#alt').querySelectorAll('button').forEach(b=>b.onclick=()=>git(b.dataset.b));}
const git=b=>{ses.cal('tik');({is:isler,dukkan,uyu})[b]();};
function kagit(b,h){const k=$('#kagit');k.innerHTML=`<header><h2>${b}</h2><button class="kapa" aria-label="Kapat">✕</button></header><div class="ic">${h}</div>`;k.classList.add('acik');k.querySelector('.kapa').onclick=kapat;return k;}
const kapat=()=>$('#kagit').classList.remove('acik');
function ayar(){pencere(`<h2>Baykuş: Gece Hattı</h2><p>İlerlemen otomatik kaydedilir. Oyundaki kişiler, şirketler ve sistemler hayal ürünüdür.</p>`,[[D.ses?'Sesi kapat':'Sesi aç',()=>{D.ses=!D.ses;ses.ayar(D.ses);kaydet();}],['Kayıtlar',kayitlar],['Baştan başla',()=>pencere('<h2>Emin misin?</h2><p>Paran, eşyaların ve kedin silinir.</p>',[['Vazgeç'],['Her şeyi sil',()=>{D=structuredClone(VARS);yanUret();kaydet();oda.guncelle(D.g);ust();},'kir']])],['Kapat',null,'ana']]);}

function kayitlar(){kapat();ses.cal('tik');
  const L=[1,2,3].map(n=>[n,n===yer?D:oku(n)]);
  pencere(`<h2>Kayıtlar</h2><div class="yerler">${L.map(([n,k])=>`<div class="yer ${n===yer?'bu':''}"><div><h3>${n}. kayıt${n===yer?' (açık)':''}</h3><p>${k?`${k.bolum>=HIKAYE.length?'Hikâye bitti':`Bölüm ${k.bolum+1}`} · ${k.gun}. gün · ${tl(k.para)}${k.tarih?`<br>${new Date(k.tarih).toLocaleString('tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}`:''}`:'Boş'}</p></div>${n===yer?'':`<button class="d kucuk" data-ac="${n}">${k?'Aç':'Yeni oyun'}</button>${k?`<button class="sil" data-sil="${n}">Sil</button>`:''}`}</div>`).join('')}</div><p>Oyun kendiliğinden de kaydeder. Başka telefona geçmek için kodu kullan.</p>`,
    [['Kaydet',()=>soz(kaydet()?`${yer}. kayda kaydedildi!`:'Bu cihaz kayda izin vermiyor. Kayıt kodunu sakla.',''),'ana'],['Kayıt kodu',kodEkrani],['Kapat']]);
  const P=$('#pencere');
  P.querySelectorAll('[data-ac]').forEach(b=>b.onclick=()=>{kaydet();P.classList.remove('acik');yer=+b.dataset.ac;degis(oku(yer)||structuredClone(VARS));});
  P.querySelectorAll('[data-sil]').forEach(b=>b.onclick=()=>{const n=b.dataset.sil;pencere(`<h2>${n}. kayıt silinsin mi?</h2><p>Bu kayıt geri gelmez.</p>`,[['Vazgeç',kayitlar],['Sil',()=>{try{localStorage.removeItem(KAYIT+n);}catch{}kayitlar();},'kir']]);});}
function kodEkrani(){pencere(`<h2>Kayıt kodu</h2><p>Bu kodu sakla ya da öbür cihaza yapıştır. Yarım kalan görev koda girmez.</p><textarea id="kod" rows="4" spellcheck="false" aria-label="Kayıt kodu">${kodYap()}</textarea>`,
    [['Kopyala',null,'ana'],['Koddan yükle'],['Geri',kayitlar]]);
  const [a,b]=$('#pencere').querySelectorAll('.dug button'),k=$('#kod');k.onfocus=()=>k.select();
  a.onclick=async()=>{k.select();let o=false;try{await navigator.clipboard.writeText(k.value);o=true;}catch{try{o=document.execCommand('copy');}catch{}}soz(o?'Kod kopyalandı.':'Kopyalanamadı. Kodu basılı tutup kopyala.');};
  b.onclick=()=>{const d=kodOku(k.value);if(!d){ses.cal('hata');soz('Bu kod geçerli değil.','kot');return;}pencere(`<h2>${yer}. kaydın üstüne yazılsın mı?</h2><p>Koddaki oyun: ${d.gun}. gün, ${tl(d.para)}. Şu an açık olan kayıt silinir.</p>`,[['Vazgeç',kodEkrani],['Yükle',()=>{d.ses=D.ses;degis(d);},'ana']]);};}
function degis(d){perde(()=>{D=d;if(!D.yan.length)yanUret();kaydet();ses.ayar(D.ses);oda.guncelle(D.g);ust();altOda();},()=>{soz(`${yer}. kayıt açıldı.`);acilis();});}
function acilis(){
  if(D.gorev){const g=D.gorev;pencere(`<h2>Yarım kalan iş var</h2><p><b>${g.is.ad}</b> görevinin ortasında çıkmışsın. İz: ${Math.floor(g.iz)}.</p>`,[['Bırak',()=>{D.gorev=null;aran(g.d.filter(x=>x.iz).length*2.5);kaydet();ust();}],['Devam et',()=>dal(g.is,g),'ana']]);}
  else if(!D.gor.giris)pencere(`<h2>Baykuş: Gece Hattı</h2><p>Apartmanın en üst katındasın. Elinde eski bir laptop ve bir sürü merak var.</p><p>Balina Holding mahallenin her şeyini yutuyor. Ağlarına sız, çalınanı geri al, <b>ayak izini silmeden çıkma.</b></p>`,[['Bilgisayarı aç',()=>{D.gor.giris=1;kaydet();isler();},'ana']]);}

// ---- işler ----
function yanUret(){const z=Math.max(1,Math.min(14,D.bolum+Math.floor(Math.max(0,D.biten-D.bolum*2)/6)));const s=[...YAN.is].sort(()=>Math.random()-.5);D.yan=[0,1].map(i=>{const q=kis(z-1+i,1,14);return {ad:s[i][0],m:s[i][1],kim:ras(YAN.kim),z:q,ode:Math.round((55+q*32)*(.9+Math.random()*.3)/5)*5};});}
const zor=z=>z<3?'Kolay':z<6?'Orta':z<10?'Zor':'Çok zor';
function isler(){
  const L=[];if(D.bolum<HIKAYE.length){const h=HIKAYE[D.bolum];L.push({...h,z:D.bolum+1,ode:90+(D.bolum+1)*55,hik:true});}L.push(...D.yan);
  const k=kagit('İşler',L.map((x,i)=>`<article class="is ${x.hik?'hik':''}"><div><small>${x.hik?`Bölüm ${D.bolum+1}/${HIKAYE.length}`:'Yan iş'} · ${zor(x.z)}</small><h3>${x.ad}</h3><p><b>${x.kim}:</b> ${x.m}</p></div><button class="d ana" data-i="${i}">Sız<span>${tl(x.ode)}</span></button></article>`).join(''));
  k.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{kapat();dal(L[b.dataset.i]);});
}
function dukkan(){
  const k=kagit('Dükkân',`<div class="para2">${tl(D.para)}</div>`+Object.entries(GELISIM).map(([id,g])=>{const s=D.g[id],f=g.f[s];return `<article class="mal">${IK[id]}<div><h3>${g.ad} <span class="nk">${'●'.repeat(s)}${'○'.repeat(3-s)}</span></h3><p>${g.e}</p></div>${f?`<button class="d" data-g="${id}" ${D.para<f?'disabled':''}>${tl(f)}</button>`:'<em>Tamam</em>'}</article>`;}).join('')+'<h3 class="ara">Tek kullanımlık</h3>'+Object.entries(ARAC).map(([id,a])=>`<article class="mal">${IK[id]}<div><h3>${a.ad} <span class="nk">×${D.arac[id]}</span></h3><p>${a.e}</p></div><button class="d" data-a="${id}" ${D.para<a.f?'disabled':''}>${tl(a.f)}</button></article>`).join(''));
  const yenile=()=>{const y=k.querySelector('.ic').scrollTop;kaydet();ust();dukkan();k.querySelector('.ic').scrollTop=y;ses.cal('para');};
  k.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const id=b.dataset.g;D.para-=GELISIM[id].f[D.g[id]];D.g[id]++;oda.guncelle(D.g,id);soz(id==='kedi'&&D.g.kedi===1?'Miyav! Artık bir kedin var.':'Odana yerleşti!');yenile();});
  k.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const id=b.dataset.a;D.para-=ARAC[id].f;D.arac[id]++;yenile();});
}
function uyu(){kapat();pencere(`<h2>Bir gün yat, unut gitsin</h2><p>Aranma <b>25</b> düşer ve yeni yan işler gelir. Günlük kira <b>${tl(30)}</b>.</p>`,[['Vazgeç'],['Uyu',()=>{D.gun++;D.para=Math.max(0,D.para-30);D.aranma=Math.max(0,D.aranma-25);yanUret();kaydet();perde(()=>{ust();},()=>soz('Günaydın! Kira ödendi.'));},'ana']]);}
function perde(orta,sonra){const p=$('#perde');p.classList.add('kapali');setTimeout(()=>{orta();requestAnimationFrame(()=>setTimeout(()=>{p.classList.remove('kapali');sonra&&sonra();},120));},480);}

// ---- ağ görevi ----
let mesgul=false;
function dal(is,eski){if(mesgul)return;mesgul=true;ses.cal('kazan');$('#alt').innerHTML='';const b=performance.now(),f=()=>{dalis=kis((performance.now()-b)/650,0,1)**2;if(dalis<1&&mod==='oda')requestAnimationFrame(f);};f();
  setTimeout(()=>perde(()=>{agBasla(is,eski);dalis=0;mesgul=false;}),380);}
function agBasla(is,eski){
  if(eski){N={...eski,bitti:false,mesgul:false};const y=N.d[N.n];if(!y.acik)N.n=N.onc=y.k.find(x=>N.d[x].acik)??0;sahneAc();return;} // çözülmemiş adada kalındıysa bir adım geri
  const d=agUret(is.z),n=is.z<3?0:is.z<6?1:is.z<10?2:3,uz=mesafe(d,0),aday=d.filter(x=>x.id&&uz[x.id]>=2).sort(()=>Math.random()-.5);
  N={is,d,n:0,onc:0,iz:0,veri:false,ganimet:0,golge:0,yem:0,yemN:0,uyku:0,kedi:D.g.kedi,hiz:1+is.z*.05,b:aday.slice(0,n).map(x=>({n:x.id,sonra:x.id,g:-1})),bitti:false,mesgul:false,hata:0};
  sahneAc();}
function sahneAc(){N.b.forEach(niyet);ag=agSahne(N.d,N.b);mod='ag';ses.gerilim=true;sur.x=sur.y=0;sur.zum=1;kp.copy(ag.oy.position);
  $('#ust').innerHTML=`<div class="cubuk iz" id="izk"><span>İz</span><div><i id="izd"></i></div><b id="izs">0</b></div><p id="ipucu"></p>`;izCiz();altAg();ipucu();}
function altAg(){if(!N)return;kaydet();const y=N.d[N.n],A=$('#alt');A.className='ag';
  A.innerHTML=`<div class="arac">${Object.entries(ARAC).map(([id,a])=>`<button data-a="${id}" ${D.arac[id]?'':'disabled'} title="${a.e}">${IK[id]}${a.ad}<b>${D.arac[id]}</b></button>`).join('')}</div><div class="eylem">${N.n===0?`<button class="d ${N.veri?'ana':''}" id="cik">${N.veri?'Veriyle kaç!':'Bağlantıyı kes'}</button>`:''}${y.iz?'<button class="d ana" id="temiz">İzi sil</button>':''}<button class="d" id="bekle">Bekle</button></div>`;
  A.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>arac(b.dataset.a));const c=$('#cik');if(c)c.onclick=()=>N.veri?kazan():pencere('<h2>Eli boş mu dönelim?</h2><p>İş listede kalır, ama para yok.</p>',[['Devam et'],['Çık',()=>birakis()]]);
  const t=$('#temiz');if(t)t.onclick=()=>{if(kilit())return;y.iz=false;ses.cal('iyi');soz('Ayak izin silindi.');tur(1);};$('#bekle').onclick=()=>{if(!kilit())tur(1);};}
const kilit=()=>!N||N.bitti||N.mesgul||bul;
function ipucu(){const i=$('#ipucu');if(!i)return;const komsu=N.d[N.n].k.some(x=>N.b.some(b=>b.n===x));let m='';
  if(N.veri)m=N.n===0?'Kapıdasın. Veriyle kaç!':'Alarm çaldı! Kapıya geri dön.';
  else if(komsu&&N.uyku<=0)m='Bekçi yanında! Kırmızı ok, gideceği yeri gösteriyor.';
  else if(N.d[N.n].iz&&N.is.z<4)m='Burada izin kaldı. "İzi sil" dersen daha az aranırsın.';
  else if(N.is.z<4)m=N.n===0?'Sarı halkalı adalara dokunarak ilerle. Hedef en tepede.':'Hedefe doğru ilerle.';
  i.textContent=m;i.style.display=m?'':'none';}
function izArt(x){if(!N||N.bitti)return;N.iz=kis(N.iz+x,0,100);izCiz();if(N.iz>=100)yakalan();}
function hata(x,m){if(N.kedi>0){N.kedi--;ses.cal('mir');soz('Kedi klavyeye bastı, hata silindi!');return;}N.hata++;ses.cal('hata');document.body.classList.remove('sars');void document.body.offsetWidth;document.body.classList.add('sars');navigator.vibrate&&navigator.vibrate(60);soz(`${m} İz +${x}`,'kot');izArt(x);}
function niyet(b){const d=N.d,m=mesafe(d,N.yem>0?N.yemN:N.n);let L=d[b.n].k.filter(x=>x!==0);if(!L.length){b.sonra=b.n;return;}
  if(N.yem>0&&m[b.n]===0)b.sonra=b.n;else if(N.yem>0||(m[b.n]<=2&&N.golge<=0))b.sonra=[...L].sort((p,q)=>m[p]-m[q])[0];
  else{const Y=L.filter(x=>x!==b.g);b.sonra=ras(Y.length?Y:L);}}
function tur(bedel=2){ // oyuncu oynadı, sıra bekçilerde
  const eski=N.onc,ben=N.n;izArt(bedel*(1-.18*D.g.modem));if(N.bitti)return true;let vur=false;
  if(N.uyku>0)N.uyku--;else for(const b of N.b){const g=b.n;b.g=g;b.n=b.sonra;if(N.golge<=0&&(b.n===ben||(g===ben&&b.n===eski&&eski!==ben))){vur=true;const m=mesafe(N.d,ben);b.n=N.d.filter(x=>x.id).sort((p,q)=>m[q.id]-m[p.id])[0].id;b.g=-1;}}
  if(N.golge>0)N.golge--;if(N.yem>0)N.yem--;N.onc=N.n;if(vur){hata(22,'Bekçi seni gördü!');}
  if(N.bitti)return true;N.b.forEach(niyet);altAg();ipucu();return false;}
function yuru(i){if(kilit())return;const y=N.d[i];if(i===N.n)return;
  if(!N.d[N.n].k.includes(i)){soz(`${TUR[y.tur].ad}: ${TUR[y.tur].not}`);return;}
  N.onc=N.n;const geri=N.n;N.n=i;sur.x=sur.y=0;ses.cal('adim');if(tur(2))return;
  if(y.acik)return;N.mesgul=true;setTimeout(()=>{if(!N||N.bitti)return;N.mesgul=false;const t=TUR[y.tur];t.b?ac(t.b,y,geri):cozuldu(y);},420);}
function ac(tip,y,geri){const B=BULMACA[tip],K=$('#bulmaca');K.innerHTML=`<div class="kart b-${tip}"><header><div><small>${TUR[y.tur].ad}</small><h2>${B.ad}</h2></div><button class="d kucuk">Geri çekil</button></header><p>${B.not}</p><div class="alan"></div></div>`;$('#soz').className='';K.classList.add('acik');document.body.classList.add('bulmacada');
  let bitti=false;bul={kapat(){bitti=true;bul.o&&bul.o.kapat&&bul.o.kapat();bul=null;K.classList.remove('acik');document.body.classList.remove('bulmacada');}};
  K.querySelector('header button').onclick=()=>{if(bitti)return;bul.kapat();N.n=N.onc=geri;N.b.forEach(niyet);izArt(4);if(!N.bitti){altAg();ipucu();}};
  bul.o=B.kur(K.querySelector('.alan'),N.is.z,D.g,()=>{if(bitti)return;bul.kapat();cozuldu(y);},(x,m)=>{if(!bitti)hata(x,m);});}
function cozuldu(y){y.acik=true;y.iz=true;ag.zipla();ses.cal('iyi');
  if(y.tur==='kasa'){const p=20+N.is.z*12;N.ganimet+=p;ses.cal('para');soz(`Kasadan ${tl(p)} çıktı!`,'iyi');}
  else if(y.tur==='kamera'){N.uyku=3;soz('Bekçiler 3 tur uyuyor.','iyi');}
  else if(y.tur==='hedef'){N.veri=true;ses.cal('alarm');soz('Veri sende! Şimdi kaç!','iyi');}
  else soz(y.tur==='role'?'Röle boştu, geçtin.':'Açıldı!','iyi');
  altAg();ipucu();}
function arac(id){if(kilit()||!D.arac[id])return;if(id==='buz'&&N.iz<5){soz('İz zaten çok düşük.');return;}D.arac[id]--;ses.cal('iyi');if(id==='golge'){N.golge=3;soz('3 tur görünmezsin.');}if(id==='yem'){N.yem=4;N.yemN=N.n;soz('Radyo çalıyor. Şimdi uzaklaş!');}if(id==='buz'){N.iz=Math.max(0,N.iz-20);izCiz();soz('İz 20 düştü.');}N.b.forEach(niyet);kaydet();altAg();}
const aran=x=>{const e=D.aranma;D.aranma=kis(D.aranma+x*(1-.2*D.g.perde),0,100);return Math.round(D.aranma-e);};
const topla=()=>{const k=N.d.filter(x=>x.iz).length;return aran(k*2.5);};
function kazan(){if(N.bitti)return;N.bitti=true;const k=N.d.filter(x=>x.iz).length,a=topla(),tem=k===0?Math.round(N.is.ode*.35):0,top=N.is.ode+N.ganimet+tem;D.para+=top;D.gun++;D.biten++;const h=N.is.hik,s=N.is;if(h)D.bolum++;yanUret();kaydet();ses.cal('kazan');
  const fin=h&&D.bolum===HIKAYE.length;
  pencere(`<h2>${fin?'Balina battı!':'Sızdın, aldın, çıktın!'}</h2>${h?`<p class="hk">${s.s}</p>`:''}<ul class="fis"><li>İş ücreti<b>${tl(s.ode)}</b></li>${N.ganimet?`<li>Kasalar<b>${tl(N.ganimet)}</b></li>`:''}${tem?`<li>Hayalet primi, hiç iz yok<b>${tl(tem)}</b></li>`:`<li>Kalan ayak izi: ${k}<b>Aranma +${a}</b></li>`}<li class="tp">Toplam<b>${tl(top)}</b></li></ul>${fin?'<p>Hikâye bitti, ama gece bitmez. Yan işler zorlaşarak sürüyor.</p>':''}`,[['Odaya dön',donus,'ana']]);}
function yakalan(){N.bitti=true;if(bul)bul.kapat();const a=topla()+aran(12);kaydet();ses.cal('yakala');pencere(`<h2>Bağlantı koptu!</h2><p>İz 100 oldu, seni ağdan attılar. Aranma <b>+${a}</b>. İş hâlâ listede duruyor.</p><p>İpucu: ${ras(['Buz, izi hemen düşürür.','Bekçinin oku gideceği yeri gösterir. Bir tur beklemek bazen yeter.','Daha iyi bir bilgisayar, mini oyunlarda izi yavaşlatır.','Kedi hatalarını siler.'])}</p>`,[['Odaya dön',donus,'ana']]);}
function birakis(){topla();N.bitti=true;kaydet();donus();}
function donus(){perde(()=>{const e=ag;mod='oda';ag=null;N=null;ses.gerilim=false;sur.x=sur.y=0;e&&e.sil();ust();altOda();},()=>{
  if(D.aranma>=100){const c=Math.round(D.para*.4);D.para-=c;D.aranma=35;kaydet();ust();ses.cal('alarm');pencere(`<h2>Kapı çalıyor!</h2><p>Siber polis baskın yaptı. Avukat masrafı <b>${tl(c)}</b> tuttu. Eşyaların sende kaldı.</p><p>Aranma yükselince uyu, ayak izlerini sil.</p>`,[['Dersimi aldım',null,'ana']]);}
  kaydet();});}

// ---- dokunma ----
const pr=new Map();let tas=0,bx=0,by=0,ara=0;const v3=new THREE.Vector3();
const ekr=p=>{v3.set(p[0],p[1],p[2]).project(kam);return [(v3.x+1)/2*innerWidth,(1-v3.y)/2*innerHeight];};
cv.addEventListener('pointerdown',e=>{ses.baslat();cv.setPointerCapture(e.pointerId);pr.set(e.pointerId,[e.clientX,e.clientY]);if(pr.size===1){tas=0;bx=e.clientX;by=e.clientY;}else tas=99;ara=0;});
cv.addEventListener('pointermove',e=>{const p=pr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
  if(pr.size===2){const [a,b]=[...pr.values()],m=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ara&&m)sur.zum=kis(sur.zum*ara/m,.6,1.7);ara=m;return;}
  tas=Math.max(tas,Math.hypot(e.clientX-bx,e.clientY-by));if(tas<9)return;
  if(mod==='oda'){sur.x=kis(sur.x-dx*.004,-.5,.5);sur.y=kis(sur.y+dy*.003,-.28,.35);}else{const k=18*sur.zum/innerHeight*1.4;sur.x=kis(sur.x-dx*k,-8,8);sur.y=kis(sur.y-dy*k*1.3,-30,10);}});
const birak=e=>{const v=pr.delete(e.pointerId);if(!v||e.type!=='pointerup'||tas>=9)return;const x=e.clientX,y=e.clientY;
  const yak=(L,r)=>{let i=-1,m=r;L.forEach((p,n)=>{const [a,b]=ekr(p),d=Math.hypot(a-x,b-y);if(d<m){m=d;i=n;}});return i;};
  if(mod==='ag'&&N){const i=yak(N.d.map(d=>[d.x,d.y+.35,d.z]),64);if(i>=0)yuru(i);}
  else if(mod==='oda'&&!mesgul){if($('#kagit').classList.contains('acik'))return kapat();const A=Object.keys(oda.noktalar),i=yak(A.map(k=>oda.noktalar[k]),46);if(i<0)return;const b=A[i];if(b==='kedi'){if(D.g.kedi){mir=1.6;ses.cal('mir');soz('Mırrrr…');}}else git(b);}};
cv.addEventListener('pointerup',birak);cv.addEventListener('pointercancel',birak);
cv.addEventListener('wheel',e=>{if(mod==='ag')sur.zum=kis(sur.zum*(1+e.deltaY*.001),.6,1.7);},{passive:true});
document.addEventListener('visibilitychange',()=>{ses.duraklat(document.hidden);if(document.hidden)kaydet();});
addEventListener('pointerdown',()=>ses.baslat(),{capture:true});
// Android geri tuşu
window.geri=()=>{if($('#pencere').classList.contains('acik'))return true;if(bul){$('#bulmaca header button').click();return true;}if($('#kagit').classList.contains('acik')){kapat();return true;}if(mod==='ag'){if(N&&!N.bitti)pencere('<h2>Bağlantıyı keselim mi?</h2><p>İş listede kalır, ama para yok.</p>',[['Devam et',null,'ana'],['Çık',()=>birakis()]]);return true;}return false;};
addEventListener('keydown',e=>{if(e.key==='Escape')window.geri();});

if(!D.yan.length)yanUret();ses.ayar(D.ses);oda.guncelle(D.g);ust();altOda();requestAnimationFrame(kare);
document.fonts.ready.then(()=>{$('#yukle').classList.add('git');setTimeout(()=>$('#yukle').remove(),600);
  acilis();});
if(location.hash==='#test')window.__o={get D(){return D;},get N(){return N;},get bul(){return bul;},yuru,oda,ust,isler,dukkan,dal,kazan,ekr,ren,mesafe,set(g){Object.assign(D,g);oda.guncelle(D.g);ust();}};
