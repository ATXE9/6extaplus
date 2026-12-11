package app.kitapmodu;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PointF;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.view.View;
import android.view.animation.PathInterpolator;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Gerçekçi sayfa çevirme. Sayfanın sağ alt köşesi kalkar ve yay çizerek sola gider; katlanma çizgisi
 * köşenin eski ve yeni yerinin orta dikmesidir. Çizgiyi geçen kısım sayfanın arka yüzü olarak
 * (aynalanmış, silik yazılarıyla) kalan sayfanın üstüne katlanır. Altta yeni uygulama görünür.
 * "Geri" yönde aynı çizim yatayda aynalanır.
 */
final class PageFlipView extends View {
    interface Done {
        void done();
    }

    private final boolean forward;
    private final int paperColor;
    private final float d;
    private final int pageNo;

    private final Paint paper = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint grain = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Paint ink = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint num = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint shade = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint drop = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Matrix mirror = new Matrix();
    private final List<RectF> lines = new ArrayList<>();
    private float p; // 0 → 1

    PageFlipView(Context c, boolean forward, int paperColor) {
        super(c);
        this.forward = forward;
        this.paperColor = paperColor;
        this.d = c.getResources().getDisplayMetrics().density;
        this.pageNo = 12 + new Random().nextInt(280);
        grain.setShader(new BitmapShader(PaperView.tile(), Shader.TileMode.REPEAT, Shader.TileMode.REPEAT));
        grain.setAlpha(150);
        num.setTextAlign(Paint.Align.CENTER);
        num.setTypeface(Typeface.create(Typeface.SERIF, Typeface.ITALIC));
        drop.setColor(Color.argb(70, 30, 15, 5));
    }

    void play(long ms, final Done done) {
        ValueAnimator va = ValueAnimator.ofFloat(0f, 1f);
        va.setDuration(ms);
        va.setInterpolator(new PathInterpolator(0.45f, 0.05f, 0.25f, 1f));
        va.addUpdateListener(a -> {
            p = (float) a.getAnimatedValue();
            invalidate();
        });
        va.addListener(new AnimatorListenerAdapter() {
            @Override
            public void onAnimationEnd(Animator animation) {
                done.done();
            }
        });
        va.start();
    }

    @Override
    protected void onSizeChanged(int w, int h, int ow, int oh) {
        // Kitap sayfası gibi yazı satırları: paragraflar, girintiler, kısa son satırlar.
        lines.clear();
        Random r = new Random(pageNo);
        float left = w * 0.12f, right = w * 0.88f;
        float lh = 21 * d, bar = 4.2f * d;
        float y = h * 0.11f;
        // başlık gibi kısa, ortalı bir satır
        float tw = (right - left) * 0.38f;
        lines.add(new RectF(w / 2f - tw / 2, y, w / 2f + tw / 2, y + bar * 1.3f));
        y += lh * 2.2f;
        boolean newPara = true;
        while (y < h * 0.86f) {
            float x0 = newPara ? left + 18 * d : left;
            boolean last = r.nextFloat() < 0.16f;
            float x1 = last ? x0 + (right - x0) * (0.25f + r.nextFloat() * 0.5f) : right;
            lines.add(new RectF(x0, y, x1, y + bar));
            newPara = last;
            y += last ? lh * 1.5f : lh;
        }
    }

    /** Eski sayfayı (kağıt + doku + yazı + sayfa no) çiz. */
    private void drawPage(Canvas c, int w, int h, int color, int inkAlpha) {
        paper.setColor(color);
        c.drawRect(0, 0, w, h, paper);
        c.drawRect(0, 0, w, h, grain);
        ink.setColor(Color.argb(inkAlpha, 55, 38, 22));
        float rr = 2 * d;
        for (RectF l : lines) c.drawRoundRect(l, rr, rr, ink);
        num.setColor(Color.argb(inkAlpha + 30, 80, 55, 30));
        num.setTextSize(13 * d);
        c.drawText(String.valueOf(pageNo), w / 2f, h * 0.94f, num);
    }

    @Override
    protected void onDraw(Canvas c) {
        int w = getWidth(), h = getHeight();
        if (w == 0 || lines.isEmpty()) return;
        if (!forward) {
            c.save();
            c.scale(-1f, 1f, w / 2f, 0f);
        }

        // Köşe O=(w,h) yay çizerek P'ye gider; bitişte sayfa tamamen solda.
        float ox = w, oy = h;
        float px = w - p * 2.1f * w;
        float py = h - (float) Math.sin(Math.PI * p) * h * 0.10f;
        float dx = ox - px, dy = oy - py;
        float len = (float) Math.hypot(dx, dy);
        if (len < 1f) { // henüz kalkmadı: tüm sayfa duruyor
            drawPage(c, w, h, paperColor, 34);
            if (!forward) c.restore();
            return;
        }
        float nx = dx / len, ny = dy / len;          // katlanma çizgisinin normali (O tarafına)
        float mx = (ox + px) / 2f, my = (oy + py) / 2f; // çizgi üzerinde bir nokta

        List<PointF> rect = new ArrayList<>();
        rect.add(new PointF(0, 0));
        rect.add(new PointF(w, 0));
        rect.add(new PointF(w, h));
        rect.add(new PointF(0, h));
        Path stay = toPath(clip(rect, mx, my, -nx, -ny));   // kalan eski sayfa
        Path lifted = toPath(clip(rect, mx, my, nx, ny));   // kalkan kısım (orijinal yerinde)

        // Yansıma matrisi: X' = X - 2((X-M)·n)n
        float k = 2f * (mx * nx + my * ny);
        mirror.setValues(new float[]{
                1 - 2 * nx * nx, -2 * nx * ny, k * nx,
                -2 * nx * ny, 1 - 2 * ny * ny, k * ny,
                0, 0, 1});
        Path flap = new Path();
        lifted.transform(mirror, flap);

        float fade = p > 0.85f ? (1f - p) / 0.15f : 1f;

        // 1) Kalan eski sayfa
        c.save();
        c.clipPath(stay);
        drawPage(c, w, h, paperColor, 34);
        c.restore();

        // 2) Yeni sayfa üstünde, kıvrımın yanında yumuşak gölge
        float sh = 34 * d * (0.4f + 0.6f * (float) Math.sin(Math.PI * Math.min(1f, p * 1.2f)));
        shade.setShader(new LinearGradient(mx, my, mx + nx * sh, my + ny * sh,
                Color.argb(Math.round(95 * fade), 35, 18, 6), Color.TRANSPARENT, Shader.TileMode.CLAMP));
        c.save();
        c.clipPath(lifted);
        c.drawRect(0, 0, w, h, shade);
        c.restore();

        // 3) Katlanan kısmın kalan sayfaya düşen gölgesi
        c.save();
        c.translate(-3 * d, 4 * d);
        drop.setAlpha(Math.round(60 * fade));
        c.drawPath(flap, drop);
        c.restore();

        // 4) Arka yüz: aynalanmış, biraz daha koyu kağıt ve içinden silik görünen yazılar
        c.save();
        c.clipPath(flap);
        c.save();
        c.concat(mirror);
        drawPage(c, w, h, darker(paperColor, 0.94f), 13);
        c.restore();
        // kıvrım ışığı: çizgide koyu, hemen yanında parlak şerit, uca doğru hafif gölge
        float span = Math.max(40 * d, len * 0.5f);
        shade.setShader(new LinearGradient(mx, my, mx - nx * span, my - ny * span,
                new int[]{Color.argb(120, 70, 42, 16), Color.argb(70, 255, 252, 240), Color.argb(0, 255, 255, 255), Color.argb(55, 60, 35, 12)},
                new float[]{0f, 0.12f, 0.55f, 1f}, Shader.TileMode.CLAMP));
        c.drawRect(-w, -h, 2 * w, 2 * h, shade);
        c.restore();

        if (!forward) c.restore();
    }

    /** Çokgeni yarı düzleme kırp: (X-M)·n >= 0 olan taraf kalır (Sutherland–Hodgman, tek kenar). */
    private static List<PointF> clip(List<PointF> poly, float mx, float my, float nx, float ny) {
        List<PointF> out = new ArrayList<>();
        int n = poly.size();
        for (int i = 0; i < n; i++) {
            PointF a = poly.get(i), b = poly.get((i + 1) % n);
            float da = (a.x - mx) * nx + (a.y - my) * ny;
            float db = (b.x - mx) * nx + (b.y - my) * ny;
            if (da >= 0) out.add(a);
            if ((da >= 0) != (db >= 0)) {
                float t = da / (da - db);
                out.add(new PointF(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
            }
        }
        return out;
    }

    private static Path toPath(List<PointF> pts) {
        Path path = new Path();
        for (int i = 0; i < pts.size(); i++) {
            if (i == 0) path.moveTo(pts.get(i).x, pts.get(i).y);
            else path.lineTo(pts.get(i).x, pts.get(i).y);
        }
        path.close();
        return path;
    }

    private static int darker(int col, float k) {
        return Color.rgb(Math.round(Color.red(col) * k), Math.round(Color.green(col) * k), Math.round(Color.blue(col) * k));
    }
}
