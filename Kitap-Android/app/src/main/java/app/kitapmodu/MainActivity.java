package app.kitapmodu;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.Switch;
import android.widget.TextView;

/** Tek ekranlık ayar sayfası: izin, Başlat/Durdur ve kağıt ayarları (değişiklikler anında uygulanır). */
public class MainActivity extends Activity {
    private static final int INK = Color.rgb(59, 38, 20);
    private static final int BROWN = Color.rgb(139, 90, 43);

    private final Handler main = new Handler(Looper.getMainLooper());
    private Button mainBtn;
    private Button permBtn;
    private TextView status;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        ScrollView sv = new ScrollView(this);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        int p = dp(22);
        col.setPadding(p, dp(36), p, dp(36));
        sv.addView(col);

        TextView h = text("Kitap Modu", 32, true);
        h.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
        col.addView(h);
        TextView sub = text("Telefonunun ekranını eski bir kitabın sayfası gibi gösterir. Dokunuşlar alttaki uygulamaya geçer.", 15, false);
        sub.setPadding(0, dp(6), 0, dp(18));
        col.addView(sub);

        status = text("", 15, false);
        status.setPadding(0, 0, 0, dp(12));
        col.addView(status);

        permBtn = button("1. \"Üzerinde göster\" izni ver", false);
        permBtn.setOnClickListener(v -> startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + getPackageName()))));
        col.addView(permBtn);

        mainBtn = button("Kitabı aç", true);
        mainBtn.setOnClickListener(v -> toggle());
        col.addView(mainBtn);

        col.addView(section("Sayfa"));
        col.addView(slider("Kağıt rengi", Prefs.PAPER));
        col.addView(slider("Sararmışlık", Prefs.WARMTH));
        col.addView(slider("Kağıt dokusu", Prefs.GRAIN));
        col.addView(slider("Kenar gölgesi", Prefs.VIGNETTE));

        col.addView(section("Kitap"));
        col.addView(toggleRow("Cilt gölgesi ve sayfa kenarları", Prefs.SPINE));
        col.addView(toggleRow("Açarken kapak animasyonu", Prefs.COVER));

        TextView note = text("Kapatmak için buradan \"Kitabı kapat\"a ya da bildirimdeki Kapat düğmesine bas. Bildirimdeki Gizle, katmanı geçici olarak saklar.", 13, false);
        note.setAlpha(0.75f);
        note.setPadding(0, dp(22), 0, 0);
        col.addView(note);

        setContentView(sv);
    }

    @Override
    protected void onResume() {
        super.onResume();
        refresh();
    }

    private void toggle() {
        if (BookService.running) {
            stopService(new Intent(this, BookService.class));
        } else if (!Settings.canDrawOverlays(this)) {
            permBtn.performClick();
            return;
        } else {
            if (Build.VERSION.SDK_INT >= 33
                    && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
            }
            startForegroundService(new Intent(this, BookService.class));
        }
        main.postDelayed(this::refresh, 300);
    }

    private void refresh() {
        boolean perm = Settings.canDrawOverlays(this);
        permBtn.setVisibility(perm ? View.GONE : View.VISIBLE);
        boolean on = BookService.running;
        mainBtn.setText(on ? "Kitabı kapat" : "Kitabı aç");
        status.setText(!perm ? "Başlamadan önce \"Üzerinde göster\" iznini ver."
                : on ? "Kitap açık. Ayarları değiştirdikçe sayfa anında güncellenir."
                : "Hazır. \"Kitabı aç\"a bas.");
    }

    private void apply() {
        BookService s = BookService.instance;
        if (s != null) s.reload();
    }

    /* ---------------- küçük arayüz yardımcıları ---------------- */

    private int dp(float v) {
        return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()));
    }

    private TextView text(String s, float sp, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(INK);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    private TextView section(String s) {
        TextView t = text(s, 18, true);
        t.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
        t.setPadding(0, dp(26), 0, dp(4));
        return t;
    }

    private Button button(String s, boolean primary) {
        Button b = new Button(this);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(16);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(14));
        if (primary) {
            g.setColor(BROWN);
            b.setTextColor(Color.WHITE);
        } else {
            g.setColor(Color.TRANSPARENT);
            g.setStroke(dp(1.5f), BROWN);
            b.setTextColor(BROWN);
        }
        b.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(52));
        lp.topMargin = dp(8);
        b.setLayoutParams(lp);
        return b;
    }

    private View slider(String label, final String key) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.VERTICAL);
        row.setPadding(0, dp(10), 0, 0);
        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        TextView l = text(label, 15, false);
        top.addView(l, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));
        final TextView val = text("", 14, false);
        val.setGravity(Gravity.END);
        val.setAlpha(0.7f);
        top.addView(val);
        row.addView(top);
        SeekBar sb = new SeekBar(this);
        sb.setMax(100);
        int v = Prefs.get(this, key);
        sb.setProgress(v);
        val.setText("%" + v);
        sb.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar s, int p, boolean fromUser) {
                val.setText("%" + p);
                if (!fromUser) return;
                Prefs.set(MainActivity.this, key, p);
                apply();
            }

            @Override
            public void onStartTrackingTouch(SeekBar s) { }

            @Override
            public void onStopTrackingTouch(SeekBar s) { }
        });
        row.addView(sb);
        return row;
    }

    private View toggleRow(String label, final String key) {
        Switch sw = new Switch(this);
        sw.setText(label);
        sw.setTextSize(15);
        sw.setTextColor(INK);
        sw.setChecked(Prefs.on(this, key));
        sw.setPadding(0, dp(10), 0, dp(10));
        sw.setOnCheckedChangeListener((b, on) -> {
            Prefs.set(MainActivity.this, key, on);
            apply();
        });
        return sw;
    }
}
