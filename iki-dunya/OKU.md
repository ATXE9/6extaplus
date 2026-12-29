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
`son_zafer.mp4` (Hiçhan yenilince, henüz yok). Son savaş: `www/js/patron.js`
