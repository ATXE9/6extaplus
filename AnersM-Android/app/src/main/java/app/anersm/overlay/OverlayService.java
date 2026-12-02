package app.anersm.overlay;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.Icon;
import android.hardware.display.DisplayManager;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Display;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;

/**
 * AnersM'in kalbi: ön plan servisi. Diğer uygulamaların üstünde (SYSTEM_ALERT_WINDOW) bir WebView penceresi tutar,
 * bu pencerede eklentinin söz motoru ve cam tasarımı çalışır. Şarkı bilgisini MediaWatcher'dan alır.
 */
public class OverlayService extends Service {
    private static final String TAG = "AnersM.Overlay";
    static final String ACTION_STOP = "app.anersm.overlay.STOP";
    static final String ACTION_HIDE = "app.anersm.overlay.HIDE";
    static final String ACTION_LOCK = "app.anersm.overlay.LOCK";
    static final String ACTION_SHARE = "app.anersm.overlay.SHARE";
    private static final String CHANNEL = "anersm_overlay";
    private static final int NOTIF_ID = 7;

    /** Uygulama ekranının canlı durumu göstermesi için (aynı süreç). */
    static volatile OverlayService instance;
    static volatile boolean running;
    static volatile String nowTitle = "";
    static volatile String nowArtist = "";
    static volatile String nowPkg = "";
    static volatile String nowArtData = "";
    static volatile int nowArtVersion = 0;
    /** Uygulama ekranındaki "Önizleme" düğmesi: servis henüz açık değilse, açılınca önizleme başlasın. */
    static volatile boolean pendingDemo = false;

    private final Handler main = new Handler(Looper.getMainLooper());
    private WindowManager wm;
    private DragFrame root;
    private WebView web;
    private WindowManager.LayoutParams lp;
    private MediaWatcher watcher;

    private JSONObject settings = new JSONObject();
    private String mode = "card";
    private String modeSetting = "card";
    private boolean attached;
    private boolean pageReady;
    private boolean hiddenByUser;
    private boolean hasSession;
    private boolean noAccess;
    private boolean playing;
    private String trackStamp = "";
    private String artStamp = "";
    private String lastTrackJs = "";
    private String lastArtJs = "";
    private String lastStateJs = "";
    private long demoUntil;

    /* Paylaş modu: şarkı paylaşımla gelir, konumu kendi saatimiz tutar. */
    private boolean manual;
    private boolean manualPlaying;
    private long manualBaseMs;
    private long manualAnchor;
    private int shareReq;

    /* ====================================================== yaşam döngüsü */

    @Override
    public void onCreate() {
        super.onCreate();
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        NotificationChannel ch = new NotificationChannel(CHANNEL, "AnersM", NotificationManager.IMPORTANCE_LOW);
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
        boolean share = ACTION_SHARE.equals(a);
        if (a == null || share) startForegroundCompat(); // startForegroundService() ile gelen her çağrı bunu 5 sn içinde ister
        if (share) {
            if (!running) startUp();
            if (running) handleShare(intent.getStringExtra(Intent.EXTRA_TEXT), intent.getStringExtra(Intent.EXTRA_SUBJECT));
            return START_NOT_STICKY;
        }
        if (!running) {
            if (a != null) { // eski bir bildirim düğmesi: servis zaten kapalı
                stopSelf();
                return START_NOT_STICKY;
            }
            startUp();
            return START_NOT_STICKY;
        }
        if (ACTION_HIDE.equals(a)) {
            hiddenByUser = !hiddenByUser;
            updateVisibility();
            refreshNotification();
        } else if (ACTION_LOCK.equals(a)) {
            try {
                JSONObject p = new JSONObject();
                p.put("lock", !settings.optBoolean("lock", false));
                Prefs.patch(this, p);
            } catch (JSONException ignored) { }
            applySettings();
        }
        return START_NOT_STICKY;
    }

    private void startUp() {
        if (!Perms.overlay(this)) {
            Toast.makeText(this, "AnersM: önce \"Üzerinde göster\" iznini ver", Toast.LENGTH_LONG).show();
            stopSelf();
            return;
        }
        running = true;
        instance = this;
        settings = Prefs.get(this);
        modeSetting = mode = settings.optString("mode", "card");
        createUi();
        // Bildirim erişimi yok: şarkı, YouTube Music'ten "Paylaş" ile gelir (handleShare).
        OverlayTile.refresh(this);
    }

    @Override
    public void onDestroy() {
        running = false;
        instance = null;
        main.removeCallbacksAndMessages(null);
        if (watcher != null) watcher.stop();
        detachWindow();
        destroyWeb();
        nowTitle = "";
        nowArtist = "";
        nowPkg = "";
        nowArtData = "";
        nowArtVersion++;
        OverlayTile.refresh(this);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        if (running) applyMode(mode);
    }

    /* ====================================================== pencere */

    @SuppressWarnings("SetJavaScriptEnabled")
    private void createUi() {
        pageReady = false;
        web = new WebView(getApplicationContext());
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override
            public boolean onLongClick(View v) {
                return true;
            }
        });
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new Bridge(), "AnersMNative");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return AssetServer.intercept(OverlayService.this, r);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                Log.w(TAG, "render process gone");
                main.post(new Runnable() {
                    @Override
                    public void run() {
                        if (running) rebuildUi();
                    }
                });
                return true;
            }
        });

        root = new DragFrame(this);
        root.host = new DragFrame.Host() {
            @Override
            public boolean canDrag(float yPx) {
                if ("pill".equals(mode)) return true;
                return "card".equals(mode) && yPx < 104 * dens();
            }

            @Override
            public void onDrag(float dx, float dy) {
                moveBy(Math.round(dx), Math.round(dy));
            }

            @Override
            public void onDragEnd() {
                Prefs.setPos(OverlayService.this, mode, lp.x, lp.y);
            }
        };
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        lp = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                        | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS
                        | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START;
        lp.setTitle("AnersM");
        if (Build.VERSION.SDK_INT >= 28) {
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        applyMode(mode);
        web.loadUrl(AssetServer.BASE + "overlay/overlay.html");
    }

    private void rebuildUi() {
        detachWindow();
        destroyWeb();
        createUi();
    }

    private void destroyWeb() {
        if (root != null) root.removeAllViews();
        if (web != null) {
            try {
                web.stopLoading();
                web.removeJavascriptInterface("AnersMNative");
                web.destroy();
            } catch (Exception ignored) { }
            web = null;
        }
        root = null;
        pageReady = false;
    }

    private float dens() {
        return getResources().getDisplayMetrics().density;
    }

    private int[] screenPx() {
        DisplayMetrics dm = new DisplayMetrics();
        Display d = ((DisplayManager) getSystemService(DISPLAY_SERVICE)).getDisplay(Display.DEFAULT_DISPLAY);
        d.getRealMetrics(dm);
        return new int[]{dm.widthPixels, dm.heightPixels};
    }

    private static int clamp(int v, int lo, int hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private void applyMode(String m) {
        mode = m;
        if (lp == null) return;
        int[] sc = screenPx();
        float d = dens();
        if ("full".equals(m)) {
            lp.width = sc[0];
            lp.height = sc[1];
            lp.x = 0;
            lp.y = 0;
        } else {
            int screenWdp = Math.round(sc[0] / d);
            int wDp, hDp;
            if ("pill".equals(m)) {
                wDp = Math.min(380, screenWdp - 8);
                hDp = 72;
            } else {
                String sz = settings.optString("size", "m");
                int base = "s".equals(sz) ? 320 : "l".equals(sz) ? 400 : 360;
                wDp = Math.min(base, screenWdp - 8);
                hDp = 262;
            }
            lp.width = Math.round(wDp * d);
            lp.height = Math.round(hDp * d);
            int[] pos = Prefs.getPos(this, m);
            if (pos == null) {
                int x = (sc[0] - lp.width) / 2;
                int y = "pill".equals(m) ? sc[1] - lp.height - Math.round(190 * d) : Math.round(sc[1] * 0.26f);
                pos = new int[]{x, y};
            }
            lp.x = clamp(pos[0], 0, Math.max(0, sc[0] - lp.width));
            lp.y = clamp(pos[1], 0, Math.max(0, sc[1] - lp.height));
        }
        applyLockFlags();
        if (attached) updateWindow();
        sendLayout();
    }

    private void applyLockFlags() {
        if (lp == null) return;
        boolean lock = settings.optBoolean("lock", false) && !"full".equals(mode);
        float op = (float) Math.max(0.3, Math.min(1.0, settings.optDouble("opacity", 1.0)));
        if (lock) {
            lp.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            // Android 12+: 0.8'den opak bir pencere altına dokunuş geçirmez
            lp.alpha = Math.min(op, 0.8f);
        } else {
            lp.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            lp.alpha = op;
        }
    }

    private void moveBy(int dx, int dy) {
        if (lp == null || !attached) return;
        int[] sc = screenPx();
        lp.x = clamp(lp.x + dx, 0, Math.max(0, sc[0] - lp.width));
        lp.y = clamp(lp.y + dy, 0, Math.max(0, sc[1] - lp.height));
        updateWindow();
    }

    private void updateWindow() {
        try {
            wm.updateViewLayout(root, lp);
        } catch (Exception e) {
            Log.w(TAG, "update failed: " + e);
        }
    }

    private void attachWindow() {
        if (attached || root == null || !pageReady) return;
        try {
            wm.addView(root, lp);
            attached = true;
            web.onResume();
            pushSnapshot();
            js("AnersM.event({t:'vis',on:true})");
        } catch (Exception e) {
            Log.w(TAG, "addView failed: " + e);
            Toast.makeText(this, "AnersM: pencere açılamadı (üzerinde göster izni?)", Toast.LENGTH_LONG).show();
            stopSelf();
        }
    }

    private void detachWindow() {
        if (!attached) return;
        attached = false;
        try {
            js("AnersM.event({t:'vis',on:false})");
            wm.removeViewImmediate(root);
            if (web != null) web.onPause();
        } catch (Exception e) {
            Log.w(TAG, "removeView failed: " + e);
        }
    }

    private void updateVisibility() {
        boolean want = running && pageReady && !hiddenByUser && (hasSession || demoActive());
        if (want) attachWindow();
        else detachWindow();
    }

    /* ====================================================== medya olayları */

    private boolean demoActive() {
        return demoUntil > SystemClock.elapsedRealtime();
    }

    /** Önizleme: çalan şarkı olmadan da pencerenin nasıl göründüğünü 30 saniye gösterir. */
    void startDemo() {
        demoUntil = SystemClock.elapsedRealtime() + 30_000;
        js("AnersM.event({t:'demo',on:true})");
        updateVisibility();
        main.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (running && demoUntil != 0 && !demoActive()) {
                    demoUntil = 0;
                    js("AnersM.event({t:'demo',on:false})");
                    updateVisibility();
                }
            }
        }, 30_500);
    }

    private void handleSession(String pkg, boolean noAcc) {
        if (pkg != null) demoUntil = 0;
        hasSession = pkg != null;
        noAccess = noAcc;
        nowPkg = pkg == null ? "" : pkg;
        if (!hasSession) {
            nowTitle = "";
            nowArtist = "";
            lastTrackJs = "";
            lastArtJs = "";
            lastStateJs = "";
            trackStamp = "";
            artStamp = "";
            playing = false;
            nowArtData = "";
            nowArtVersion++;
        }
        js(sessionJs());
        updateVisibility();
        refreshNotification();
    }

    private String sessionJs() {
        return "AnersM.event({t:'session',on:" + hasSession + ",noAccess:" + noAccess + ",pkg:" + JSONObject.quote(nowPkg) + "})";
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }

    private void handleMetadata(MediaMetadata m) {
        String title = nz(m.getString(MediaMetadata.METADATA_KEY_TITLE));
        if (title.isEmpty()) title = nz(m.getString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE));
        String artist = nz(m.getString(MediaMetadata.METADATA_KEY_ARTIST));
        if (artist.isEmpty()) artist = nz(m.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST));
        if (artist.isEmpty()) artist = nz(m.getString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE));
        String album = nz(m.getString(MediaMetadata.METADATA_KEY_ALBUM));
        long dur = m.getLong(MediaMetadata.METADATA_KEY_DURATION);
        String stamp = title + "\u0001" + artist + "\u0001" + album + "\u0001" + dur;
        if (!stamp.equals(trackStamp)) {
            trackStamp = stamp;
            artStamp = "";
            lastArtJs = "";
            nowArtData = "";
            nowArtVersion++;
            nowTitle = title;
            nowArtist = artist;
            lastTrackJs = "AnersM.event({t:'track',title:" + JSONObject.quote(title)
                    + ",artist:" + JSONObject.quote(artist)
                    + ",album:" + JSONObject.quote(album)
                    + ",dur:" + (dur > 0 ? String.valueOf(dur / 1000.0) : "0") + "})";
            js(lastTrackJs);
            refreshNotification();
        }
        if (!stamp.equals(artStamp)) loadArt(m, stamp);
    }

    private void handlePlayback(PlaybackState s) {
        boolean pl = s != null && s.getState() == PlaybackState.STATE_PLAYING;
        long pos = 0;
        float speed = 1f;
        if (s != null) {
            pos = Math.max(0, s.getPosition());
            speed = s.getPlaybackSpeed() > 0 ? s.getPlaybackSpeed() : 1f;
            if (pl) {
                long dt = SystemClock.elapsedRealtime() - s.getLastPositionUpdateTime();
                if (dt > 0 && dt < 3_600_000L) pos += (long) (dt * speed);
            }
        }
        playing = pl;
        lastStateJs = "AnersM.event({t:'state',playing:" + pl + ",pos:" + (pos / 1000.0) + ",speed:" + speed + "})";
        js(lastStateJs);
    }

    /* ====================================================== paylaş modu */

    private static final java.util.regex.Pattern VIDEO_ID =
            java.util.regex.Pattern.compile("(?:[?&]v=|youtu\\.be/|/shorts/)([A-Za-z0-9_-]{11})");

    /** Paylaşılan metinden şarkıyı bulur: bağlantıdaki video kimliğiyle YouTube oEmbed'den başlık ve sanatçı. */
    private void handleShare(String text, String subject) {
        final int req = ++shareReq;
        String all = nz(text) + " " + nz(subject);
        java.util.regex.Matcher mt = VIDEO_ID.matcher(all);
        if (!mt.find()) {
            // Bağlantı yoksa metnin kendisini "Şarkı - Sanatçı" gibi kullan.
            String t = nz(subject).isEmpty() ? nz(text).trim() : nz(subject).trim();
            if (t.isEmpty()) return;
            startManual(t, "", null);
            return;
        }
        String page = "https://www.youtube.com/watch?v=" + mt.group(1);
        String url = "https://www.youtube.com/oembed?format=json&url=" + android.net.Uri.encode(page);
        Net.get(this, url, 7 * 86400, new Net.Done() {
            @Override
            public void done(final int status, final String body) {
                main.post(new Runnable() {
                    @Override
                    public void run() {
                        if (!running || req != shareReq) return;
                        String title = "", artist = "", thumb = null;
                        if (status >= 200 && status < 300) {
                            try {
                                JSONObject o = new JSONObject(body);
                                title = o.optString("title", "");
                                artist = o.optString("author_name", "");
                                thumb = o.optString("thumbnail_url", null);
                            } catch (JSONException ignored) { }
                        }
                        if (title.isEmpty()) {
                            Toast.makeText(OverlayService.this, "AnersM: şarkı adı bulunamadı (internet?)", Toast.LENGTH_LONG).show();
                            return;
                        }
                        startManual(title, artist, thumb);
                    }
                });
            }
        });
    }

    private void startManual(String title, String artist, String thumb) {
        manual = true;
        demoUntil = 0;
        hiddenByUser = false;
        hasSession = true;
        noAccess = false;
        nowPkg = "share";
        String stamp = "share\u0001" + title + "\u0001" + artist;
        trackStamp = stamp;
        artStamp = "";
        lastArtJs = "";
        nowArtData = "";
        nowArtVersion++;
        nowTitle = title;
        nowArtist = artist;
        js(sessionJs());
        lastTrackJs = "AnersM.event({t:'track',title:" + JSONObject.quote(title)
                + ",artist:" + JSONObject.quote(artist) + ",album:\"\",dur:0})";
        js(lastTrackJs);
        setManual(0, true);
        if (thumb != null && !thumb.isEmpty()) loadArtUri(thumb, stamp);
        updateVisibility();
        refreshNotification();
    }

    private long manualPos() {
        long p = manualBaseMs;
        if (manualPlaying) p += SystemClock.elapsedRealtime() - manualAnchor;
        return Math.max(0, p);
    }

    private void setManual(long posMs, boolean play) {
        manualBaseMs = Math.max(0, posMs);
        manualAnchor = SystemClock.elapsedRealtime();
        manualPlaying = play;
        playing = play;
        lastStateJs = manualStateJs();
        js(lastStateJs);
    }

    private String manualStateJs() {
        return "AnersM.event({t:'state',playing:" + manualPlaying + ",pos:" + (manualPos() / 1000.0) + ",speed:1})";
    }

    private void loadArtUri(final String uri, final String stamp) {
        Net.IO.execute(new Runnable() {
            @Override
            public void run() {
                String data = null;
                try {
                    byte[] b = Net.fetchBytes(OverlayService.this, uri);
                    Bitmap src = b == null ? null : BitmapFactory.decodeByteArray(b, 0, b.length);
                    if (src != null) data = toDataUrl(src);
                } catch (Throwable t) {
                    Log.w(TAG, "art failed: " + t);
                }
                if (data == null) return;
                final String d = data;
                main.post(new Runnable() {
                    @Override
                    public void run() {
                        if (!running || !stamp.equals(trackStamp)) return;
                        artStamp = stamp;
                        nowArtData = d;
                        nowArtVersion++;
                        lastArtJs = "AnersM.event({t:'art',data:" + JSONObject.quote(d) + "})";
                        js(lastArtJs);
                    }
                });
            }
        });
    }

    private void loadArt(final MediaMetadata m, final String stamp) {
        final Bitmap bm = MediaWatcher.firstBitmap(m);
        final String uri = bm == null ? MediaWatcher.firstUri(m) : null;
        if (bm == null && uri == null) return;
        Net.IO.execute(new Runnable() {
            @Override
            public void run() {
                String data = null;
                try {
                    Bitmap src = bm;
                    if (src == null) {
                        byte[] b = Net.fetchBytes(OverlayService.this, uri);
                        if (b != null) src = BitmapFactory.decodeByteArray(b, 0, b.length);
                    }
                    if (src != null) data = toDataUrl(src);
                } catch (Throwable t) {
                    Log.w(TAG, "art failed: " + t);
                }
                if (data == null) return;
                final String d = data;
                main.post(new Runnable() {
                    @Override
                    public void run() {
                        if (!running || !stamp.equals(trackStamp)) return;
                        artStamp = stamp;
                        nowArtData = d;
                        nowArtVersion++;
                        lastArtJs = "AnersM.event({t:'art',data:" + JSONObject.quote(d) + "})";
                        js(lastArtJs);
                    }
                });
            }
        });
    }

    private static String toDataUrl(Bitmap src) {
        Bitmap s = src;
        if (s.getConfig() == Bitmap.Config.HARDWARE) {
            Bitmap c = s.copy(Bitmap.Config.ARGB_8888, false);
            if (c != null) s = c;
        }
        int w = s.getWidth(), h = s.getHeight();
        float k = Math.min(1f, 480f / Math.max(w, h));
        Bitmap b = k < 1f ? Bitmap.createScaledBitmap(s, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), true) : s;
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 86, o);
        return "data:image/jpeg;base64," + Base64.encodeToString(o.toByteArray(), Base64.NO_WRAP);
    }

    /* ====================================================== WebView ile konuşma */

    private void js(final String code) {
        main.post(new Runnable() {
            @Override
            public void run() {
                if (web != null && pageReady) web.evaluateJavascript(code, null);
            }
        });
    }

    private void pushSettings() {
        js("AnersM.event({t:'settings',s:" + settings + "})");
    }

    private void sendLayout() {
        if (!pageReady || lp == null) return;
        float d = dens();
        int top = 0, bottom = 0;
        try {
            int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
            if (id > 0) top = getResources().getDimensionPixelSize(id);
            boolean land = getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
            if (!land) {
                int nm = getResources().getIdentifier("config_navBarInteractionMode", "integer", "android");
                int navMode = nm > 0 ? getResources().getInteger(nm) : 0;
                if (navMode == 2) {
                    bottom = Math.round(24 * d);
                } else {
                    int nid = getResources().getIdentifier("navigation_bar_height", "dimen", "android");
                    if (nid > 0) bottom = getResources().getDimensionPixelSize(nid);
                }
            }
        } catch (Exception ignored) { }
        js("AnersM.event({t:'layout',mode:" + JSONObject.quote(mode)
                + ",top:" + Math.round(top / d) + ",bottom:" + Math.round(bottom / d)
                + ",w:" + Math.round(lp.width / d) + ",h:" + Math.round(lp.height / d) + "})");
    }

    private void pushSnapshot() {
        pushSettings();
        sendLayout();
        js(sessionJs());
        if (!lastTrackJs.isEmpty()) js(lastTrackJs);
        if (!lastArtJs.isEmpty()) js(lastArtJs);
        if (manual) lastStateJs = manualStateJs(); // sayfa geç açıldıysa konum güncel olsun
        if (!lastStateJs.isEmpty()) js(lastStateJs);
    }

    /** Uygulama ekranı ayar değiştirince çağrılır (ana iş parçacığı). */
    void applySettings() {
        settings = Prefs.get(this);
        if (watcher != null) watcher.setAnySource(settings.optBoolean("anySource", false));
        String ms = settings.optString("mode", "card");
        if (!ms.equals(modeSetting)) {
            modeSetting = ms;
            applyMode(ms);
        } else {
            applyMode(mode);
        }
        pushSettings();
        updateVisibility();
        refreshNotification();
    }

    private void doCmd(String c) {
        if (manual) {
            switch (c) {
                case "play": setManual(manualPos(), true); break;
                case "pause": setManual(manualPos(), false); break;
                case "toggle": setManual(manualPos(), !manualPlaying); break;
                case "next": setManual(manualPos() + 5000, manualPlaying); break;  // paylaş modunda: 5 sn ileri
                case "prev": setManual(manualPos() - 5000, manualPlaying); break;  // 5 sn geri
                default: break;
            }
            return;
        }
        MediaController mc = watcher == null ? null : watcher.controller();
        if (mc == null) return;
        MediaController.TransportControls t = mc.getTransportControls();
        switch (c) {
            case "play": t.play(); break;
            case "pause": t.pause(); break;
            case "toggle": if (playing) t.pause(); else t.play(); break;
            case "next": t.skipToNext(); break;
            case "prev": t.skipToPrevious(); break;
            default: break;
        }
    }

    /** WebView'in gördüğü tek yüzey. Çağrılar WebView'in kendi iş parçacığından gelir: işleri ana iş parçacığına taşırız. */
    private final class Bridge {
        @JavascriptInterface
        public void ready() {
            main.post(new Runnable() {
                @Override
                public void run() {
                    pageReady = true;
                    pushSnapshot();
                    if (pendingDemo) {
                        pendingDemo = false;
                        startDemo();
                    }
                    updateVisibility();
                }
            });
        }

        @JavascriptInterface
        public void cmd(final String c) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    doCmd(c);
                }
            });
        }

        @JavascriptInterface
        public void seek(final double sec) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (manual) {
                        setManual((long) (Math.max(0, sec) * 1000), manualPlaying);
                        return;
                    }
                    MediaController mc = watcher == null ? null : watcher.controller();
                    if (mc != null) mc.getTransportControls().seekTo((long) (Math.max(0, sec) * 1000));
                }
            });
        }

        @JavascriptInterface
        public void http(final int id, String url, int ttlSec) {
            Net.get(OverlayService.this, url, ttlSec, new Net.Done() {
                @Override
                public void done(int status, String body) {
                    js("AnersM.event({t:'net',id:" + id + ",status:" + status + ",body:" + JSONObject.quote(body) + "})");
                }
            });
        }

        @JavascriptInterface
        public void setMode(final String m) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if ("pill".equals(m) || "card".equals(m) || "full".equals(m)) applyMode(m);
                }
            });
        }

        @JavascriptInterface
        public void patch(final String json) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    try {
                        Prefs.patch(OverlayService.this, new JSONObject(json));
                        applySettings();
                    } catch (JSONException ignored) { }
                }
            });
        }

        @JavascriptInterface
        public void openApp() {
            main.post(new Runnable() {
                @Override
                public void run() {
                    String p = watcher == null ? null : watcher.pkg();
                    if (p == null) p = Perms.installedYtm(OverlayService.this);
                    Intent i = p == null ? null : getPackageManager().getLaunchIntentForPackage(p);
                    if (i != null) {
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(i);
                    }
                }
            });
        }

        @JavascriptInterface
        public void close() {
            main.post(new Runnable() {
                @Override
                public void run() {
                    stopSelf();
                }
            });
        }
    }

    /* ====================================================== bildirim */

    private PendingIntent action(String a, int code) {
        Intent i = new Intent(this, OverlayService.class).setAction(a);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification buildNotification() {
        String text;
        if (hasSession && !nowTitle.isEmpty()) text = nowArtist.isEmpty() ? nowTitle : nowTitle + " · " + nowArtist;
        else text = "YouTube Music → ⋮ → Paylaş → AnersM";
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Icon ic = Icon.createWithResource(this, R.drawable.ic_stat);
        boolean lock = settings.optBoolean("lock", false);
        return new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(hiddenByUser ? "AnersM · gizli" : "AnersM")
                .setContentText(text)
                .setOngoing(true)
                .setShowWhen(false)
                .setContentIntent(open)
                .addAction(new Notification.Action.Builder(ic, hiddenByUser ? "Göster" : "Gizle", action(ACTION_HIDE, 1)).build())
                .addAction(new Notification.Action.Builder(ic, lock ? "Kilidi aç" : "Kilitle", action(ACTION_LOCK, 2)).build())
                .addAction(new Notification.Action.Builder(ic, "Kapat", action(ACTION_STOP, 3)).build())
                .build();
    }

    private void startForegroundCompat() {
        Notification n = buildNotification();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIF_ID, n);
        }
    }

    private void refreshNotification() {
        if (!running) return;
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NOTIF_ID, buildNotification());
    }

    /* ====================================================== sürüklenebilir kap */

    /** WebView'in üstünde dokunuşu izler: yeterince hareket edilirse pencereyi sürükler, düz dokunuşu WebView'e bırakır. */
    static final class DragFrame extends FrameLayout {
        interface Host {
            boolean canDrag(float yPx);

            void onDrag(float dx, float dy);

            void onDragEnd();
        }

        Host host;
        private final int slop;
        private float downX, downY, lastX, lastY;
        private boolean candidate, dragging;

        DragFrame(Context c) {
            super(c);
            slop = ViewConfiguration.get(c).getScaledTouchSlop();
        }

        @Override
        public boolean onInterceptTouchEvent(MotionEvent e) {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    downX = lastX = e.getRawX();
                    downY = lastY = e.getRawY();
                    candidate = host != null && host.canDrag(e.getY());
                    dragging = false;
                    break;
                case MotionEvent.ACTION_MOVE:
                    if (candidate && !dragging
                            && (Math.abs(e.getRawX() - downX) > slop || Math.abs(e.getRawY() - downY) > slop)) {
                        dragging = true;
                        lastX = e.getRawX();
                        lastY = e.getRawY();
                        return true;
                    }
                    break;
                default:
                    break;
            }
            return dragging;
        }

        @Override
        public boolean onTouchEvent(MotionEvent e) {
            if (!dragging) return false;
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_MOVE:
                    if (host != null) host.onDrag(e.getRawX() - lastX, e.getRawY() - lastY);
                    lastX = e.getRawX();
                    lastY = e.getRawY();
                    return true;
                case MotionEvent.ACTION_UP:
                case MotionEvent.ACTION_CANCEL:
                    dragging = false;
                    candidate = false;
                    if (host != null) host.onDragEnd();
                    return true;
                default:
                    return true;
            }
        }
    }
}
