package app.kitapmodu;

import android.content.Context;
import android.content.SharedPreferences;

/** Ayarlar. Değerler 0-100 arası yüzde. */
final class Prefs {
    private Prefs() {}

    static final String PAPER = "paper";     // kağıt rengi yoğunluğu
    static final String WARMTH = "warmth";   // beyaz kağıt → eski sararmış kağıt
    static final String GRAIN = "grain";     // doku (lif, gren)
    static final String VIGNETTE = "vignette"; // kenar kararması
    static final String SPINE = "spine";     // cilt gölgesi ve sayfa kenarları
    static final String COVER = "cover";     // açılışta kapak animasyonu
    static final String FLIP = "flip";       // uygulama değişince sayfa çevir
    static final String INNER = "inner";     // uygulama içinde ekran değişince de çevir

    static SharedPreferences sp(Context c) {
        return c.getSharedPreferences("kitap", Context.MODE_PRIVATE);
    }

    static int get(Context c, String k) {
        return sp(c).getInt(k, def(k));
    }

    static boolean on(Context c, String k) {
        return sp(c).getBoolean(k, true);
    }

    static void set(Context c, String k, int v) {
        sp(c).edit().putInt(k, v).apply();
    }

    static void set(Context c, String k, boolean v) {
        sp(c).edit().putBoolean(k, v).apply();
    }

    private static int def(String k) {
        switch (k) {
            case PAPER: return 45;
            case WARMTH: return 55;
            case GRAIN: return 50;
            case VIGNETTE: return 40;
            default: return 50;
        }
    }
}
