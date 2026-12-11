package app.kitapmodu;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.widget.Toast;

/** Ön plan servisi: kağıt katmanını diğer uygulamaların üstünde tutar. */
public class BookService extends Service {
    static final String ACTION_STOP = "app.kitapmodu.STOP";
    static final String ACTION_HIDE = "app.kitapmodu.HIDE";
    private static final String CHANNEL = "kitap";
    private static final int NOTIF_ID = 3;

    static volatile BookService instance;
    static volatile boolean running;

    private WindowManager wm;
    private PaperView paper;
    private CoverView cover;
    private boolean hidden;

    /* sayfa çevirme */
    private final Handler main = new Handler(Looper.getMainLooper());
    private Usage usage;
    private String launcherPkg = "";
    private String prevPkg;
    private String prevCls;
    private PageFlipView flipView;
    private final Runnable poll = new Runnable() {
        @Override
        public void run() {
            if (!running) return;
            try {
                checkForeground();
            } catch (Exception ignored) { }
            main.postDelayed(this, 250);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Kitap Modu", NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String a = intent == null ? null : intent.getAction();
        if (ACTION_STOP.equals(a)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (a == null) startForegroundCompat(); // startForegroundService() bunu 5 sn içinde ister
        if (!running) {
            if (a != null) { stopSelf(); return START_NOT_STICKY; }
            startUp();
            return START_NOT_STICKY;
        }
        if (ACTION_HIDE.equals(a)) {
            hidden = !hidden;
            if (paper != null) paper.setVisibility(hidden ? View.GONE : View.VISIBLE);
            refreshNotification();
        }
        return START_NOT_STICKY;
    }

    private void startUp() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, "Kitap Modu: önce \"Üzerinde göster\" iznini ver", Toast.LENGTH_LONG).show();
            stopSelf();
            return;
        }
        running = true;
        instance = this;
        paper = new PaperView(this);
        wm.addView(paper, params(false));
        if (Prefs.on(this, Prefs.COVER)) playCover();
        usage = new Usage(this);
        launcherPkg = Usage.launcher(this);
        main.postDelayed(poll, 400);
    }

    private static WindowManager.LayoutParams params(boolean touchable) {
        int f = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED;
        if (!touchable) f |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, f, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START;
        if (Build.VERSION.SDK_INT >= 28) {
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        // Android 12+: dokunuşların alttaki uygulamaya geçebilmesi için katman en fazla %80 opak olabilir.
        if (!touchable) lp.alpha = 0.8f;
        return lp;
    }

    /** Deri kapak soldan menteşeli gibi açılır, sonra kaldırılır. */
    private void playCover() {
        cover = new CoverView(this);
        try {
            wm.addView(cover, params(true));
        } catch (Exception e) {
            cover = null;
            return;
        }
        final CoverView cv = cover;
        cv.setCameraDistance(9000 * getResources().getDisplayMetrics().density);
        cv.setPivotX(0f);
        cv.post(new Runnable() {
            @Override
            public void run() {
                cv.setPivotY(cv.getHeight() / 2f);
                cv.animate()
                        .setStartDelay(450)
                        .setDuration(1100)
                        .rotationY(-100f)
                        .alpha(0.0f)
                        .setInterpolator(new AccelerateDecelerateInterpolator())
                        .withEndAction(new Runnable() {
                            @Override
                            public void run() {
                                removeCover();
                            }
                        })
                        .start();
            }
        });
    }

    /** Öne gelen uygulama/ekran değiştiyse sayfa çevir. */
    private void checkForeground() {
        if (!Prefs.on(this, Prefs.FLIP) || !Usage.granted(this)) return;
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null && !pm.isInteractive()) return;
        String[] now = usage.latest();
        if (now == null) return;
        String pkg = now[0], cls = now[1];
        if (pkg == null || pkg.equals(getPackageName()) || pkg.equals("com.android.systemui")) return;
        boolean first = prevPkg == null;
        boolean appChanged = !pkg.equals(prevPkg);
        boolean screenChanged = !appChanged && !cls.isEmpty() && !cls.equals(prevCls);
        prevPkg = pkg;
        prevCls = cls;
        if (first) return;
        if (appChanged) flip(!pkg.equals(launcherPkg));            // ana ekrana dönüş: geri çevir
        else if (screenChanged && Prefs.on(this, Prefs.INNER)) flip(true);
    }

    /** Sayfa çevirme animasyonunu oynat (ileri: sağdan sola, geri: soldan sağa). */
    void flip(boolean forward) {
        if (hidden || flipView != null || cover != null) return;
        final PageFlipView v = new PageFlipView(this, forward, PaperView.paperColor(Prefs.get(this, Prefs.WARMTH)));
        try {
            wm.addView(v, params(true));
        } catch (Exception e) {
            return;
        }
        flipView = v;
        v.play(760, () -> removeFlip());
    }

    private void removeFlip() {
        if (flipView == null) return;
        try {
            wm.removeView(flipView);
        } catch (Exception ignored) { }
        flipView = null;
    }

    private void removeCover() {
        if (cover == null) return;
        try {
            wm.removeView(cover);
        } catch (Exception ignored) { }
        cover = null;
    }

    /** Uygulama ekranında ayar değişince çağrılır. */
    void reload() {
        if (paper != null) paper.reload();
    }

    @Override
    public void onDestroy() {
        running = false;
        instance = null;
        main.removeCallbacksAndMessages(null);
        removeCover();
        removeFlip();
        if (paper != null) {
            try {
                wm.removeView(paper);
            } catch (Exception ignored) { }
            paper = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    /* ---------------- bildirim ---------------- */

    private PendingIntent action(String a, int code) {
        Intent i = new Intent(this, BookService.class).setAction(a);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification buildNotification() {
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Icon ic = Icon.createWithResource(this, R.drawable.ic_stat);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(Color.rgb(139, 90, 43))
                .setContentTitle(hidden ? "Kitap Modu · gizli" : "Kitap Modu açık")
                .setContentText("Ayarlar için dokun")
                .setOngoing(true)
                .setShowWhen(false)
                .setContentIntent(open)
                .addAction(new Notification.Action.Builder(ic, hidden ? "Göster" : "Gizle", action(ACTION_HIDE, 1)).build())
                .addAction(new Notification.Action.Builder(ic, "Kapat", action(ACTION_STOP, 2)).build())
                .build();
    }

    private void refreshNotification() {
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NOTIF_ID, buildNotification());
    }

    private void startForegroundCompat() {
        Notification n = buildNotification();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID, n);
        }
    }
}
