# Kitap Modu · Android

Telefonun ekranını eski bir kitabın sayfası gibi gösterir. "Üzerinde göster" izniyle tüm uygulamaların üstüne
yarı saydam bir kağıt katmanı çizer:

- Sıcak kağıt rengi (beyazdan sararmış sayfaya ayarlanabilir)
- Lif ve gren dokusu
- Kenar gölgesi
- Solda cilt gölgesi, sağda üst üste binmiş sayfa kenarları
- Açarken deri kapağın açılma animasyonu
- **Sayfa çevirme:** başka uygulamaya geçince / uygulama açınca sayfa sağdan sola çevrilir, ana ekrana dönünce geri çevrilir;
  istenirse uygulama içinde ekran (activity) değişince de. İsteğe bağlı **Kullanım erişimi** gerekir. Uygulama içindeki
  sekmeler çoğu uygulamada ayrı ekran olmadığı için her zaman algılanamaz.

Katman dokunulmazdır; tüm dokunuşlar alttaki uygulamaya geçer. Bunun için Android 12+ katmanın en fazla %80 opak
olmasını ister, bu yüzden pencere %80 saydamlıkla çizilir.

İzinler: **Üzerinde göster**, (Android 13+) **Bildirimler** ve sayfa çevirme için isteğe bağlı **Kullanım erişimi**.

## Derleme

GitHub Actions (`.github/workflows/kitap-apk.yml`) her değişiklikte APK'yı derler: *Actions → Kitap Modu APK derle →*
sayfanın altındaki **KitapModu-apk**. Yerelde: JDK 17 + Android SDK 34 ile `./gradlew assembleRelease`.
