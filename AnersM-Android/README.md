# AnersM · Android

AnersM Chrome eklentisinin (v3.8.0) tasarımını ve söz motorunu, **YouTube Music'in üstünde duran** bir Android uygulamasına taşır.

- Android'in "Üzerinde göster" izniyle diğer uygulamaların üstüne çizer.
- YouTube Music'in medya oturumunu (şarkı, kapak, konum, çalıyor/duraklatıldı) "Bildirim erişimi" ile okur; bildirimlerin içeriğine bakmaz.
- Sözleri LRCLIB'den bulur, **kelime kelime** karaoke olarak gösterir; isteğe bağlı Türkçe çeviri ekler (Google Çeviri).
- Kapaktan akan arka plan (Akış / Aurora / Kapak / Sade), Aners paleti, Lora + Inter yazı tipleri eklentidekiyle aynı koddur.
- Üç görünüm: **Çubuk** (tek satır), **Kart** (kapak + söz + kumanda), **Tam ekran** (eklentinin AnersM ekranı).
- İstediğin an kapatırsın: kartın ✕ düğmesi, uygulamadaki **Durdur**, bildirimdeki **Kapat**, ya da hızlı ayarlar panelindeki **AnersM** düğmesi.

## APK'yı derleme

Üç yoldan biri:

1. **GitHub Actions (bilgisayar gerekmez):** bu klasörü bir GitHub deposuna yükle (`.github` klasörü dahil). *Actions → APK derle → Run workflow* de. Bitince sayfanın altındaki **AnersM-apk** dosyasını indir.
2. **Android Studio:** klasörü aç → *Build → Build APK(s)*. APK: `app/build/outputs/apk/release/app-release.apk`.
3. **Komut satırı:** JDK 17 + Android SDK (platform 34) kuruluyken `./gradlew assembleRelease`.

APK debug anahtarıyla imzalanır; doğrudan telefona kurulabilir ("bilinmeyen kaynaklardan yükleme" izni gerekir).

## İlk kurulum (telefonda)

1. **Üzerinde göster** → AnersM'e izin ver.
2. **Bildirim erişimi** → AnersM'i aç.
   Android 13+ ve APK'yı dışarıdan kurduysan bu satır gri olabilir: *Uygulama bilgisi → ⋮ → Kısıtlanmış ayarlara izin ver*, sonra tekrar dene.
3. **Bildirimler** (Android 13+) → izin ver (Kapat/Gizle/Kilitle düğmeleri için).
4. *(İsteğe bağlı)* **Kullanım erişimi** → AnersM yalnızca YouTube Music ekrandayken görünür, başka uygulamaya geçince saklanır.
5. **Başlat**'a bas, YouTube Music'te bir şarkı çal. Çalan şarkı yokken görünüme bakmak için **Önizleme**.

Pil kısıtlaması çok sıkı olan telefonlarda (bazı Xiaomi/Huawei/Samsung ayarları) AnersM'i pil optimizasyonundan hariç tut; yoksa sistem arka plandaki servisi kapatabilir.

## Eklentiden farkları (neler yok)

Mobilde YouTube Music sayfasının içine girilemediği için sayfayı yeniden temalamak, ses analizi (ritimle atan arka plan, dalga formu), Mix/crossfade, ekolayzer, Karaoke (vokal azaltma), Replay/dinleme özeti, Plak/Dergi/Sinema düzenleri **yoktur**. Sesi YouTube Music çalar; AnersM yalnızca okur ve gösterir. Kelime zamanları LRCLIB satır zamanlarından üretilir (kaynakta kelime zamanı varsa o kullanılır). Sözler telefondaki oynatma konumuna bağlı ilerler; kayma olursa tam ekranda **− / +** ile 0,25 sn'lik adımlarla düzeltilir (şarkıya özel hatırlanır).

## Yapı

```
app/src/main/java/app/anersm/overlay/
  OverlayService.java   ön plan servisi + yüzen pencere + sürükleme + bildirim
  MediaWatcher.java     MediaSessionManager: şarkı / kapak / konum
  MediaListener.java    bildirim erişimi için boş dinleyici
  MainActivity.java     izinler ve ayarlar ekranı (WebView)
  Net.java, Prefs.java, Perms.java, AssetServer.java, OverlayTile.java
app/src/main/assets/
  overlay/   çubuk · kart · tam ekran (engine.js = eklentiden alınan söz/palet/WebGL kodu)
  app/       uygulama ekranı (eklentinin açılır penceresiyle aynı tasarım)
  fonts/     Inter + Lora (SIL OFL 1.1)
```

Yazı tipleri SIL Open Font License 1.1 altındadır (`assets/fonts/OFL-*.txt`). YouTube Music, Google LLC'nin markasıdır; AnersM bağımsız bir projedir.
