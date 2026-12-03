# Rity — Rize'yi yürüyerek keşfet

Rize ilinin tamamını (yaklaşık 97 × 92 km) birinci şahıs gezebildiğin bir Android oyunu (Godot 4.5).

## Haritada neler var
- **Arazi:** Copernicus GLO-30 yükseklik verisi, 25 m çözünürlük. Kaçkarlar, vadiler ve sahil gerçek şekliyle.
- **Bitki örtüsü:** ESA WorldCover 2021 (10 m). Orman, çay bahçeleri, yayla, kayalık ve kar.
- **Yollar, binalar, dereler, köy adları, zirveler:** Overture Maps (OpenStreetMap tabanlı). Yaklaşık 127 bin bina ve 27 bin yol.

## Klasörler
- `rity/` — Godot projesi (`rity/data/` hazır harita verisi)
- `tools/` — harita verisini üreten Python betikleri (`tools/build_all.sh <çalışma klasörü>`)

## Kontroller
- Sol yarı: joystick ile yürü. Sağ yarı: kaydırarak etrafa bak.
- KOŞ / ZIPLA düğmeleri.
- HARİTA: haritaya dokun ve ışınlan, ya da listeden bir yer seç.
- ⚙: grafik kalitesi (Düşük / Orta / Yüksek) ve bakış hassasiyeti.

## APK üretme
```
cd rity
godot --headless --import
GODOT_ANDROID_KEYSTORE_RELEASE_PATH=... GODOT_ANDROID_KEYSTORE_RELEASE_USER=... \
GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD=... godot --headless --export-release "Android" ../build/Rity.apk
```

Veri lisansları: © OpenStreetMap katkıcıları (ODbL), Overture Maps Foundation, Copernicus DEM © DLR/Airbus (ESA), ESA WorldCover © ESA.
