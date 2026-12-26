const s=h=>`<svg viewBox="0 0 48 48" fill="none" stroke="#241a35" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${h}</svg>`;
export const MALZEME={
 domates:['Domates',s('<path fill="#e8604c" d="M24 14Q43 10 42 28 40 43 24 43 8 43 6 28 5 10 24 14Z"/><path fill="#5f9e62" d="M24 15 16 9 24 10 27 4 28 11 35 10Z"/>')],
 yumurta:['Yumurta',s('<path fill="#fff6e0" d="M24 5Q38 14 38 30 36 44 24 44 12 44 10 30 10 14 24 5Z"/><path d="M17 26q1-7 5-10"/>')],
 biber:['Biber',s('<path fill="#5f9e62" d="M20 14Q30 9 35 18 36 32 14 44 10 40 16 33 21 24 20 14Z"/><path d="M27 13Q26 6 33 5"/>')],
 mercimek:['Mercimek',s('<path fill="#f2a7a0" d="M6 24H42Q40 42 24 42 8 42 6 24Z"/><path fill="#e8904c" d="M9 23Q14 11 24 12 35 11 39 23Z"/><path d="M19 18h.1M27 17h.1M24 21h.1"/>')],
 sogan:['Soğan',s('<path fill="#d9a3cf" d="M24 12Q42 20 40 33 36 43 24 43 12 43 8 33 6 20 24 12Z"/><path d="M24 12Q22 7 25 3M24 13Q14 28 22 42M24 13Q34 28 27 42"/>')],
 yufka:['Yufka',s('<path fill="#f7dca4" d="M5 30Q8 12 24 12 41 12 43 30 40 40 24 40 8 40 5 30Z"/><path d="M12 28q12-9 24 0M15 34q9-5 18 0"/>')],
 peynir:['Peynir',s('<path fill="#f2b544" d="M5 25 34 9Q43 14 43 25V39H5Z"/><path d="M5 25H43"/><circle fill="#fff6e0" cx="16" cy="32" r="3"/><circle fill="#fff6e0" cx="30" cy="33" r="2.500"/>')],
 makarna:['Makarna',s('<path fill="#f7dca4" d="M15 5 20 5 18 43 13 43ZM23 5 27 5 27 43 22 43ZM30 5 35 5 36 43 31 43Z"/><path fill="#e8604c" d="M11 21 38 20 38 28 11 29Z"/>')],
 tereyag:['Tereyağı',s('<path fill="#f8d78e" d="M7 22 32 15 41 21 41 32 17 39 7 33Z"/><path d="M7 22 17 28 41 21M17 28V39"/>')],
 ceviz:['Ceviz',s('<path fill="#b9774a" d="M24 7Q41 9 41 25T24 43Q7 41 7 25T24 7Z"/><path d="M24 7V43M16 16q-4 9 1 18M32 16q4 9-1 18"/>')],
};
export const YEMEK={
 makarna:{ad:'Makarna',f:15,m:['makarna','tereyag','peynir'],e:q=>`Her adımda %${q*10} az iz bırakırsın`},
 menemen:{ad:'Menemen',f:20,m:['sogan','biber','domates','yumurta'],e:q=>`Mini oyunlarda iz %${q*10} yavaş artar`},
 corba:{ad:'Mercimek çorbası',f:25,m:['sogan','mercimek','tereyag'],e:q=>`Bekçiler ${q} tur fazla uyur`},
 borek:{ad:'Nermin Teyze böreği',f:45,m:['yufka','peynir','yumurta','tereyag'],e:q=>`${q} hatanı siler`},
 baklava:{ad:'Ev baklavası',f:60,m:['yufka','ceviz','tereyag'],e:q=>`İşten %${q*10} fazla kazanırsın`},
};
export const HABER=['Balina Holding yeni binasını tanıttı. Kırk katlı bina mahallenin güneşini kapatıyor.','Bir börek tarifi asıl sahibine döndü. Patent iptal edildi.','Parktaki gizli kameralar söküldü. Belediye "haberimiz yoktu" dedi.','Üç aydır ödenmeyen maaşlar bir gecede yattı. Kimse nasıl olduğunu bilmiyor.','Yıkım kararındaki imza sahte çıktı. Mahalle bu gece bayram ediyor.','Balina Holding eski bir mühendisini arıyor. Neden aradığını söylemiyor.','Konuşan ayıcıklar toplatıldı. Bir ayıcık yorum yapmayı reddetti.','Son vapur seferi geri geldi. Kaptan düdüğü iki kez çaldı.','Balina Holding içinde bir sızıntı olduğu konuşuluyor.','Holdingin arşivinden bir anahtar kayboldu.','Kırkıncı katta bir kapı kendiliğinden açıldı. Çatıda kanat sesi duyuldu.','Balina Holding binasında bütün ışıklar söndü.','Balina Holding kapandı. Yerine balık lokantası açılıyor.'];
export const KANAL=['Baykuş belgeseli: "Baykuşlar başını 270 dereceye kadar çevirebilir."','Çizgi film: Kedi yine modemin üstüne yatmış.','Yemek programı: "Hamuru dinlendirin. Siz de dinlenin."','Hava durumu: Gece açık. Sızmak için güzel hava.'];
export const SOHBET=[
 {m:'Yavrum, bu saatte ışığın hâlâ yanıyordu. Ne yapıyorsun sen o bilgisayarda?',c:[['Ödev',{aranma:-4},'"Aferin" dedi, ama gözlüğünün üstünden baktı.'],['Mahalleye yardım',{para:20},'Bir şey demedi. Cebine ₺20 sıkıştırdı.']]},
 {m:'Şu telefonun yazıları küçülmüş. Bir baksana.',c:[['Büyüt',{para:25},'Artık harfler ekrana sığmıyor. Çok mutlu, ₺25 verdi.'],['Sonra bakarım',{},'"Sonra" dedi ve içini çekti.']]},
 {m:'Gençken ben de telgrafhanede çalışırdım. Mors bilir misin?',c:[['Öğret bana',{ing:3,fen:3},'Bir saat tık tık. Fen ve İngilizce notun arttı.'],['Kısa kısa uzun',{aranma:-3},'Kahkahayı bastı.']]},
 {m:'Eski sandıktan bir tül çıktı. İster misin?',c:[['Pelerin olur bundan',{arac:'golge'},'1 Pelerin kazandın.'],['Sende kalsın',{},'Tülü pencereye astı.']]},
 {m:'Kapıcı seni sordu. Gece geç geliyormuşsun.',c:[['Kütüphanedeydim',{aranma:-5},'"Öyle derim" dedi. Seni kolluyor.'],['Ne dedin?',{tur:3},'Uzun uzun anlattı. Türkçe notun bile arttı.']]},
];
