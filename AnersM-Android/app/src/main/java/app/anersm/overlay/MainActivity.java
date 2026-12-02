package app.anersm.overlay;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

/** Uygulama ekranı: izinler, aç/kapat düğmesi ve görünüm ayarları. Arayüz assets/app/ içindeki sayfadır (eklentinin açılır penceresiyle aynı tasarım). */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    @SuppressWarnings("SetJavaScriptEnabled")
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0E1726"));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new AppBridge(), "AnersMApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return AssetServer.intercept(MainActivity.this, r);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });
        web.loadUrl(AssetServer.BASE + "app/index.html");
    }

    @Override
    protected void onResume() {
        super.onResume();
        // izin ekranından dönünce durum kendini yenilesin
        if (web != null) web.evaluateJavascript("window.__refresh&&window.__refresh()", null);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("AnersMApp");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private void open(Intent i) {
        try {
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Bu ayar sayfası açılamadı", Toast.LENGTH_LONG).show();
        }
    }

    private final class AppBridge {
        @JavascriptInterface
        public String state() {
            JSONObject o = new JSONObject();
            try {
                o.put("overlay", Perms.overlay(MainActivity.this));
                o.put("listener", Perms.listener(MainActivity.this));
                o.put("usage", Perms.usage(MainActivity.this));
                o.put("notif", Perms.notifications(MainActivity.this));
                o.put("running", OverlayService.running);
                o.put("ytm", Perms.installedYtm(MainActivity.this) != null);
                o.put("sdk", Build.VERSION.SDK_INT);
                o.put("settings", Prefs.get(MainActivity.this));
                JSONObject now = new JSONObject();
                now.put("title", OverlayService.nowTitle);
                now.put("artist", OverlayService.nowArtist);
                now.put("pkg", OverlayService.nowPkg);
                now.put("artV", OverlayService.nowArtVersion);
                o.put("now", now);
            } catch (JSONException ignored) { }
            return o.toString();
        }

        /** Çalan şarkının kapağı (data: URL). Yalnızca sürüm değişince istenir. */
        @JavascriptInterface
        public String art() {
            return OverlayService.nowArtData;
        }

        @JavascriptInterface
        public void act(final String name, final String arg) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    handle(name, arg);
                }
            });
        }
    }

    private void handle(String name, String arg) {
        switch (name) {
            case "overlayPerm":
                open(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
                break;
            case "listenerPerm":
                open(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
                break;
            case "usagePerm":
                open(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
                break;
            case "appInfo":
                open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
                break;
            case "notifPerm":
                if (Build.VERSION.SDK_INT >= 33) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
                }
                break;
            case "start":
                if (!Perms.overlay(this)) {
                    handle("overlayPerm", "");
                } else if (!Perms.listener(this)) {
                    handle("listenerPerm", "");
                } else {
                    startForegroundService(new Intent(this, OverlayService.class));
                }
                break;
            case "stop":
                stopService(new Intent(this, OverlayService.class));
                break;
            case "demo":
                if (!Perms.overlay(this)) {
                    handle("overlayPerm", "");
                } else if (OverlayService.instance != null) {
                    OverlayService.instance.startDemo();
                } else {
                    OverlayService.pendingDemo = true;
                    startForegroundService(new Intent(this, OverlayService.class));
                }
                break;
            case "ytm":
                openYtm();
                break;
            case "set":
                try {
                    Prefs.patch(this, new JSONObject(arg));
                    OverlayService s = OverlayService.instance;
                    if (s != null) s.applySettings();
                } catch (JSONException ignored) { }
                break;
            default:
                break;
        }
    }

    private void openYtm() {
        String p = Perms.installedYtm(this);
        Intent i = p == null ? null : getPackageManager().getLaunchIntentForPackage(p);
        if (i != null) {
            open(i);
        } else {
            open(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + Perms.YTM_PACKAGES[0])));
        }
    }
}
