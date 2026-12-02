package app.anersm.overlay;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONException;
import org.json.JSONObject;

/** Ayarlar: tek bir JSON olarak SharedPreferences'ta durur; hem uygulama ekranı hem yüzen pencere aynısını okur. */
final class Prefs {
    private static final String FILE = "anersm";
    private static final String KEY = "settings";

    private Prefs() {}

    static JSONObject defaults() {
        JSONObject o = new JSONObject();
        try {
            o.put("mode", "card");       // pill | card | full : açılış görünümü
            o.put("size", "m");          // kart genişliği: s | m | l
            o.put("bg", "flow");         // flow | aurora | cover | still
            o.put("font", "serif");      // serif | sans
            o.put("scale", 1.0);         // söz boyutu
            o.put("blur", 8);            // komşu satırların derinlik bulanıklığı (px)
            o.put("translate", false);   // satır altında Türkçe çeviri
            o.put("opacity", 1.0);       // pencere saydamlığı
            o.put("onlyYtm", true);      // yalnızca YouTube Music ekrandayken göster
            o.put("anySource", false);   // YouTube Music dışındaki müzik uygulamaları da
            o.put("lock", false);        // dokunuşları alttaki uygulamaya geçir
        } catch (JSONException ignored) { }
        return o;
    }

    static JSONObject get(Context c) {
        JSONObject out = defaults();
        try {
            String raw = prefs(c).getString(KEY, null);
            if (raw != null) {
                JSONObject saved = new JSONObject(raw);
                java.util.Iterator<String> it = saved.keys();
                while (it.hasNext()) {
                    String k = it.next();
                    out.put(k, saved.get(k));
                }
            }
        } catch (JSONException ignored) { }
        return out;
    }

    static synchronized void patch(Context c, JSONObject p) {
        JSONObject cur = get(c);
        try {
            java.util.Iterator<String> it = p.keys();
            while (it.hasNext()) {
                String k = it.next();
                cur.put(k, p.get(k));
            }
        } catch (JSONException ignored) { }
        prefs(c).edit().putString(KEY, cur.toString()).apply();
    }

    /** Pencerenin son yeri (piksel). {x, y} ya da null. */
    static int[] getPos(Context c, String mode) {
        SharedPreferences p = prefs(c);
        if (!p.contains("x_" + mode)) return null;
        return new int[]{p.getInt("x_" + mode, 0), p.getInt("y_" + mode, 0)};
    }

    static void setPos(Context c, String mode, int x, int y) {
        prefs(c).edit().putInt("x_" + mode, x).putInt("y_" + mode, y).apply();
    }

    private static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }
}
