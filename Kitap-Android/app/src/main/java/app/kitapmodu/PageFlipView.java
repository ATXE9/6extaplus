package app.kitapmodu;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.view.View;
import android.view.animation.DecelerateInterpolator;

/**
 * Sayfa çevirme animasyonu. Sayfa sağ kenardan kalkıp sola doğru kıvrılarak geçer ("ileri"),
 * ya da soldan sağa ("geri", ana ekrana dönerken). Altta yeni açılan uygulama görünür.
 */
final class PageFlipView extends View {
    interface Done {
        void done();
    }

    private final Paint back = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint shade = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint cast = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint under = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path page = new Path();
    private final Path flap = new Path();
    private final boolean forward;
    private float p; // 0 → 1
    private int paperColor;

    PageFlipView(Context c, boolean forward, int paperColor) {
        super(c);
        this.forward = forward;
        this.paperColor = paperColor;
    }

    void play(long ms, final Done done) {
        ValueAnimator va = ValueAnimator.ofFloat(0f, 1f);
        va.setDuration(ms);
        va.setInterpolator(new DecelerateInterpolator(1.3f));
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
    protected void onDraw(Canvas c) {
        int w = getWidth(), h = getHeight();
        if (w == 0) return;
        if (!forward) {
            // Geri: aynı çizimi yatayda aynala.
            c.save();
            c.scale(-1f, 1f, w / 2f, 0f);
        }
        float d = getResources().getDisplayMetrics().density;
        // Katlanma çizgisi sağdan sola kayar; üstü biraz önde (sayfa köşeden kalkıyormuş gibi eğik).
        float fold = w * (1.08f - 1.5f * p);
        float tilt = w * 0.16f * (float) Math.sin(Math.PI * Math.min(1f, p * 1.1f));
        float fTop = fold - tilt, fBot = fold + tilt * 0.4f;

        // 1) Henüz çevrilmemiş eski sayfa: katlanma çizgisinin solu (düz kağıt).
        page.reset();
        page.moveTo(0, 0);
        page.lineTo(Math.max(0, fTop), 0);
        page.quadTo(fold - tilt * 0.2f, h * 0.5f, Math.max(0, fBot), h);
        page.lineTo(0, h);
        page.close();
        under.setColor(paperColor);
        under.setAlpha(245);
        c.drawPath(page, under);

        // 2) Katlanan sayfanın arka yüzü: çizginin sağına, sağ kenara kadar uzanan şerit (aynalanmış).
        float flapW = Math.min(w - fold, w) * 0.55f + 10 * d;
        flap.reset();
        flap.moveTo(fTop, 0);
        flap.lineTo(fTop + flapW * 0.75f, 0);
        flap.quadTo(fold + flapW * 1.05f, h * 0.55f, fBot + flapW, h);
        flap.lineTo(fBot, h);
        flap.quadTo(fold - tilt * 0.2f, h * 0.5f, fTop, 0);
        flap.close();

        // Yeni sayfanın üstüne düşen gölge (şeridin sağında).
        cast.setShader(new LinearGradient(fold + flapW * 0.8f, 0, fold + flapW * 0.8f + 40 * d, 0,
                Color.argb(90, 30, 15, 5), Color.TRANSPARENT, Shader.TileMode.CLAMP));
        c.drawRect(fold, 0, Math.min(w, fold + flapW + 60 * d), h, cast);

        back.setColor(shadeOf(paperColor, 0.93f));
        c.drawPath(flap, back);
        // Kıvrım: katlanma çizgisinde koyu, ortada açık, kenarda tekrar hafif koyu.
        shade.setShader(new LinearGradient(fold, 0, fold + flapW, 0,
                new int[]{Color.argb(110, 60, 35, 12), Color.argb(10, 255, 255, 255), Color.argb(60, 255, 250, 235), Color.argb(70, 60, 35, 12)},
                new float[]{0f, 0.25f, 0.6f, 1f}, Shader.TileMode.CLAMP));
        c.drawPath(flap, shade);

        // Eski sayfada katlanma çizgisine yakın hafif gölge.
        shade.setShader(new LinearGradient(fold - 50 * d, 0, fold, 0,
                Color.TRANSPARENT, Color.argb(70, 40, 20, 6), Shader.TileMode.CLAMP));
        c.drawPath(page, shade);

        if (!forward) c.restore();
    }

    private static int shadeOf(int col, float k) {
        return Color.rgb(Math.round(Color.red(col) * k), Math.round(Color.green(col) * k), Math.round(Color.blue(col) * k));
    }
}
