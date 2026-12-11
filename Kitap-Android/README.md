# Kitap Modu · Android

Telefonun ekranını eski bir kitabın sayfası gibi gösterir. "Üzerinde göster" izniyle tüm uygulamaların üstüne
yarı saydam bir kağıt katmanı çizer:

- Sıcak kağıt rengi (beyazdan sararmış sayfaya ayarlanabilir)
- Lif ve gren dokusu
- Kenar gölgesi
- Solda cilt gölgesi, sağda üst üste binmiş sayfa kenarları
- Açarken deri kapağın açılma animasyonu

Katman dokunulmazdır; tüm dokunuşlar alttaki uygulamaya geçer. Bunun için Android 12+ katmanın en fazla %80 opak
olmasını ister, bu yüzden pencere %80 saydamlıkla çizilir.

İzinler: yalnızca **Üzerinde göster** ve (Android 13+) **Bildirimler**.

## Derleme

GitHub Actions (`.github/workflows/kitap-apk.yml`) her değişiklikte APK'yı derler: *Actions → Kitap Modu APK derle →*
sayfanın altındaki **KitapModu-apk**. Yerelde: JDK 17 + Android SDK 34 ile `./gradlew assembleRelease`.
