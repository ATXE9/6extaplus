import {THREE,ortak} from './cizim.js';
import {odaKur} from './oda.js';
import {agUret,agSahne,mesafe,TUR} from './ag.js';
import {evKur} from './ev.js';
import {MALZEME,YEMEK,HABER,KANAL,SOHBET} from './evveri.js';
import {okulKur} from './okul.js';
import {DERS,sorular,TENEFFUS} from './sorular.js';
import {BULMACA,sek} from './bulmaca.js';
import {HIKAYE,YAN,GELISIM,ARAC,SUS} from './veri.js';
import {IK} from './ikon.js';
import {ses} from './ses.js';
const $=s=>document.querySelector(s),KAYIT='baykus-gece-hatti-',ras=a=>a[Math.floor(Math.random()*a.length)],kis=(x,a,b)=>Math.min(b,Math.max(a,x));
const VARS={para:60,gun:1,aranma:0,bolum:0,g:Object.fromEntries(Object.keys(GELISIM).map(k=>[k,0])),arac:{...Object.fromEntries(Object.keys(ARAC).map(k=>[k,0])),golge:1,yem:1,buz:1,maymun:1},sus:{},ev:{},tok:null,okul:{gitti:false,ziyaret:0,sinav:0,yok:0,ceza:0,odev:null,not:{mat:50,fen:50,tur:50,ing:50},karne:[]},yan:[],ses:true,gor:{},biten:0};
let N=null;const esya=()=>({...D.g,...D.sus});
// ---- kayıt: 3 yer, her biri kendiliğinden kaydedilir ----
const oku=n=>{try{const k=JSON.parse(localStorage.getItem(KAYIT+n));return k&&k.g?{...structuredClone(VARS),...k,g:{...VARS.g,...k.g},arac:{...VARS.arac,...k.arac},gor:{...k.gor},okul:{...structuredClone(VARS.okul),...k.okul,not:{...VARS.okul.not,...(k.okul||{}).not}}}:null;}catch{return null;}};
let yer=1;try{yer=kis(+localStorage.getItem(KAYIT+'yer')||1,1,3);}catch{}
let D=oku(yer)||structuredClone(VARS);
function kaydet(){if(N)D.gorev=N.bitti?null:{...N,mesgul:false};D.tarih=Date.now();try{localStorage.setItem(KAYIT+yer,JSON.stringify(D));localStorage.setItem(KAYIT+'yer',yer);return true;}catch{return false;}}
// ---- kayıt kodu: bütün kayıt bitlere sıkışır, kodun içinde taşınır; sunucu gerekmez ----
// Sıralar SABİT: yeni alanlar yalnızca sona eklenir, yoksa eski kodlar bozulur.
const KS={g:['islemci','modem','sozluk','kahve','perde','vantilator','telsiz','robot','kumbara','akvaryum','kapi','kedi'],a:['golge','yem','maymun','sis','supurge','kapi2','buz'],s:['isik','puf','lav','gitar','pikap','neon','arcade','tablo','cicek','sarkit','baharat'],d:['mat','fen','tur','ing'],y:['makarna','menemen','corba','borek','baklava'],e:['dolap','tv','kitap','bulasik','teyze']},ALF='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
// Aynı sırayla hem yazar hem okur: f(değer,bit) sabit, v(değer,adım) büyüdükçe uzar
function kodGez(d,f,v){const o=d.okul;d.gun=Math.max(1,v(d.gun,3));d.para=v(d.para,5);d.aranma=f(d.aranma,7);d.bolum=f(d.bolum,4);d.biten=v(d.biten,3);
  for(const i of KS.g)d.g[i]=f(d.g[i],2);for(const i of KS.a)d.arac[i]=f(d.arac[i]?1:0,1)?f(d.arac[i],5):0;
  if(f(Object.keys(d.sus).length?1:0,1))for(const i of KS.s){if(f(d.sus[i]?1:0,1))d.sus[i]=1;}
  for(const i of KS.d)o.not[i]=f(o.not[i],7);o.ziyaret=v(o.ziyaret,3);o.sinav=Math.floor(o.ziyaret/3);o.karne=Array(o.sinav%4).fill(0);o.yok=f(o.yok,3);o.ceza=f(o.ceza,3);o.gitti=!!f(o.gitti?1:0,1);
  if(f(o.odev?1:0,1))o.odev={d:KS.d[f(o.odev?KS.d.indexOf(o.odev.d):0,2)],bitti:!!f(o.odev&&o.odev.bitti?1:0,1)};
  if(f(d.tok?1:0,1))d.tok={id:KS.y[f(d.tok?KS.y.indexOf(d.tok.id):0,3)],q:f(d.tok?d.tok.q:0,2)};
  const h=f(kis(d.gun-(d.ev.harclik??-9),0,7),3);if(h<7)d.ev.harclik=d.gun-h;for(const i of KS.e)if(f(d.ev[i]===d.gun?1:0,1))d.ev[i]=d.gun;return d;}
const ozet=s=>{let h=7;for(const c of s)h=(h*33+ALF.indexOf(c)+1)%1021;return ALF[h>>5]+ALF[h&31];};
function kodYeni(d=D){let b='';const f=(x,n)=>{x=kis(Math.round(x)||0,0,2**n-1);b+=x.toString(2).padStart(n,'0');return x;},v=(x,w)=>{x=kis(Math.round(x)||0,0,2**(w*4)-1);let l=0;while(l<3&&x>=2**(w*(l+1)))l++;f(l,2);return f(x,w*(l+1));};
  kodGez(structuredClone({...d,gorev:null}),f,v);while(b.length%5)b+='0';let s='';for(let i=0;i<b.length;i+=5)s+=ALF[parseInt(b.slice(i,i+5),2)];s+=ozet(s);return s.match(/.{1,4}/g).join('-');}
function kodCoz(m){const s=m.toUpperCase().replace(/[\s-]/g,'').replace(/[IİL]/g,'1').replace(/O/g,'0');if(s.length<12||[...s].some(c=>!ALF.includes(c))||ozet(s.slice(0,-2))!==s.slice(-2))return null;
  const b=[...s.slice(0,-2)].map(c=>ALF.indexOf(c).toString(2).padStart(5,'0')).join('');let i=0;const f=(_,n)=>{const x=parseInt(b.slice(i,i+n).padEnd(n,'0')||'0',2);i+=n;return x;},v=(_,w)=>f(0,w*(f(0,2)+1));
  const d=kodGez(structuredClone({...VARS,g:{...VARS.g},arac:{...VARS.arac}}),f,v);if(d.bolum>HIKAYE.length||KS.d.some(x=>d.okul.not[x]>100)||(d.tok&&!YEMEK[d.tok.id]))return null;d.gor={giris:1};return d;}
// İlk sürümün uzun kodları da çalışmaya devam eder
function kodOku(m){if(!/^\s*BAYKUS1\./.test(m))return kodCoz(m);try{const k=JSON.parse(atob(m.trim().replace(/^BAYKUS1\./,''))),s=(x,b)=>{x=Math.round(Number(x));if(!Number.isFinite(x))throw 0;return kis(x,0,b);},d=structuredClone(VARS);
  d.para=s(k.p,1e7);d.gun=Math.max(1,s(k.n,1e5));d.aranma=s(k.a,99);d.bolum=s(k.b,HIKAYE.length);d.biten=s(k.t,1e5);for(const i in d.g)d.g[i]=s(k.g[i]??0,3);for(const i in d.arac)d.arac[i]=s(k.r[i]??0,999);for(const i in SUS)if(Array.isArray(k.s)&&k.s.includes(i))d.sus[i]=1;const O=k.o||[0,0,0];d.okul.ziyaret=s(O[0],1e5);d.okul.sinav=s(O[1],1e5);d.okul.yok=s(O[2],4);for(const i in d.okul.not)d.okul.not[i]=s((k.d||{})[i]??50,100);d.gor={giris:1};return d;}catch{return null;}}
const tl=n=>'₺'+Math.round(n).toLocaleString('tr-TR');

// ---- görüntü ----
const cv=$('#sahne');let ren;
try{ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});}catch{$('#yukle').innerHTML='<p>Bu cihazda 3D (WebGL) açılamadı.<br>Tarayıcını güncelleyip tekrar dene.</p>';throw new Error('webgl');}
ren.outputColorSpace=THREE.LinearSRGBColorSpace;
let oran=Math.min(devicePixelRatio||1,2);const kam=new THREE.PerspectiveCamera(30,1,.5,160);
const oda=odaKur();let okul=null,ag=null,bolme='oda';const evler={},evs=()=>bolme==='oda'?oda:evler[bolme];let mod='oda',bul=null,dalis=0,mir=0;
const sur={x:0,y:0,zum:1};
function boyut(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(oran);ren.setSize(w,h,false);kam.aspect=w/h;kam.updateProjectionMatrix();}
addEventListener('resize',boyut);boyut();

const bak=new THREE.Vector3(),hdf=new THREE.Vector3(),kp=new THREE.Vector3(.1,1,-.5);let otele=0;
function kamera(dt){
  const as=kam.aspect,tn=Math.tan(Math.PI/12);
  if(mod!=='ag'){
    const gz=mod==='oda',d=Math.max((gz?12.6:10.4)/(2*tn*as),15/(2*tn))*(1-dalis*.72),a=.72+sur.x+Math.sin(ortak.uT.value*.2)*.03,e=.48+sur.y;
    const ac=$('#kagit').classList.contains('acik')&&as<1?1:0;otele+=(ac-otele)*Math.min(1,dt*6);
    kp.set(0,as<1?(gz?1.7:.4):gz&&innerHeight<=480?3.7:1.6,0).lerp(hdf.set(.3,2.5,-3.4),dalis);bak.copy(kp);bak.y-=otele*(d*tn*(mod==='okul'?.36:.46));
    kam.position.set(bak.x+Math.sin(a)*Math.cos(e)*d,bak.y+Math.sin(e)*d,bak.z+Math.cos(a)*Math.cos(e)*d);kam.lookAt(bak);
    (mod==='okul'?okul:evs()).gok.material.uniforms.uO.value=as;
  }else if(ag){
    const d=kis(10.6/(2*tn*as),19,44)*sur.zum,p=ag.oy.position;hdf.set(p.x*.45+sur.x,p.y*.5,p.z-4+sur.y);kp.lerp(hdf,Math.min(1,dt*5));
    kam.position.set(kp.x+d*.13,kp.y+d*.72,kp.z+d*.69);kam.lookAt(kp);ag.gok.material.uniforms.uO.value=as;
  }
}
let son=performance.now(),yavas=0,kareS=0;const az=matchMedia('(prefers-reduced-motion: reduce)').matches;
function kare(z){requestAnimationFrame(kare);const ham=(z-son)/1000,dt=Math.min(.05,Math.max(0,ham));son=z;const t=ortak.uT.value+=dt;if(!az)ortak.uBoil.value=Math.floor(t*5)%64;
  if(++kareS>40&&ham<.5){yavas=yavas*.96+ham*.04;if(yavas>.03&&oran>1){oran=Math.max(1,oran-.25);yavas=0;boyut();}}
  if(mod==='oda'){mir=Math.max(0,mir-dt);evs().kare(t,dt,mir>0);pinCiz();}
  else if(mod==='okul')okul.kare(t);
  else if(ag&&N){ag.kare(t,dt,N);if(!N.bitti&&!$('#pencere').classList.contains('acik')){if(bul)izArt(dt*.3*N.hiz*(1-.15*D.g.islemci)*(1-.04*iyiDers())*(1-.1*tk('menemen',N.tok)));else if(N.veri)izArt(dt*.22*N.hiz*(1-.2*D.g.vantilator));}}
  if(bul&&bul.o&&bul.o.kare)bul.o.kare(t,dt);
  kamera(dt);ren.render(mod==='oda'?evs().S:mod==='okul'?okul.S:ag.S,kam);}

// ---- arayüz parçaları ----
let tz;function soz(m,c=''){const b=$('#soz');b.textContent=m;b.className='acik '+c;clearTimeout(tz);tz=setTimeout(()=>b.className='',2300);}
function pencere(h,dug){const p=$('#pencere');p.innerHTML=`<div class="kart">${h}<div class="dug"></div></div>`;dug.forEach(([y,f,c])=>{const b=document.createElement('button');b.className='d '+(c||'');b.textContent=y;b.onclick=()=>{ses.cal('tik');p.classList.remove('acik');f&&f();};p.querySelector('.dug').append(b);});p.classList.add('acik');}
function ust(){
  if(mod==='oda'){$('#ust').innerHTML=`<div class="rozet para">${tl(D.para)}</div><div class="rozet">${D.gun}. gün <small>${GUN[haft()]}</small></div><button class="rozet yuv" id="kayit" aria-label="Kayıtlar">${IK.kayit}</button><button class="rozet" id="ayar" aria-label="Ayarlar">☰</button><div class="cubuk ${D.aranma>69?'cok':''}"><span>Aranma</span><div><i style="width:${D.aranma}%"></i></div><b>${Math.round(D.aranma)}</b></div>`;$('#ayar').onclick=ayar;$('#kayit').onclick=kayitlar;}
}
function izCiz(){const i=$('#izd');if(i){i.style.width=N.iz+'%';$('#izs').textContent=Math.floor(N.iz);$('#izk').classList.toggle('cok',N.iz>65);}}
function altOda(){$('#gez').innerHTML=[['oda','Odam'],['salon','Salon'],['mutfak','Mutfak']].map(([a,b])=>`<button data-y="${a}" class="${a===bolme?'sec':''}">${b}</button>`).join('');$('#gez').querySelectorAll('button').forEach(b=>b.onclick=()=>odayaGec(b.dataset.y));pinler();
  if(bolme!=='oda'){$('#alt').className='';$('#alt').innerHTML='';return;}
  $('#alt').className='oda';$('#alt').innerHTML=`<button class="d ${okulVar()?'cagri':''}" data-b="okul">Okul</button><button class="d ana" data-b="is">İşler</button><button class="d" data-b="dukkan">Dükkân</button><button class="d" data-b="uyu">Uyu</button>`;$('#alt').querySelectorAll('button').forEach(b=>b.onclick=()=>git(b.dataset.b));}
const git=b=>{ses.cal('tik');({salon:()=>odayaGec('salon'),is:isler,dukkan,uyu,okul:okulSayfa})[b]();};
function kagit(b,h){const k=$('#kagit');k.innerHTML=`<header><h2>${b}</h2><button class="kapa" aria-label="Kapat">✕</button></header><div class="ic">${h}</div>`;k.classList.add('acik');k.querySelector('.kapa').onclick=kapat;return k;}
const kapat=()=>$('#kagit').classList.remove('acik');
function ayar(){pencere(`<h2>Baykuş: Gece Hattı</h2><p>İlerlemen otomatik kaydedilir. Oyundaki kişiler, şirketler ve sistemler hayal ürünüdür.</p>`,[[D.ses?'Sesi kapat':'Sesi aç',()=>{D.ses=!D.ses;ses.ayar(D.ses);kaydet();}],['Kayıtlar',kayitlar],['Baştan başla',()=>pencere('<h2>Emin misin?</h2><p>Paran, eşyaların ve kedin silinir.</p>',[['Vazgeç'],['Her şeyi sil',()=>{D=structuredClone(VARS);yanUret();kaydet();oda.guncelle(esya());ust();},'kir']])],['Kapat',null,'ana']]);}

function kayitlar(){kapat();ses.cal('tik');
  const L=[1,2,3].map(n=>[n,n===yer?D:oku(n)]);
  pencere(`<h2>Kayıtlar</h2><div class="yerler">${L.map(([n,k])=>`<div class="yer ${n===yer?'bu':''}"><div><h3>${n}. kayıt${n===yer?' (açık)':''}</h3><p>${k?`${k.bolum>=HIKAYE.length?'Hikâye bitti':`Bölüm ${k.bolum+1}`} · ${k.gun}. gün · ${tl(k.para)}${k.tarih?`<br>${new Date(k.tarih).toLocaleString('tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}`:''}`:'Boş'}</p></div>${n===yer?'':`<button class="d kucuk" data-ac="${n}">${k?'Aç':'Yeni oyun'}</button>${k?`<button class="sil" data-sil="${n}">Sil</button>`:''}`}${k?`<button class="d kucuk" data-kod="${n}">Kod</button>`:''}</div>`).join('')}</div><p>Oyun kendiliğinden de kaydeder. Kodla kaydını başka telefonda açabilirsin.</p>`,
    [['Kaydet',()=>soz(kaydet()?`${yer}. kayda kaydedildi!`:'Bu cihaz kayda izin vermiyor. Kayıt kodunu sakla.',''),'ana'],['Koddan yükle',kodEkrani],['Kapat']]);
  const P=$('#pencere');
  P.querySelectorAll('[data-ac]').forEach(b=>b.onclick=()=>{kaydet();P.classList.remove('acik');yer=+b.dataset.ac;degis(oku(yer)||structuredClone(VARS));});
  P.querySelectorAll('[data-kod]').forEach(b=>b.onclick=()=>kodGoster(+b.dataset.kod));
  P.querySelectorAll('[data-sil]').forEach(b=>b.onclick=()=>{const n=b.dataset.sil;pencere(`<h2>${n}. kayıt silinsin mi?</h2><p>Bu kayıt geri gelmez.</p>`,[['Vazgeç',kayitlar],['Sil',()=>{try{localStorage.removeItem(KAYIT+n);}catch{}kayitlar();},'kir']]);});}
function kopyala(m){const eski=()=>{const k=document.createElement('textarea');k.value=m;document.body.append(k);k.select();let o=false;try{o=document.execCommand('copy');}catch{}k.remove();return o;};
  const de=o=>soz(o?'Kod kopyalandı.':'Kopyalanamadı. Kodu bir yere yaz.');try{navigator.clipboard.writeText(m).then(()=>de(true),()=>de(eski()));}catch{de(eski());}}
function kodGoster(n){const d=n===yer?D:oku(n);if(!d)return;const kod=kodYeni(d);pencere(`<h2>${n}. kaydın kodu</h2><p class="kod">${kod.split('-').map(x=>`<span>${x}</span>`).join('')}</p><p>Bu kodu yazan kişi tam bu kaydı açar. Sen ilerledikçe kod değişir, o yüzden yenisini al.${d.gorev?' Yarım kalan görev koda girmez.':''}</p>`,[['Kopyala',null,'ana'],['Geri',kayitlar]]);
  $('#pencere').querySelector('.dug button').onclick=()=>kopyala(kod);}
function kodEkrani(){pencere(`<h2>Koddan yükle</h2><p>Kodu yaz ya da yapıştır. Büyük küçük harf ve çizgi fark etmez.</p><textarea id="kod" rows="3" spellcheck="false" autocapitalize="characters" autocomplete="off" aria-label="Kayıt kodu"></textarea>`,[['Yükle',null,'ana'],['Geri',kayitlar]]);
  const k=$('#kod');$('#pencere').querySelector('.dug button').onclick=()=>{const d=kodOku(k.value);if(!d){ses.cal('hata');soz('Bu kod geçerli değil. Harfleri kontrol et.','kot');return;}
    pencere(`<h2>Kayıt bulundu!</h2><p><b>${d.bolum>=HIKAYE.length?'Hikâye bitti':`Bölüm ${d.bolum+1}`} · ${d.gun}. gün · ${tl(d.para)}</b></p><p>Hangi yere yüklensin? Dolu bir yer seçersen oradaki kayıt silinir.</p>`,[...[1,2,3].map(n=>[`${n}. yer (${n===yer||oku(n)?'dolu':'boş'})`,()=>{if(n!==yer)kaydet();yer=n;d.ses=D.ses;degis(d);},n!==yer&&!oku(n)?'ana':'']),['Vazgeç',kayitlar]]);};}
function degis(d){perde(()=>{D=d;bolme='oda';oda.otur();if(!D.yan.length)yanUret();kaydet();ses.ayar(D.ses);oda.guncelle(esya());ust();altOda();},()=>{soz(`${yer}. kayıt açıldı.`);acilis();});}
function acilis(){
  if(D.gorev){const g=D.gorev;pencere(`<h2>Yarım kalan iş var</h2><p><b>${g.is.ad}</b> görevinin ortasında çıkmışsın. İz: ${Math.floor(g.iz)}.</p>`,[['Bırak',()=>{D.gorev=null;aran(g.d.filter(x=>x.iz).length*2.5);kaydet();ust();}],['Devam et',()=>dal(g.is,g),'ana']]);}
  else if(!D.gor.giris)pencere(`<h2>Baykuş: Gece Hattı</h2><p>Gündüz öğrencisin, gece hacker. Nermin Teyze'nin apartmanında, en üst katta oturuyorsun.</p><p>Balina Holding mahallenin her şeyini yutuyor. Ağlarına sız, çalınanı geri al, <b>ayak izini silmeden çıkma.</b></p>`,[['Bilgisayarı aç',()=>{D.gor.giris=1;kaydet();isler();},'ana']]);}

// ---- okul ----
const GUN=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],haft=()=>(D.gun-1)%7,okulVar=()=>haft()<5&&!D.okul.gitti,iyiDers=()=>Object.values(D.okul.not).filter(x=>x>=70).length,DK=Object.keys(DERS),sinavDersi=()=>DK[D.okul.sinav%4],kalan=()=>2-D.okul.ziyaret%3;
const notEkle=(d,x)=>D.okul.not[d]=kis(Math.round(D.okul.not[d]+x),0,100);
function gunGec(){const o=D.okul;if(okulVar()&&++o.yok>=5){o.yok=0;DK.forEach(d=>notEkle(d,-5));D.para=Math.max(0,D.para-50);D.haber='Beş gün okula gitmedin. Okul evi aramış. Nermin Teyze ₺50 kesti, bütün notların 5 düştü.';}
  D.gun++;o.gitti=false;if(o.ceza>0)o.ceza--;}
function haberVer(){if(!D.haber)return;const m=D.haber;D.haber=null;kaydet();ust();pencere(`<h2>Nermin Teyze kızgın</h2><p>${m}</p>`,[['Tamam',null,'ana']]);}
const notlar=()=>`<div class="notlar">${DK.map(d=>`<div><span>${DERS[d]}</span><div class="nb"><i class="${D.okul.not[d]>=70?'iyi':D.okul.not[d]<50?'kotu':''}" style="width:${D.okul.not[d]}%"></i></div><b>${D.okul.not[d]}</b></div>`).join('')}</div>`;
function okulSayfa(){const o=D.okul,ha=haft()>4,v=okulVar(),kl=kalan();
  const k=kagit('Okul',`${notlar()}<p>70 ve üstündeki her ders, mini oyunlarda izi %4 yavaşlatır.</p><article class="is ${kl===0?'hik':''}"><div><h3>${kl===0?`Sıradaki ders günü sınav var: ${DERS[sinavDersi()]}`:`${DERS[sinavDersi()]} sınavına ${kl} ders günü kaldı`}</h3><p>Devamsızlık: ${o.yok}/5${o.ceza?` · Ceza: ${o.ceza} gün iz hızlı artar`:''}</p></div><button class="d ana" id="git" ${v?'':'disabled'}>${ha?'Hafta sonu, okul yok':v?'Okula git':'Bugün gittin'}</button></article>`+
    (o.odev?`<article class="is"><div><h3>Ödev: ${DERS[o.odev.d]}</h3><p>${o.odev.bitti?'Bitti. Okula gidince teslim edeceksin.':'3 soru. Okula gitmeden bitirmezsen notun düşer.'}</p></div>${o.odev.bitti?'':'<button class="d" id="odv">Ödevi yap</button>'}</article>`:'<p>Şu an ödevin yok.</p>'));
  k.querySelector('#git').onclick=okulaGit;const q=k.querySelector('#odv');if(q)q.onclick=odevYap;}
// Sayfanın altında soru-cevap; seçilen düğmenin sırasını döndürür
function sor(b,h,dg){return new Promise(ok=>{const k=kagit(b,`${h}<div class="secen">${dg.map(([y,c],i)=>`<button class="d ${c||''}" data-n="${i}">${y}</button>`).join('')}</div>`);k.querySelector('.kapa').hidden=true;k.querySelectorAll('[data-n]').forEach(x=>x.onclick=()=>{ses.cal('tik');ok(+x.dataset.n);});});}
function tekSoru(b,q,sure,kopya){return new Promise(ok=>{const k=kagit(b,`${sure?'<div class="nb sure"><i class="iyi"></i></div>':''}<h3 class="srm"></h3><div class="secen iki">${q.c.map((_,i)=>`<button class="d" data-n="${i}"></button>`).join('')}</div>${kopya?'<button class="d kucuk" id="kpy">Kopya çek (riskli)</button>':''}`);k.querySelector('.kapa').hidden=true;k.querySelector('.srm').textContent=q.s;
  const B=[...k.querySelectorAll('[data-n]')];B.forEach((x,i)=>x.textContent=q.c[i]);let bit=false,kal=sure,on=performance.now();
  const son=i=>{if(bit)return;bit=true;clearInterval(z);const d=q.c.indexOf(q.d),o=i===d;B[d].classList.add('dogru');if(!o&&i>=0)B[i].classList.add('yanl');ses.cal(o?'iyi':'hata');setTimeout(()=>ok(o),o?700:1500);};
  const z=sure?setInterval(()=>{const s=performance.now();if(!document.hidden)kal-=Math.min(.5,(s-on)/1000);on=s;k.querySelector('.sure i').style.width=Math.max(0,kal/sure*100)+'%';if(kal<=0)son(-1);},100):0;
  B.forEach((x,i)=>x.onclick=()=>son(i));const p=k.querySelector('#kpy');if(p)p.onclick=()=>{p.remove();if(kopya())return;let n=2;B.forEach((x,i)=>{if(n&&q.c[i]!==q.d){x.disabled=true;n--;}});};});}
const zrl=()=>1+Math.floor(D.okul.sinav/4);
async function odevYap(){const o=D.okul.odev;let n=0,i=0;for(const q of sorular(o.d,3,zrl()))n+=await tekSoru(`${DERS[o.d]} ödevi ${++i}/3`,q,0)?1:0;o.bitti=true;notEkle(o.d,n*2);kaydet();soz(`Ödev bitti: ${n}/3 doğru.`,'iyi');okulSayfa();}
function okulaGit(){if(mesgul)return;mesgul=true;kapat();perde(()=>{okul=okul||okulKur();mod='okul';gezKapat();sur.x=sur.y=0;$('#alt').innerHTML='';mesgul=false;},gunOkul);}
async function gunOkul(){const o=D.okul,rapor=[];ses.cal('kazan');
  if(o.odev){const b=o.odev.bitti;notEkle(o.odev.d,b?4:-6);rapor.push(b?`Ödev teslim edildi: ${DERS[o.odev.d]} +4`:`Ödev yapılmadı: ${DERS[o.odev.d]} −6`);o.odev=null;}
  const snv=o.ziyaret%3===2;let karne='';
  if(snv){const d=sinavDersi();await sor(`${DERS[d]} sınavı`,'<p>5 soru var. Her soru için 20 saniye. Boş kalan yanlış sayılır.</p>',[['Kâğıdı çevir','ana']]);
    let n=0,i=0,ck=false,yk=false;for(const q of sorular(d,5,zrl())){n+=await tekSoru(`Soru ${++i}/5`,q,20,ck?null:()=>{ck=true;if(Math.random()<.4){yk=true;ses.cal('yakala');soz('Öğretmen gördü! Sınavdan 30 puan gitti.','kot');return true;}soz('Yan sıradan iki şıkkı eledin.');return false;})?1:0;}
    const p=Math.max(0,n*20-(yk?30:0));o.not[d]=Math.round(o.not[d]*.4+p*.6);o.karne.push(p);o.sinav++;rapor.push(`${DERS[d]} sınavı: ${p}`);ses.cal(p>=60?'kazan':'hata');
    if(o.karne.length>=4){const ort=Math.round(DK.reduce((a,x)=>a+o.not[x],0)/4);o.karne=[];
      if(ort>=85){D.para+=600;karne=`Karne günü! Ortalaman ${ort}: takdir belgesi. Nermin Teyze ₺600 verdi.`;}else if(ort>=70){D.para+=300;karne=`Karne günü! Ortalaman ${ort}: teşekkür belgesi. Nermin Teyze ₺300 verdi.`;}else if(ort>=50)karne=`Karne günü. Ortalaman ${ort}. Geçtin, ama Nermin Teyze kaşını kaldırdı.`;else{o.ceza=4;karne=`Karne günü. Ortalaman ${ort}. Nermin Teyze modemi kısmış: 4 gün boyunca iz %20 hızlı artar.`;}}
  }else{const s=await sor('Hangi derse gireceksin?',notlar()+`<p>Yaklaşan sınav: <b>${DERS[sinavDersi()]}</b></p>`,DK.map(d=>[DERS[d],d===sinavDersi()?'ana':'']));const d=DK[s];let n=0,i=0;for(const q of sorular(d,3,zrl()))n+=await tekSoru(`${DERS[d]} ${++i}/3`,q,0)?1:0;notEkle(d,n*3);rapor.push(`${DERS[d]} dersi: ${n}/3 doğru, not +${n*3}`);}
  const t=ras(TENEFFUS),c=await sor('Teneffüs',`<p>${t.m}</p>`,t.c.map(x=>[x[0]])),[,e,m]=t.c[c];
  uygula(e);rapor.unshift(m);
  if(!snv){o.odev={d:ras(DK),bitti:false};rapor.push(`Yeni ödev: ${DERS[o.odev.d]}`);}
  o.ziyaret++;o.gitti=true;kaydet();ust();
  await sor('Zil çaldı!',(karne?`<p class="hk">${karne}</p>`:'')+`<ul class="fis">${rapor.map(x=>`<li>${x}</li>`).join('')}</ul>`,[['Eve dön','ana']]);
  kapat();perde(()=>{mod='oda';oda.gir();sur.x=sur.y=0;ust();altOda();},()=>soz('Eve geldin. Gece senin.'));}

// ---- ev: mutfak ve salon ----
function odayaGec(y){if(mesgul||y===bolme||mod!=='oda')return;mesgul=true;kapat();ses.cal('adim');const es=bolme;perde(()=>{if(y!=='oda')evler[y]=evler[y]||evKur(y);bolme=y;if(y!=='oda'){evler[y].guncelle(esya());evler[y].gir(es);}else oda.gir();sur.x=sur.y=0;altOda();mesgul=false;},()=>{if(!D.gor.gez&&y!=='oda'){D.gor.gez=1;kaydet();soz('Yere dokun, yürü. Etiketlere dokun, bir şey yap.');}});}
function pinler(){$('#pinler').innerHTML=bolme==='oda'?'':evs().pin.map((p,i)=>`<button class="pin" data-p="${i}" ${p.kapi?'hidden':''}>${p.ad}</button>`).join('');
  $('#pinler').querySelectorAll('button').forEach(b=>b.onclick=()=>pinGit(evs().pin[b.dataset.p]));}
function pinGit(p){ses.cal('tik');evs().git(p.d[0],p.d[1],()=>p.kapi?odayaGec(p.id):EV[p.id]());}
function pinCiz(){if(bolme==='oda')return;const B=$('#pinler').children,P=evs().pin,gz=$('#kagit').classList.contains('acik');kam.updateMatrixWorld();for(let i=0;i<B.length&&i<P.length;i++){const [x,y]=ekr(P[i].p),g=B[i].offsetWidth/2+6;B[i].style.transform=`translate(${kis(x,g,innerWidth-g)}px,${y}px) translate(-50%,-50%)`;B[i].style.visibility=gz?'hidden':'';}}
const isin=new THREE.Raycaster(),yz=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const yer3=(x,y)=>{isin.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),kam);const p=isin.ray.intersectPlane(yz,new THREE.Vector3());return p&&Math.abs(p.x)<5&&Math.abs(p.z)<5?[p.x,p.z]:null;};
const bugun=k=>D.ev[k]===D.gun,yap=k=>{D.ev[k]=D.gun;kaydet();ust();};
function uygula(e){if(e.para)D.para=Math.max(0,D.para+e.para);if(e.aranma)D.aranma=kis(D.aranma+e.aranma,0,99);if(e.arac)D.arac[e.arac]++;DK.forEach(d=>{if(e[d]||e.ders)notEkle(d,(e[d]||0)+(e.ders||0));});}
const EV={
  dolap(){if(bugun('dolap')){pencere('<h2>Dolap</h2><p>Bugün baktın. Yarım limon hâlâ orada.</p>',[['Kapat',null,'ana']]);return;}
    const b=Math.random()<.5;if(b)D.arac.buz++;else D.aranma=Math.max(0,D.aranma-4);yap('dolap');ses.cal('iyi');pencere(`<h2>Dolap</h2><p>${b?'Buzlukta işe yarar bir şey var: <b>1 Buz</b> kazandın.':'Dünden kalan sarmayı yedin. Sakinleştin, <b>aranma 4 düştü</b>.'}</p>`,[['Kapat',null,'ana']]);},
  async tv(){const h=await sor('Televizyon',`<p><b>Mahalle Haber:</b> ${HABER[D.bolum]}</p><p>${ras(KANAL)}</p>`,[[bugun('tv')?'Kapat':'Biraz izle, aranma 3 düşsün','ana']]);if(!bugun('tv')){D.aranma=Math.max(0,D.aranma-3);yap('tv');}kapat();},
  async kitap(){if(bugun('kitap')){pencere('<h2>Kitaplık</h2><p>Bugün yeterince çalıştın. Harfler dans etmeye başladı.</p>',[['Tamam',null,'ana']]);return;}
    const c=await sor('Ne çalışacaksın?',notlar()+`<p>Yaklaşan sınav: <b>${DERS[sinavDersi()]}</b></p>`,[...DK.map(d=>[DERS[d],d===sinavDersi()?'ana':'']),['Vazgeç']]);if(c>3){kapat();return;}
    const d=DK[c];yap('kitap');let n=0,i=0;for(const q of sorular(d,3,zrl()))n+=await tekSoru(`${DERS[d]} ${++i}/3`,q,0)?1:0;notEkle(d,n*2);kaydet();kapat();soz(`${n}/3 doğru. ${DERS[d]} +${n*2}`,'iyi');},
  async teyze(){const h=D.gun-(D.ev.harclik||-9)>=7,ort=Math.round(DK.reduce((a,x)=>a+D.okul.not[x],0)/4);
    if(h){const c=await sor('Nermin Teyze','<p>"Gel bakalım, otur. Çay var."</p>',[['Haftalık harçlık iste','ana'],['Sohbet et']]);if(c===0){const v=ort>=50?ort:20;D.para+=v;yap('harclik');ses.cal('para');await sor('Nermin Teyze',`<p>"Ortalaman ${ort}. ${ort>=70?'Aferin sana!':ort>=50?'Biraz daha gayret.':'Bununla ancak simit alırsın.'}"</p><p>Harçlık: <b>${tl(v)}</b></p>`,[['Teşekkür et','ana']]);kapat();return;}}
    if(bugun('teyze')){await sor('Nermin Teyze',`<p>"${ras(['Örgüm bitmek üzere. Sana kazak.','Kedi yünümü kaçırdı yine.','Üstünü kalın giy.','Dolapta sarma var, yedin mi?'])}"</p>`,[['Tamam','ana']]);kapat();return;}
    const q=ras(SOHBET),c=await sor('Nermin Teyze',`<p>"${q.m}"</p>`,q.c.map(x=>[x[0]])),[,e,m]=q.c[c];uygula(e);yap('teyze');await sor('Nermin Teyze',`<p>${m}</p>`,[['Tamam','ana']]);kapat();},
  bulasik(){if(bugun('bulasik')){pencere('<h2>Bulaşık</h2><p>Hepsi pırıl pırıl. Yarın yine kirlenir.</p>',[['Kapat',null,'ana']]);return;}
    const k=kagit('Bulaşık','<p>Tabakları parmağınla ovala. 3 tabak bitince Nermin Teyze ₺30 veriyor.</p><canvas id="tbk" width="560" height="560"></canvas><small id="tbs"></small>'),c=k.querySelector('#tbk'),x=c.getContext('2d'),kir=document.createElement('canvas');kir.width=kir.height=560;const kx=kir.getContext('2d');let n=0,P,bit=false,son=null;
    const ciz=()=>{x.clearRect(0,0,560,560);[[262,'#241a35'],[254,'#fff6e0'],[182,'#241a35'],[177,['#f2a7a0','#8fd0b5','#f2b544'][n%3]],[150,'#fff6e0']].forEach(([r,f])=>{x.beginPath();x.arc(280,280,r,0,7);x.fillStyle=f;x.fill();});x.drawImage(kir,0,0);k.querySelector('#tbs').textContent=`Tabak ${Math.min(3,n+1)}/3`;};
    const yeni=()=>{kx.clearRect(0,0,560,560);P=[];for(let i=0;i<13;i++){const a=Math.random()*7,r=Math.random()*180,X=280+Math.cos(a)*r,Y=280+Math.sin(a)*r,b=34+Math.random()*26;kx.beginPath();for(let j=0;j<9;j++){const q=b*(.75+Math.random()*.4);kx.lineTo(X+Math.cos(j*.7)*q,Y+Math.sin(j*.7)*q);}kx.closePath();kx.fillStyle=['#8a5238','#b5552f','#6f7d45'][i%3];kx.fill();kx.lineWidth=6;kx.strokeStyle='#241a35';kx.stroke();P.push([X,Y],[X+b*.5,Y],[X-b*.5,Y],[X,Y+b*.5],[X,Y-b*.5]);}ciz();};
    const ov=e=>{if(bit)return;const r=c.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*560,Y=(e.clientY-r.top)/r.height*560,A=son||[X,Y];kx.globalCompositeOperation='destination-out';kx.lineCap='round';kx.lineWidth=96;kx.beginPath();kx.moveTo(...A);kx.lineTo(X+.1,Y);kx.stroke();kx.globalCompositeOperation='source-over';for(let i=0;i<=6;i++){const u=A[0]+(X-A[0])*i/6,v=A[1]+(Y-A[1])*i/6;P=P.filter(p=>Math.hypot(p[0]-u,p[1]-v)>46);}son=[X,Y];
      if(P.length<=3){n++;ses.cal('iyi');if(n>=3){bit=true;D.para+=30;yap('bulasik');ses.cal('para');setTimeout(()=>{kapat();soz('Tertemiz! Nermin Teyze ₺30 verdi.','iyi');},350);kx.clearRect(0,0,560,560);n=2;ciz();return;}yeni();return;}ciz();};
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);son=null;ov(e);};c.onpointermove=e=>{if(e.buttons)ov(e);};yeni();},
  ocak(){const k=kagit('Yemek yap',`<p>Yemeğin etkisi <b>bir sonraki işte</b> geçerli. İyi pişirirsen iki kat güçlü olur.${D.tok?` Şu an tok karnına: <b>${YEMEK[D.tok.id].ad}</b>. Yeni yemek onun yerine geçer.`:''}</p>`+Object.entries(YEMEK).map(([id,y])=>`<article class="mal"><span class="mlz">${MALZEME[y.m[0]][1]}</span><div><h3>${y.ad}</h3><p>${y.e(1)}</p></div><button class="d" data-y="${id}" ${D.para<y.f?'disabled':''}>${tl(y.f)}</button></article>`).join(''));
    k.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>pisir(b.dataset.y));},
};
function pisir(id){const y=YEMEK[id];D.para-=y.f;kaydet();ust();ses.cal('para');let yan=0,i=0,izle=true;
  const k=kagit(y.ad,`<p id="tar">Tarifi ezberle!</p><div class="tarif">${y.m.map(m=>`<span class="mlz">${MALZEME[m][1]}</span>`).join('')}</div><div class="mlzler"></div>`);k.querySelector('.kapa').hidden=true;const T=[...k.querySelectorAll('.tarif .mlz')],L=k.querySelector('.mlzler');
  const S=[...new Set([...y.m,...Object.keys(MALZEME).sort(()=>Math.random()-.5)])].slice(0,8).sort(()=>Math.random()-.5);
  setTimeout(()=>{izle=false;T.forEach(t=>t.classList.add('gizli'));k.querySelector('#tar').textContent='Şimdi malzemeleri aynı sırayla tencereye at.';L.innerHTML=S.map(m=>`<button data-m="${m}">${MALZEME[m][1]}<b>${MALZEME[m][0]}</b></button>`).join('');
    L.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(izle)return;if(b.dataset.m===y.m[i]){ses.cal('iyi');T[i].classList.remove('gizli');b.disabled=true;if(++i>=y.m.length){izle=true;setTimeout(ates,350);}}else{yan++;ses.cal('hata');soz('Bu sırada değil!','kot');}});},1100+y.m.length*500);
  const ates=()=>{const q=kagit(y.ad,'<p>İbre yeşildeyken ocağı kapat!</p><div class="ates"><i></i><b></b></div><button class="d ana" id="kpt">Ocağı kapat</button>');q.querySelector('.kapa').hidden=true;const b=q.querySelector('.ates b'),on=performance.now();let bit=false,p=0;const f=()=>{if(bit)return;p=50-50*Math.cos((performance.now()-on)/620);b.style.left=p+'%';requestAnimationFrame(f);};f();
    q.querySelector('#kpt').onclick=()=>{if(bit)return;bit=true;const iyi=p>=60&&p<=80,kal=2-(yan>0?1:0)-(iyi?0:1);if(kal>0)D.tok={id,q:kal};kaydet();ses.cal(kal?'kazan':'hata');
      setTimeout(async()=>{await sor(kal===2?'Enfes!':kal===1?'Fena değil':'Yandı!',kal?`<p>${y.ad} hazır. Sıradaki işinde: <b>${y.e(kal)}</b>.</p>`:'<p>Kedi bile koklayıp gitti. Tarifi iyi ezberle, ibreyi yeşilde durdur.</p>',[[kal?'Afiyet olsun':'Tüh','ana']]);kapat();},400);};};}

// ---- işler ----
function yanUret(){const z=Math.max(1,Math.min(14,D.bolum+Math.floor(Math.max(0,D.biten-D.bolum*2)/6)));const s=[...YAN.is].sort(()=>Math.random()-.5);D.yan=[0,1].map(i=>{const q=kis(z-1+i,1,14);return {ad:s[i][0],m:s[i][1],kim:ras(YAN.kim),z:q,ode:Math.round((55+q*32)*(.9+Math.random()*.3)/5)*5};});}
const zor=z=>z<3?'Kolay':z<6?'Orta':z<10?'Zor':'Çok zor';
function isler(){
  const L=[];if(D.bolum<HIKAYE.length){const h=HIKAYE[D.bolum];L.push({...h,z:D.bolum+1,ode:90+(D.bolum+1)*55,hik:true});}L.push(...D.yan);
  const k=kagit('İşler',(D.tok?`<p class="tokl">${IK.yemek}<span><b>${YEMEK[D.tok.id].ad}</b> yedin. ${YEMEK[D.tok.id].e(D.tok.q)}.</span></p>`:'')+L.map((x,i)=>`<article class="is ${x.hik?'hik':''}"><div><small>${x.hik?`Bölüm ${D.bolum+1}/${HIKAYE.length}`:'Yan iş'} · ${zor(x.z)}</small><h3>${x.ad}</h3><p><b>${x.kim}:</b> ${x.m}</p></div><button class="d ana" data-i="${i}">Sız<span>${tl(x.ode)}</span></button></article>`).join(''));
  k.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{kapat();dal(L[b.dataset.i]);});
}
let sekme='g';
function dukkan(){
  const nk=(v,x)=>v?`<button class="d" ${x} ${D.para<v?'disabled':''}>${tl(v)}</button>`:'<em>Tamam</em>',sat=(id,ad,n,e,b)=>`<article class="mal">${IK[id]}<div><h3>${ad} <span class="nk">${n}</span></h3>${e?`<p>${e}</p>`:''}</div>${b}</article>`;
  const ic={g:()=>Object.entries(GELISIM).map(([id,g])=>{const s=D.g[id];return sat(id,g.ad,'●'.repeat(s)+'○'.repeat(3-s),g.e,nk(g.f[s],`data-g="${id}"`));}),a:()=>Object.entries(ARAC).map(([id,a])=>sat(id,a.ad,'×'+D.arac[id],a.e,nk(a.f,`data-a="${id}"`))),s:()=>['<p>Süsler bir işe yaramaz, sadece odanı güzelleştirir.</p>',...Object.entries(SUS).map(([id,x])=>sat(id,x.ad,'',x.o?`${x.o} için`:'Odan için',nk(D.sus[id]?0:x.f,`data-s="${id}"`)))]}[sekme]().join('');
  const k=kagit('Dükkân',`<nav class="sek">${[['g','Eşya'],['a','Araç'],['s','Süs']].map(([a,b])=>`<button data-k="${a}" class="${a===sekme?'sec':''}">${b}</button>`).join('')}</nav>${ic}`);
  k.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ses.cal('tik');sekme=b.dataset.k;dukkan();k.querySelector('.ic').scrollTop=0;});
  const yenile=()=>{const y=k.querySelector('.ic').scrollTop;kaydet();ust();dukkan();k.querySelector('.ic').scrollTop=y;ses.cal('para');};
  k.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const id=b.dataset.g;D.para-=GELISIM[id].f[D.g[id]];D.g[id]++;oda.guncelle(esya(),id);soz(id==='kedi'&&D.g.kedi===1?'Miyav! Artık bir kedin var.':'Odana yerleşti!');yenile();});
  k.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const id=b.dataset.a;D.para-=ARAC[id].f;D.arac[id]++;yenile();});
  k.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const id=b.dataset.s;D.para-=SUS[id].f;D.sus[id]=1;oda.guncelle(esya(),id);soz('Odana yerleşti!');yenile();});
}
function uyu(){kapat();pencere(`<h2>Bir gün yat, unut gitsin</h2><p>Aranma <b>${25+8*D.g.akvaryum}</b> düşer ve yeni yan işler gelir. Ev masrafı <b>${tl(30)}</b>.</p>`,[['Vazgeç'],['Uyu',()=>{gunGec();D.para=Math.max(0,D.para-30);D.aranma=Math.max(0,D.aranma-25-8*D.g.akvaryum);yanUret();kaydet();perde(()=>{ust();altOda();},()=>{soz('Günaydın! Ev masrafı ödendi.');haberVer();});},'ana']]);}
function perde(orta,sonra){const p=$('#perde');p.classList.add('kapali');setTimeout(()=>{orta();requestAnimationFrame(()=>setTimeout(()=>{p.classList.remove('kapali');sonra&&sonra();},120));},480);}

// ---- ağ görevi ----
let mesgul=false;
function gezKapat(){$('#gez').innerHTML='';$('#pinler').innerHTML='';}
function dal(is,eski){if(mesgul)return;mesgul=true;gezKapat();oda.otur();ses.cal('kazan');$('#alt').innerHTML='';const b=performance.now(),f=()=>{dalis=kis((performance.now()-b)/650,0,1)**2;if(dalis<1&&mod==='oda')requestAnimationFrame(f);};f();
  setTimeout(()=>perde(()=>{agBasla(is,eski);dalis=0;mesgul=false;}),380);}
function agBasla(is,eski){
  if(eski){N={...eski,bitti:false,mesgul:false};const y=N.d[N.n];if(!y.acik)N.n=N.onc=y.k.find(x=>N.d[x].acik)??0;sahneAc();return;} // çözülmemiş adada kalındıysa bir adım geri
  const d=agUret(is.z),n=is.z<3?0:is.z<6?1:is.z<10?2:3,uz=mesafe(d,0),aday=d.filter(x=>x.id&&uz[x.id]>=2).sort(()=>Math.random()-.5);
  N={is,d,n:0,onc:0,iz:0,veri:false,ganimet:0,golge:0,yem:0,yemN:0,uyku:2*D.g.telsiz+tk('corba'),tok:D.tok,borek:tk('borek'),kedi:D.g.kedi,hiz:(1+is.z*.05)*(D.okul.ceza>0?1.2:1),b:aday.slice(0,n).map(x=>({n:x.id,sonra:x.id,g:-1})),bitti:false,mesgul:false,hata:0};
  D.tok=null;sahneAc();}
function sahneAc(){N.b.forEach(niyet);ag=agSahne(N.d,N.b);mod='ag';ses.gerilim=true;sur.x=sur.y=0;sur.zum=1;kp.copy(ag.oy.position);
  $('#ust').innerHTML=`<div class="cubuk iz" id="izk"><span>İz</span><div><i id="izd"></i></div><b id="izs">0</b></div><p id="ipucu"></p>`;izCiz();altAg();ipucu();}
function altAg(){if(!N)return;kaydet();const y=N.d[N.n],A=$('#alt');A.className='ag';
  A.innerHTML=`<div class="arac">${Object.entries(ARAC).filter(([id])=>id!=='maymun'&&D.arac[id]>0).map(([id,a])=>`<button data-a="${id}" title="${a.e}">${IK[id]}${a.ad}<b>${D.arac[id]}</b></button>`).join('')}</div><div class="eylem">${N.n===0?`<button class="d ${N.veri?'ana':''}" id="cik">${N.veri?'Veriyle kaç!':'Bağlantıyı kes'}</button>`:''}${y.iz?'<button class="d ana" id="temiz">İzi sil</button>':''}<button class="d" id="bekle">Bekle</button></div>`;
  A.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>arac(b.dataset.a));const c=$('#cik');if(c)c.onclick=()=>N.veri?kazan():pencere('<h2>Eli boş mu dönelim?</h2><p>İş listede kalır, ama para yok.</p>',[['Devam et'],['Çık',()=>birakis()]]);
  const t=$('#temiz');if(t)t.onclick=()=>{if(kilit())return;y.iz=false;ses.cal('iyi');soz('Ayak izin silindi.');tur(1);};$('#bekle').onclick=()=>{if(!kilit())tur(1);};}
const tk=(id,t=D.tok)=>t&&t.id===id?t.q:0;
const kilit=()=>!N||N.bitti||N.mesgul||bul;
function ipucu(){const i=$('#ipucu');if(!i)return;const komsu=N.d[N.n].k.some(x=>N.b.some(b=>b.n===x));let m='';
  if(N.veri)m=N.n===0?'Kapıdasın. Veriyle kaç!':'Alarm çaldı! Kapıya geri dön.';
  else if(komsu&&N.uyku<=0)m='Bekçi yanında! Kırmızı ok, gideceği yeri gösteriyor.';
  else if(N.d[N.n].iz&&N.is.z<4)m='Burada izin kaldı. "İzi sil" dersen daha az aranırsın.';
  else if(N.is.z<4)m=N.n===0?'Sarı halkalı adalara dokunarak ilerle. Hedef en tepede.':'Hedefe doğru ilerle.';
  i.textContent=m;i.style.display=m?'':'none';}
function izArt(x){if(!N||N.bitti)return;N.iz=kis(N.iz+x,0,100);izCiz();if(N.iz>=100)yakalan();}
function hata(x,m){if(N.borek>0){N.borek--;ses.cal('iyi');soz('Börek gücü! Hata silindi.','iyi');return;}if(N.kedi>0){N.kedi--;ses.cal('mir');soz('Kedi klavyeye bastı, hata silindi!');return;}N.hata++;ses.cal('hata');document.body.classList.remove('sars');void document.body.offsetWidth;document.body.classList.add('sars');navigator.vibrate&&navigator.vibrate(60);soz(`${m} İz +${x}`,'kot');izArt(x);}
function niyet(b){const d=N.d,m=mesafe(d,N.yem>0?N.yemN:N.n);let L=d[b.n].k.filter(x=>x!==0);if(!L.length){b.sonra=b.n;return;}
  if(N.yem>0&&m[b.n]===0)b.sonra=b.n;else if(N.yem>0||(m[b.n]<=2&&N.golge<=0))b.sonra=[...L].sort((p,q)=>m[p]-m[q])[0];
  else{const Y=L.filter(x=>x!==b.g);b.sonra=ras(Y.length?Y:L);}}
function tur(bedel=2){ // oyuncu oynadı, sıra bekçilerde
  const eski=N.onc,ben=N.n;izArt(bedel*(1-.18*D.g.modem)*(1-.1*tk('makarna',N.tok)));if(N.bitti)return true;let vur=false;
  if(N.uyku>0)N.uyku--;else for(const b of N.b){const g=b.n;b.g=g;b.n=b.sonra;if(N.golge<=0&&(b.n===ben||(g===ben&&b.n===eski&&eski!==ben))){vur=true;const m=mesafe(N.d,ben);b.n=N.d.filter(x=>x.id).sort((p,q)=>m[q.id]-m[p.id])[0].id;b.g=-1;}}
  if(N.golge>0)N.golge--;if(N.yem>0)N.yem--;N.onc=N.n;if(vur){hata(22,'Bekçi seni gördü!');}
  if(N.bitti)return true;N.b.forEach(niyet);altAg();ipucu();return false;}
function yuru(i){if(kilit())return;const y=N.d[i];if(i===N.n)return;
  if(!N.d[N.n].k.includes(i)){soz(`${TUR[y.tur].ad}: ${TUR[y.tur].not}`);return;}
  N.onc=N.n;const geri=N.n;N.n=i;sur.x=sur.y=0;ses.cal('adim');if(tur(2))return;
  if(y.acik)return;N.mesgul=true;setTimeout(()=>{if(!N||N.bitti)return;N.mesgul=false;const t=TUR[y.tur];t.b?ac(y.b||t.b,y,geri):cozuldu(y);},420);}
function ac(tip,y,geri){const B=BULMACA[tip],K=$('#bulmaca');K.innerHTML=`<div class="kart b-${tip}"><header><div><small>${TUR[y.tur].ad}</small><h2>${B.ad}</h2></div><button class="d kucuk">Geri çekil</button></header><p>${B.not}</p><div class="alan"></div>${D.arac.maymun>0?`<button class="d kucuk" id="mym">Maymuncuk kullan (${D.arac.maymun})</button>`:''}</div>`;$('#soz').className='';K.classList.add('acik');document.body.classList.add('bulmacada');
  let bitti=false;bul={kapat(){bitti=true;bul.o&&bul.o.kapat&&bul.o.kapat();bul=null;K.classList.remove('acik');document.body.classList.remove('bulmacada');}};
  K.querySelector('header button').onclick=()=>{if(bitti)return;bul.kapat();N.n=N.onc=geri;N.b.forEach(niyet);izArt(4);if(!N.bitti){altAg();ipucu();}};
  const my=$('#mym');if(my)my.onclick=()=>{if(bitti)return;D.arac.maymun--;bul.kapat();cozuldu(y);};
  bul.o=B.kur(K.querySelector('.alan'),N.is.z,D.g,()=>{if(bitti)return;bul.kapat();cozuldu(y);},(x,m)=>{if(!bitti)hata(x,m);},sek);}
function cozuldu(y){y.acik=true;y.iz=true;ag.zipla();ses.cal('iyi');
  if(y.tur==='kasa'){const p=20+N.is.z*12;N.ganimet+=p;ses.cal('para');soz(`Kasadan ${tl(p)} çıktı!`,'iyi');}
  else if(y.tur==='kamera'){N.uyku=3;soz('Bekçiler 3 tur uyuyor.','iyi');}
  else if(y.tur==='hedef'){N.veri=true;ses.cal('alarm');soz('Veri sende! Şimdi kaç!','iyi');}
  else soz(y.tur==='role'?'Röle boştu, geçtin.':'Açıldı!','iyi');
  altAg();ipucu();}
function arac(id){if(kilit()||!D.arac[id])return;if(id==='buz'&&N.iz<5){soz('İz zaten çok düşük.');return;}if(id==='supurge'&&!N.d.some(x=>x.iz)){soz('Silinecek ayak izi yok.');return;}if(id==='kapi2'&&N.n===0){soz('Zaten kapıdasın.');return;}if(id==='sis'&&!N.b.length){soz('Burada bekçi yok.');return;}D.arac[id]--;ses.cal('iyi');if(id==='golge'){N.golge=3;soz('3 tur görünmezsin.');}if(id==='yem'){N.yem=4;N.yemN=N.n;soz('Radyo çalıyor. Şimdi uzaklaş!');}if(id==='buz'){N.iz=Math.max(0,N.iz-20);izCiz();soz('İz 20 düştü.');}if(id==='sis'){N.uyku=Math.max(N.uyku,0)+3;soz('Bekçiler 3 tur uyuyor.');}if(id==='supurge'){N.d.forEach(x=>x.iz=false);soz('Bütün izler silindi.');}if(id==='kapi2'){N.n=N.onc=0;sur.x=sur.y=0;soz('Giriş kapısındasın!');}N.b.forEach(niyet);kaydet();altAg();ipucu();}
const aran=x=>{const e=D.aranma;D.aranma=kis(D.aranma+x*(1-.2*D.g.perde),0,100);return Math.round(D.aranma-e);};
const topla=()=>{const k=N.d.filter(x=>x.iz).length;return aran(k*2.5);};
function kazan(){if(N.bitti)return;N.bitti=true;const k0=N.d.filter(x=>x.iz).length;let rb=D.g.robot;N.d.forEach(x=>{if(x.iz&&rb>0){x.iz=false;rb--;}});const k=N.d.filter(x=>x.iz).length,a=topla(),tem=k0===0?Math.round(N.is.ode*.35):0,kum=Math.round((N.is.ode+N.ganimet)*.08*D.g.kumbara),bak=Math.round((N.is.ode+N.ganimet)*.1*tk('baklava',N.tok)),top=N.is.ode+N.ganimet+tem+kum+bak;D.para+=top;gunGec();D.biten++;const h=N.is.hik,s=N.is;if(h)D.bolum++;yanUret();kaydet();ses.cal('kazan');
  const fin=h&&D.bolum===HIKAYE.length;
  pencere(`<h2>${fin?'Balina battı!':'Sızdın, aldın, çıktın!'}</h2>${h?`<p class="hk">${s.s}</p>`:''}<ul class="fis"><li>İş ücreti<b>${tl(s.ode)}</b></li>${N.ganimet?`<li>Kasalar<b>${tl(N.ganimet)}</b></li>`:''}${tem?`<li>Hayalet primi, hiç iz yok<b>${tl(tem)}</b></li>`:`<li>Kalan ayak izi: ${k}<b>Aranma +${a}</b></li>`}${kum?`<li>Kumbara<b>${tl(kum)}</b></li>`:''}${bak?`<li>Baklava bereketi<b>${tl(bak)}</b></li>`:''}<li class="tp">Toplam<b>${tl(top)}</b></li></ul>${fin?'<p>Hikâye bitti, ama gece bitmez. Yan işler zorlaşarak sürüyor.</p>':''}`,[['Odaya dön',donus,'ana']]);}
function yakalan(){N.bitti=true;if(bul)bul.kapat();const a=topla()+aran(12);kaydet();ses.cal('yakala');pencere(`<h2>Bağlantı koptu!</h2><p>İz 100 oldu, seni ağdan attılar. Aranma <b>+${a}</b>. İş hâlâ listede duruyor.</p><p>İpucu: ${ras(['Buz, izi hemen düşürür.','Bekçinin oku gideceği yeri gösterir. Bir tur beklemek bazen yeter.','Daha iyi bir bilgisayar, mini oyunlarda izi yavaşlatır.','Kedi hatalarını siler.'])}</p>`,[['Odaya dön',donus,'ana']]);}
function birakis(){topla();N.bitti=true;kaydet();donus();}
function donus(){perde(()=>{const e=ag;mod='oda';ag=null;N=null;ses.gerilim=false;sur.x=sur.y=0;e&&e.sil();ust();altOda();},()=>{
  if(D.aranma>=100){const c=Math.round(D.para*(.4-.1*D.g.kapi));D.para-=c;D.aranma=35;kaydet();ust();ses.cal('alarm');pencere(`<h2>Kapı çalıyor!</h2><p>Siber polis baskın yaptı. Avukat masrafı <b>${tl(c)}</b> tuttu. Eşyaların sende kaldı.</p><p>Aranma yükselince uyu, ayak izlerini sil.</p>`,[['Dersimi aldım',null,'ana']]);}
  else haberVer();
  kaydet();});}

// ---- dokunma ----
const pr=new Map();let tas=0,bx=0,by=0,ara=0;const v3=new THREE.Vector3();
const ekr=p=>{v3.set(p[0],p[1],p[2]).project(kam);return [(v3.x+1)/2*innerWidth,(1-v3.y)/2*innerHeight];};
cv.addEventListener('pointerdown',e=>{ses.baslat();cv.setPointerCapture(e.pointerId);pr.set(e.pointerId,[e.clientX,e.clientY]);if(pr.size===1){tas=0;bx=e.clientX;by=e.clientY;}else tas=99;ara=0;});
cv.addEventListener('pointermove',e=>{const p=pr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
  if(pr.size===2){const [a,b]=[...pr.values()],m=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ara&&m)sur.zum=kis(sur.zum*ara/m,.6,1.7);ara=m;return;}
  tas=Math.max(tas,Math.hypot(e.clientX-bx,e.clientY-by));if(tas<9)return;
  if(mod!=='ag'){sur.x=kis(sur.x-dx*.004,-.5,.5);sur.y=kis(sur.y+dy*.003,-.28,.35);}else{const k=18*sur.zum/innerHeight*1.4;sur.x=kis(sur.x-dx*k,-8,8);sur.y=kis(sur.y-dy*k*1.3,-30,10);}});
const birak=e=>{const v=pr.delete(e.pointerId);if(!v||e.type!=='pointerup'||tas>=9)return;const x=e.clientX,y=e.clientY;
  const yak=(L,r)=>{let i=-1,m=r;L.forEach((p,n)=>{const [a,b]=ekr(p),d=Math.hypot(a-x,b-y);if(d<m){m=d;i=n;}});return i;};
  if(mod==='ag'&&N){const i=yak(N.d.map(d=>[d.x,d.y+.35,d.z]),64);if(i>=0)yuru(i);}
  else if(mod==='oda'&&!mesgul){if($('#kagit').classList.contains('acik'))return kapat();if(bolme!=='oda'){const K=evs().pin.filter(p=>p.kapi),n=yak(K.map(p=>[p.p[0],1.6,-4]),34);if(n>=0)return pinGit(K[n]);const f=yer3(x,y);if(f){ses.cal('tik');evs().git(f[0],f[1]);}return;}const A=Object.keys(oda.noktalar).filter(k=>k!=='kedi'||D.g.kedi>0),kp3=oda.kedi.position,i=yak(A.map(k=>k==='kedi'?[kp3.x,.6,kp3.z]:oda.noktalar[k]),32);if(i<0){const f=yer3(x,y);if(f){ses.cal('tik');oda.git(f[0],f[1]);if(!D.gor.kalk){D.gor.kalk=1;soz('Bilgisayara dokununca yine oturursun.');}}return;}const b=A[i];if(b==='kedi'){if(D.g.kedi){mir=1.6;ses.cal('mir');soz('Mırrrr…');}}else if(b==='is'&&!oda.ayakta)git(b);else{ses.cal('tik');oda.git(...oda.durak[b],()=>{if(b==='is')oda.otur();git(b);});}}};
cv.addEventListener('pointerup',birak);cv.addEventListener('pointercancel',birak);
cv.addEventListener('wheel',e=>{if(mod==='ag')sur.zum=kis(sur.zum*(1+e.deltaY*.001),.6,1.7);},{passive:true});
document.addEventListener('visibilitychange',()=>{ses.duraklat(document.hidden);if(document.hidden)kaydet();});
addEventListener('pointerdown',()=>ses.baslat(),{capture:true});
// Android geri tuşu
window.geri=()=>{if($('#pencere').classList.contains('acik'))return true;if(bul){$('#bulmaca header button').click();return true;}if($('#kagit').classList.contains('acik')){kapat();return true;}if(mod==='oda'&&bolme!=='oda'){odayaGec('oda');return true;}if(mod==='okul'){soz('Zil çalmadan çıkamazsın!');return true;}if(mod==='ag'){if(N&&!N.bitti)pencere('<h2>Bağlantıyı keselim mi?</h2><p>İş listede kalır, ama para yok.</p>',[['Devam et',null,'ana'],['Çık',()=>birakis()]]);return true;}return false;};
addEventListener('keydown',e=>{if(e.key==='Escape')window.geri();});

if(!D.yan.length)yanUret();ses.ayar(D.ses);oda.guncelle(esya());ust();altOda();requestAnimationFrame(kare);
document.fonts.ready.then(()=>{$('#yukle').classList.add('git');setTimeout(()=>$('#yukle').remove(),600);
  acilis();});
if(location.hash==='#test')window.__o={get D(){return D;},get N(){return N;},get bul(){return bul;},get mod(){return mod;},get bolme(){return bolme;},kodOku,kodYeni,get ev(){return evs();},get mesgul(){return mesgul;},okulSayfa,sorular,yuru,oda,ust,isler,dukkan,dal,kazan,ekr,ren,mesafe,set(g){Object.assign(D,g);oda.guncelle(esya());ust();}};
