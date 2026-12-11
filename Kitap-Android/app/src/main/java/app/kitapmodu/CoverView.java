package app.kitapmodu;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.view.View;

/** Açılışta ekranı kaplayan deri kapak; servis onu soldan menteşeli kitap kapağı gibi açar. */
final class CoverView extends View {
    private final Paint bg = new Paint();
    private final Paint frame = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint title = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint hinge = new Paint();

    CoverView(Context c) {
        super(c);
        frame.setStyle(Paint.Style.STROKE);
        frame.setColor(Color.rgb(201, 162, 90));
        title.setColor(Color.rgb(221, 184, 112));
        title.setTextAlign(Paint.Align.CENTER);
        title.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
    }

    @Override
    protected void onSizeChanged(int w, int h, int ow, int oh) {
        bg.setShader(new LinearGradient(0, 0, w, h,
                new int[]{Color.rgb(98, 52, 26), Color.rgb(74, 36, 16), Color.rgb(58, 27, 11)},
                null, Shader.TileMode.CLAMP));
        hinge.setShader(new LinearGradient(0, 0, w * 0.06f, 0,
                new int[]{Color.argb(150, 0, 0, 0), Color.TRANSPARENT}, null, Shader.TileMode.CLAMP));
    }

    @Override
    protected void onDraw(Canvas c) {
        int w = getWidth(), h = getHeight();
        float d = getResources().getDisplayMetrics().density;
        c.drawRect(0, 0, w, h, bg);
        c.drawRect(0, 0, w * 0.06f, h, hinge);
        frame.setStrokeWidth(2.2f * d);
        float m = 22 * d;
        c.drawRoundRect(new RectF(m + w * 0.04f, m, w - m, h - m), 6 * d, 6 * d, frame);
        frame.setStrokeWidth(1f * d);
        float m2 = m + 7 * d;
        c.drawRoundRect(new RectF(m2 + w * 0.04f, m2, w - m2, h - m2), 4 * d, 4 * d, frame);
        title.setTextSize(34 * d);
        c.drawText("Kitap Modu", w * 0.52f, h * 0.42f, title);
        title.setTextSize(15 * d);
        c.drawText("— açılıyor —", w * 0.52f, h * 0.42f + 34 * d, title);
    }
}
