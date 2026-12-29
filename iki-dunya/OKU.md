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
