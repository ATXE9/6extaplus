package app.anersm.overlay;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * assets/ klasörünü https://appassets.androidplatform.net/ adresi gibi sunar (ağa hiç çıkmaz).
 * Böylece sayfalar gerçek bir kökene sahip olur: yazı tipleri, localStorage ve WebGL sorunsuz çalışır.
 * Bu adres dışındaki her istek WebView içinde engellenir; ağ işleri yalnızca Net sınıfından geçer.
 */
final class AssetServer {
    static final String HOST = "appassets.androidplatform.net";
    static final String BASE = "https://" + HOST + "/";

    private AssetServer() {}

    static WebResourceResponse intercept(Context c, WebResourceRequest req) {
        Uri u = req.getUrl();
        if (!"https".equals(u.getScheme()) || !HOST.equals(u.getHost())) {
            return reply(403, "Forbidden", "text/plain", new byte[0]);
        }
        String path = u.getPath();
        if (path == null || path.length() < 2) path = "/app/index.html";
        path = path.substring(1);
        if (path.contains("..")) return reply(403, "Forbidden", "text/plain", new byte[0]);
        try {
            InputStream in = c.getAssets().open(path);
            String mime = mime(path);
            boolean text = mime.startsWith("text/") || mime.equals("application/javascript") || mime.equals("application/json");
            WebResourceResponse r = new WebResourceResponse(mime, text ? "utf-8" : null, in);
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Cache-Control", "no-cache");
            r.setResponseHeaders(h);
            return r;
        } catch (IOException e) {
            return reply(404, "Not Found", "text/plain", new byte[0]);
        }
    }

    private static WebResourceResponse reply(int code, String reason, String mime, byte[] body) {
        return new WebResourceResponse(mime, "utf-8", code, reason, new HashMap<String, String>(), new ByteArrayInputStream(body));
    }

    private static String mime(String p) {
        String s = p.toLowerCase();
        if (s.endsWith(".html")) return "text/html";
        if (s.endsWith(".js")) return "application/javascript";
        if (s.endsWith(".css")) return "text/css";
        if (s.endsWith(".json")) return "application/json";
        if (s.endsWith(".woff2")) return "font/woff2";
        if (s.endsWith(".png")) return "image/png";
        if (s.endsWith(".jpg") || s.endsWith(".jpeg")) return "image/jpeg";
        if (s.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }
}
