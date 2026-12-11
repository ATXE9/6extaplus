package app.kitapmodu;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.view.View;

import java.util.Random;

/**
 * Ekranın üstüne çizilen kağıt: sıcak kağıt rengi, lif/gren dokusu, kenar kararması,
 * soldaki cilt gölgesi ve sağdaki üst üste binmiş sayfa kenarları.
 * Pencere dokunulmaz olduğu için tüm dokunuşlar alttaki uygulamaya geçer.
 */
final class PaperView extends View {
    private final Paint tint = new Paint();
    private final Paint grain = new Paint(Paint.FILTER_BITMAP_FLAG);
    private final Paint vig = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint spine = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint edge = new Paint(Paint.ANTI_ALIAS_FLAG);
    private Bitmap tile;

    private int paper, warmth, grainAmt, vignette;
    private boolean showSpine;

    PaperView(Context c) {
        super(c);
        tile = tile();
        grain.setShader(new BitmapShader(tile, Shader.TileMode.REPEAT, Shader.TileMode.REPEAT));
        edge.setStyle(Paint.Style.STROKE);
        reload();
    }

    void reload() {
        Context c = getContext();
        paper = Prefs.get(c, Prefs.PAPER);
        warmth = Prefs.get(c, Prefs.WARMTH);
        grainAmt = Prefs.get(c, Prefs.GRAIN);
        vignette = Prefs.get(c, Prefs.VIGNETTE);
        showSpine = Prefs.on(c, Prefs.SPINE);
        updateShaders(getWidth(), getHeight());
        invalidate();
    }

    @Override
    protected void onSizeChanged(int w, int h, int ow, int oh) {
        updateShaders(w, h);
    }

    private void updateShaders(int w, int h) {
        if (w <= 0 || h <= 0) return;
        float r = (float) Math.hypot(w / 2.0, h / 2.0);
        int a = Math.round(vignette * 1.6f); // 0..160
        vig.setShader(new RadialGradient(w / 2f, h / 2f, r,
                new int[]{Color.TRANSPARENT, Color.TRANSPARENT, Color.argb(a / 2, 70, 40, 15), Color.argb(a, 50, 28, 10)},
                new float[]{0f, 0.55f, 0.85f, 1f}, Shader.TileMode.CLAMP));
        float sw = w * 0.075f;
        spine.setShader(new LinearGradient(0, 0, sw, 0,
                new int[]{Color.argb(120, 40, 22, 8), Color.argb(45, 60, 35, 12), Color.TRANSPARENT},
                new float[]{0f, 0.35f, 1f}, Shader.TileMode.CLAMP));
    }

    /** Kağıt rengi: sıcaklık 0 → kırık beyaz, 100 → eski sararmış sayfa. */
    private int paperColor() {
        return paperColor(warmth);
    }

    static int paperColor(int warmth) {
        float t = warmth / 100f;
        int r = Math.round(250 + (233 - 250) * t);
        int g = Math.round(246 + (208 - 246) * t);
        int b = Math.round(234 + (160 - 234) * t);
        return Color.rgb(r, g, b);
    }

    @Override
    protected void onDraw(Canvas c) {
        int w = getWidth(), h = getHeight();
        // 1) kağıt rengi
        int col = paperColor();
        tint.setColor(col);
        tint.setAlpha(Math.round(paper * 1.4f)); // 0..140
        c.drawRect(0, 0, w, h, tint);
        // 2) lif ve gren
        if (grainAmt > 0) {
            grain.setAlpha(Math.round(grainAmt * 2.55f));
            c.drawRect(0, 0, w, h, grain);
        }
        // 3) kenar kararması
        if (vignette > 0) c.drawRect(0, 0, w, h, vig);
        // 4) cilt ve sayfa kenarları
        if (showSpine) {
            c.drawRect(0, 0, w * 0.075f, h, spine);
            drawPageEdges(c, w, h);
        }
    }

    /** Sağ kenarda üst üste binmiş sayfalar: ince açık/koyu çizgiler. */
    private void drawPageEdges(Canvas c, int w, int h) {
        float d = getResources().getDisplayMetrics().density;
        int n = 7;
        for (int i = 0; i < n; i++) {
            float x = w - (i * 1.6f + 1f) * d;
            boolean dark = i % 2 == 0;
            edge.setStrokeWidth(0.9f * d);
            edge.setColor(dark ? Color.argb(70 - i * 6, 90, 60, 30) : Color.argb(90 - i * 8, 255, 250, 235));
            c.drawLine(x, h * 0.004f * i, x, h - h * 0.004f * i, edge);
        }
    }

    /** Tekrarlanan kağıt dokusu: rastgele açık/koyu noktalar ve birkaç ince lif. */
    private static Bitmap shared;

    /** Sayfa çevirme animasyonu da aynı dokuyu kullanır. */
    static synchronized Bitmap tile() {
        if (shared == null) shared = makeTile(320, 7);
        return shared;
    }

    private static Bitmap makeTile(int size, long seed) {
        Bitmap b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Random rnd = new Random(seed);
        int[] px = new int[size * size];
        for (int i = 0; i < px.length; i++) {
            float n = (float) rnd.nextGaussian();
            if (n > 0.9f) px[i] = Color.argb(Math.min(60, (int) (n * 22)), 255, 252, 240);
            else if (n < -0.9f) px[i] = Color.argb(Math.min(70, (int) (-n * 26)), 90, 62, 30);
            else px[i] = Color.TRANSPARENT;
        }
        b.setPixels(px, 0, size, 0, 0, size, size);
        Canvas c = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        Path path = new Path();
        for (int i = 0; i < 26; i++) {
            float x = rnd.nextFloat() * size, y = rnd.nextFloat() * size;
            float len = 8 + rnd.nextFloat() * 30;
            float ang = (float) (rnd.nextFloat() * Math.PI * 2);
            path.reset();
            path.moveTo(x, y);
            path.quadTo(x + (float) Math.cos(ang + 0.6) * len / 2, y + (float) Math.sin(ang + 0.6) * len / 2,
                    x + (float) Math.cos(ang) * len, y + (float) Math.sin(ang) * len);
            p.setStrokeWidth(0.6f + rnd.nextFloat() * 0.8f);
            p.setColor(rnd.nextBoolean() ? Color.argb(40, 110, 78, 40) : Color.argb(45, 255, 250, 238));
            c.drawPath(path, p);
        }
        return b;
    }
}
