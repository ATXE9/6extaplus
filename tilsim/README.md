# Tılsım Eli

Kamerayla el hareketlerini tanıyıp ekranda büyü efektleri çıkaran özgün Android oyunu (24 büyü).
El algılama telefonda çalışır; görüntü hiçbir yere gönderilmez.

- `web/`: oyun (hareket tanıma `js/gestures.js`, büyüler `js/spells.js`)
- `android/`: oyunu açan ve kamera iznini isteyen Android kabuğu
- `./build.sh`: APK üretir (`build/tilsim-eli.apk`); gerekli paketler dosyanın başında
- `node --test test/gestures.test.mjs`: hareket tanıma testleri

İmza anahtarı (`tilsim.keystore`) ilk derlemede oluşur ve depoya girmez. Farklı anahtarla
imzalanan sürümü kurmadan önce eskisini kaldırmak gerekir.
