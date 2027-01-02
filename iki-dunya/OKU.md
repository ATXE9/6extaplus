# İki Dünya

Blok tarzı 3D mobil savaş oyunu (Android, yatay ekran, internetsiz çalışır).

- `www/` oyunun kendisi. Denge ve süre ayarları: `www/js/ayarlar.js`
- `www/videos/` final videoları. Aynı adla değiştirilebilir.
- `android/` oyunu tam ekran açan Android kabuğu
- `./apk-yap.sh` APK'yı `cikti/IkiDunya.apk` olarak derler

Bilgisayarda denemek için: `cd www && python3 -m http.server`, sonra `http://localhost:8000`.
Tuşlar: WASD, fareyle sürükle, Boşluk (zıpla/kanat), F (vur), E (bomba).

İlk derlemede `android/test.keystore` oluşur ve depoya eklenmez. Farklı anahtarla imzalanan
APK eskisinin üstüne kurulmaz; önce eski sürümü kaldırın veya aynı anahtarı kullanın.

## Hiçhan'ın sarayı

İki dünya çarpışınca çıkan "Devam Et" bu bölümü açar (`www/js/saray.js`). Ara sahne videoları
`www/videos/` içine şu adlarla konunca kendiliğinden oynar, yoksa yerlerine kısa yazı çıkar:
`son_yeni_evren.mp4` (saraydan önce), `saray_imparator.mp4` (25 muhafızdan sonra),
`son_zafer.mp4` (Hiçhan yenilince). Son savaş: `www/js/patron.js`

## Oyun modları (2.0)

Ana menüdeki **Ayarlar** düğmesinden mod, zorluk, süre ve müzik seçilir; seçimler telefonda saklanır. Kod: `www/js/modlar.js`.

- **Bomba Savaşı:** asıl oyun ve Hiçhan'ın sarayına giden hikâye.
- **Kuşatma:** dalgalara karşı köyün kristalini koru. Dalga sayısı süreye göre artar, son dalgada Hiçhan gelir. Rekor zorluk ve süreye göre tutulur.
- **Hiçhan Sensin:** Vur, Çek, Yağdır ve Darbe güçleriyle iki dünyanın kristalini süre bitmeden kır.
- **Öbür Taraf:** hafızasını yitiren başkanın hikâyesi. Üç yolda altışar görev var; süre, kaç karar verileceğini belirler (1 dakikada 1, 20 dakikada 14).
  - Demirci yolu: taç eritilir, yıllar sonra barış evreninde krallığın kılıcı dövülür. Son: Kralın Demircisi.
  - İntikam yolu: turuncu paltoluyla iki aşamalı dövüş. Son: Hesaplaşma.
  - Dostluk yolu: Hiçhan birlikte yenilir, başkan kapsülde yıllarca uyur, sonra kralı Boşluk Avcısı'ndan korur. Son: Kralın Muhafızı.

## Hikâyeler ekranı (2.1)

Ana menüdeki **Hikâyeler** ana hikâyeyi ve paralel hikâyeyi bölüm bölüm gösterir; açılan bölümler buradan başlatılır. İlerleme `iki-dunya-sonlar` kaydında tutulur (demirci, birlik, hesap, demirci2, birlik2, zafer). Hepsi bitince Büyük Son açılır.

## Hikâye bölümleri ve Halka Yarışı (2.2)

- Hikâyenin bütün metinleri ve görev sıraları `www/js/hikaye.js` dosyasında. Ana hikâye: Önsöz, Bomba Savaşı, Enkaz, Hiçhan'ın sarayı, Taht odası, Yeni kral. Paralel hikâye: Uyanış, Kralın Demircisi, Hesaplaşma, Gerçek mektup, Yıllar sonra.
- Hikâyenin ana fikri: savaşı iki tarafa da sahte mektup yollayan Hiçhan başlattı.
- `www/js/yaris.js`: Halka Yarışı mini oyunu. Parkur `dunya.js` içindeki `PARKUR` listesidir; her turda halkalar küçülür ve kaymaya başlar. Rekor zorluk ve süreye göre tutulur.

## Atölye (2.3)

Ana menüdeki **Atölye** üç bölümden oluşur. Kod: `www/js/atolye.js` (ekranlar) ve `www/js/ozel.js` (kayıt biçimi, oynanış, düzenleyici, mod kuralları).

- **Bölümlerim:** beş hazır yerden birinin üstüne blok, düşman, yıldız, kapı, köylü konur. Dört hedef var. Süre ve zorluk Ayarlar'dakiyle aynıdır. Kayıtta tabandan farklı bloklar tutulur; `dunya.js` içindeki taban haritalar (köy, gece çayırı, barış) değişirse eski bölümler kayar.
- **Dokularım:** her blok 16x16 çizilir ya da fotoğraftan alınır, sekiz boş blok (34-41) oyuncunundur. Dokular bütün modlarda görünür.
- **Modlarım:** hız, zıplama, yer çekimi, can gibi kurallar. Açık mod bütün modlarda geçerlidir, o sırada rekor kaydedilmez. Bir bölüme kendi modu bağlanabilir.
- **Paylaşım:** bölüm, doku ve mod `IKD1` ile başlayıp nokta ile biten bir koda dönüşür. Bölüm kodu, içinde kullanılan kendi dokularını da taşır.

## Boss ve Karakter (2.4)

Atölye'nin iki yeni sekmesi. Seçenekler, kayıt denetimi ve boss davranışı: `www/js/boss.js`; modeller: `www/js/karakter.js` (`GIYSI.boss`, `GIYSI.oyuncu`).

- **Boss:** görünüm, renk, boy, can, hız, vuruş ve 11 güç seçilir. "Dövüş" boş bir arenada denetir. Düzenleyicide Nesneler ve düşmanlar listesinden bölüme konur (en çok 4). Bölüm kodu boss'u da taşır.
- **Karakter:** renkler, başlık türü ve yüz, mont önü, mont sırtı için 16x16 çizim. Oyuncunun kendi karakteriyle oynadığı modlarda görünür; videolar değişmez.

## Hayatta Kalma ve Boss Kulesi (2.5)
- İkisi de Ayarlar'daki oyun modları arasında. Süre ve zorluk ikisinde de geçerli, rekorlar her süre ve zorluk için ayrı saklanır.
- `www/js/hayat.js`: ada her oyunda değişir (`dunya.js` içinde `adaKur`). Süre gece sayısını belirler (10 dakika 5 gece). Vur'a basılı tutunca blok kırılır, Koy seçili bloğu koyar, Yap eşya yapar. Gölgeler yolu kapanınca duvarı yıkar, kapıdan yalnız oyuncu geçer, fenerin yakınında gölge çıkmaz. Son gece Gece Kralı gelir.
- `www/js/bosskule.js`: süre kat sayısını belirler (10 dakika 10 kat). Boss listesi, güçler (`GUCLER`) ve arenalar (`dunya.js` içinde `arenaKur`) buradan değişir. Oyuncunun Atölye'de yaptığı boss'lar her üç kattan birine karışır, son kat Kule Efendisi'dir.

## Zemin Çöküyor ve Saklambaç (2.6)
- Ayarlar'daki oyun modlarıdır. Turlar seçilen süre dolana kadar sürer, zorluk rakipleri ayarlar.
- `www/js/zemin.js`: sekiz yarışçı, üst üste dört kat (`dunya.js` içinde `zeminKur`). Basılan blok çatlar ve düşer, turun ikinci yarısında bloklar kendiliğinden de düşer. Vur hasar vermez, iter.
- `www/js/sakla.js`: her turda saklanma ya da arama seçilir. Kılıklar `KILIK` listesindedir. Saklanan arada bir ıslık çalar, taş atıp arayıcıları başka yere çekebilir.

## Büyük Turnuva (2.7)
- `www/js/turnuva.js`: 30'ar kişilik iki takım, her tur `OYUN` listesinden başka bir mini oyun: Zemin Çöküyor, İtiş Kakış, Sıcak Bomba, Kristal Kapma, Boss Dalgası, Gölge Gecesi, Saklambaç. Finalde tek kişi kalır.
- Raunt sayısı 2 ya da 15 (`raunt`), süre bir raundun uzunluğunu, zorluk botları (`ZOR`) belirler. Yeni oyun eklemek için `OYUN` listesine `oz`, `kur`, `isle` ve `bot` yazmak yeter.
- 59 bot toplu çizilir (`turnuvaGorsel`), her biri için ayrı model kurulmaz.
- 2.8: Bomba Savaşı, Kuşatma, Hiçhan Sensin ve Öbür Taraf kısa raunt olarak eklendi (`tsavas`, `tkusat`, `thic`, `tlider`). Toplam 12 oyun.
- 2.9: İtiş Kakış, Sıcak Bomba, Kristal Kapma, Boss Dalgası ve Gölge Gecesi Ayarlar'da tek başına da seçilir (`MODLAR` içinde `tek`). Raunt sayısını süre belirler (`TEKSAY`).
- 2.9.1: Halka Yarışı turnuvadan çıkarıldı, tek başına mod olarak duruyor. Turnuvada 11 oyun var.

## Gece Kralı (3.0)
- Ana hikâyenin yedinci bölümü, Hikâyeler ekranından açılır (`gkral`). `www/js/gece.js`: üç fener, avluda üç güneş parçası, sahte taht. Harita `dunya.js` içinde `kaleKur`.
- Süre gölge sayısını ve Gece Kralı'nın canını, zorluk vuruş gücünü belirler. Düşünce o kısımdan, savaşta Gece Kralı canının %6'sını geri alır.
- Geliş animasyonu `www/videos/gece_kral.mp4` (3.1). Son, oyunun içinde güneşin doğuşuyla biter, videosu yoktur.

## Grafik ve oynanış yenilemesi (4.0)
- `www/js/grafik.js`: bloklara pişen güneş gölgesi, sallanan çim, bulut, güneş, fener halesi. Ayarlar'da Grafik: Düşük, Orta, Yüksek. Parlama süzgeci yalnız Yüksek'te.
- `www/js/saran.js`: vuruş serisi, öfke/hız/kalkan, gökten inen sandık, turnuva ve Zemin Çöküyor'da güç kutusu, saklambaçta cesaret puanı, 51 yıldız, rütbeler ve izler. Yeni hedef eklemek için `YILDIZ` listesine bak.
- Moda özel: Hayatta Kalma'da kızıl ay, Boss Kulesi'nde kusursuz kat, Halka Yarışı'nda turbo, Hiçhan Sensin'de 5'li seride bütün güçler hazır.
- Açık mod varken yıldız sayılmaz. Atölye bölümlerinde seri ve sandık yoktur.

## Karakter yenilemesi (4.1)
- `www/js/karakter.js`: `kumasMat` pikselli kumaş dokusu, kenar ışığı, parlayan göz, metal ışıltısı ve göz kırpmayı verir. Kutunun 9. değeri türüdür: `ISIK`, `GOZ`, `METAL`.
- `uzuv` dirsekli kol ve dizli bacak, `pelerin` savrulan pelerin üretir. Uzaktaki karakterlerin kolu bacağı tek parça çizilir.
- 4.2: `sade` küçük ayrıntıları ayıklar, doku yumuşatıldı, tek parça çizim daha yakından başlar.
- Ana karakterin tasarımı videolardaki gibi kalır; yalnız ayrıntısı arttı. Hiçhan ve Gece Kralı da videodaki hallerine bağlıdır.

## Meydan Savaşı ve Gece Kralı Sensin (5.0)
- `www/js/meydan.js` (`meydan`): 30'a 30, üç bayrak, üç emir (`EMIR`). Ordunun büyüklüğünü süre (`ORDU`), karşı tarafın gücünü zorluk (`MZ`) belirler. Bayrağı çok olan taraf karşı orduyu eritir. Yarıda `hicGel` ile üçüncü taraf olarak (`takim` 2) Hiçhan'ın muhafızları iner. Askerler toplu çizilir (`meydanGorsel`), harita `dunya.js` içinde `meydanKur`.
- `www/js/geceben.js` (`karanlik`): oyuncu Gece Kralı. Fener ve gece sayısını süre (`FENER`, `GECE`), köylüleri zorluk (`GZ`) belirler. Söndürülen her fener güç ve daha çok gölge asker verir, fenerciler yeniden yakar.
- İki modda füze, takla ve bomba düğmeleri emir ya da güç düğmesi olur (`ozGuc`, `ana.js` içinde `IKON`).

## Site (tarayıcı sürümü)
- Her sürüm hem APK hem site olarak verilir.
- `./site-yap.sh` oyunu `cikti/site` içine kurar. `www/` aynen kullanılır, üstüne `site/` içindeki tam ekran düğmesi ve klavye, fare desteği eklenir.
