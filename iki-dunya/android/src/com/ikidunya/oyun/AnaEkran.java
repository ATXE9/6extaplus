package com.ikidunya.oyun;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Oyunu tam ekran, yatay açar. Bütün dosyalar APK'nın içinden okunur, ağa çıkılmaz. */
public class AnaEkran extends Activity {
    private static final String KOK = "https://oyun.ikidunya.invalid/";
    private static final int RESIM = 7;
    private WebView web;
    private ValueCallback<Uri[]> resimCevap;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        ac();
    }

    private void ac() {
        web = new WebView(this);
        web.setBackgroundColor(0xff1d1038);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setHapticFeedbackEnabled(false);
        web.setLongClickable(false);
        web.setOnLongClickListener(new View.OnLongClickListener() { @Override public boolean onLongClick(View v) { return true; } });
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.clearCache(true); // güncellemeden sonra eski dosya kalmasın
        web.setWebViewClient(new Istemci());
        web.setWebChromeClient(new WebChromeClient() { // video açılırken çıkan gri oynatma simgesi yerine saydam resim
            @Override public Bitmap getDefaultVideoPoster() { return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888); }
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) { // doku için fotoğraf seçimi, izin istemez
                if (resimCevap != null) resimCevap.onReceiveValue(null);
                resimCevap = c;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                try { startActivityForResult(i, RESIM); } catch (ActivityNotFoundException e) { resimCevap = null; return false; }
                return true;
            }
        });
        web.addJavascriptInterface(new Telefon(), "Telefon");
        setContentView(web);
        tamEkran();
        web.loadUrl(KOK + "index.html");
    }

    /** Atölye'deki paylaşım kodları için pano ve gönder penceresi. Sayfa yalnızca APK'nın içinden gelir. */
    private final class Telefon {
        @JavascriptInterface public boolean kopyala(String s) {
            try { ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("İki Dünya", s)); return true; } catch (RuntimeException e) { return false; }
        }
        @JavascriptInterface public String yapistir() {
            try {
                ClipData c = ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).getPrimaryClip();
                CharSequence s = c == null || c.getItemCount() == 0 ? null : c.getItemAt(0).getText();
                return s == null || s.toString().indexOf("IKD1") < 0 ? "" : s.toString(); // oyun kodu değilse panoyu sayfaya verme
            } catch (RuntimeException e) { return ""; }
        }
        @JavascriptInterface public boolean paylas(final String ad, final String s) {
            if (s.length() > 100000) return false;
            runOnUiThread(new Runnable() { @Override public void run() {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, ad).putExtra(Intent.EXTRA_TEXT, s);
                try { startActivity(Intent.createChooser(i, ad)); } catch (RuntimeException e) { /* gönderecek uygulama yok */ }
            } });
            return true;
        }
    }

    @Override protected void onActivityResult(int istek, int sonuc, Intent veri) {
        if (istek != RESIM) { super.onActivityResult(istek, sonuc, veri); return; }
        if (resimCevap == null) return;
        Uri u = sonuc == RESULT_OK && veri != null ? veri.getData() : null;
        resimCevap.onReceiveValue(u == null ? null : new Uri[] { u });
        resimCevap = null;
    }

    private final class Istemci extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString();
            if (u.startsWith("blob:") || u.startsWith("data:")) return null;
            Map<String, String> baslik = new HashMap<String, String>();
            baslik.put("Cache-Control", "no-store");
            String yol = r.getUrl().getPath();
            if (u.startsWith(KOK) && yol != null && !yol.contains("..")) {
                try {
                    return new WebResourceResponse(tur(yol), metin(yol) ? "utf-8" : null, 200, "OK", baslik, getAssets().open("www" + yol));
                } catch (IOException e) { /* aşağıda 404 */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Yok", baslik, new ByteArrayInputStream(new byte[0]));
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith(KOK); }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (web == v) { web = null; v.destroy(); ac(); } // bellek yetmezse oyunu yeniden aç
            return true;
        }
    }

    private static boolean metin(String y) { return y.endsWith(".html") || y.endsWith(".js") || y.endsWith(".css") || y.endsWith(".txt"); }
    private static String tur(String y) {
        if (y.endsWith(".html")) return "text/html";
        if (y.endsWith(".js")) return "text/javascript";
        if (y.endsWith(".css")) return "text/css";
        if (y.endsWith(".mp4")) return "video/mp4";
        if (y.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    @SuppressWarnings("deprecation")
    private void tamEkran() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean o) { super.onWindowFocusChanged(o); if (o) tamEkran(); }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); tamEkran(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("window.geriTusu ? window.geriTusu() : false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String s) { if (!"true".equals(s)) finish(); }
        });
    }
}
