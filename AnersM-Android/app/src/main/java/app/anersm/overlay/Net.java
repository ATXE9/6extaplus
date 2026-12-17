package app.anersm.overlay;

import android.content.Context;
import android.net.Uri;
import android.util.Log;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Söz (LRCLIB) ve çeviri (Google Çeviri) istekleri. WebView yerine burada yapılır: CORS derdi yok, önbellek diskte. */
final class Net {
    private static final String TAG = "AnersM.Net";
    static final ExecutorService IO = Executors.newFixedThreadPool(3);

    interface Done {
        void done(int status, String body);
    }

    private Net() {}

    private static boolean allowed(Uri u) {
        if (!"https".equals(u.getScheme())) return false;
        String h = u.getHost();
        return "lrclib.net".equals(h) || "translate.googleapis.com".equals(h) || "www.youtube.com".equals(h)
                || "music.163.com".equals(h) || "api.lyrics.ovh".equals(h);
    }

    static void get(final Context ctx, final String url, final int ttlSec, final Done cb) {
        final Context app = ctx.getApplicationContext();
        IO.execute(new Runnable() {
            @Override
            public void run() {
                Uri u = Uri.parse(url);
                if (!allowed(u)) {
                    cb.done(0, "blocked");
                    return;
                }
                File cache = null;
                if (ttlSec > 0) {
                    cache = cacheFile(app, url);
                    String[] hit = readCache(cache, ttlSec);
                    if (hit != null) {
                        cb.done(Integer.parseInt(hit[0]), hit[1]);
                        return;
                    }
                }
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(8000);
                    c.setReadTimeout(12000);
                    c.setRequestProperty("Accept", "application/json");
                    c.setRequestProperty("User-Agent", "AnersM-Android/1.0");
                    if ("lrclib.net".equals(u.getHost())) c.setRequestProperty("Lrclib-Client", "AnersM Android v1.0.0");
                    if ("music.163.com".equals(u.getHost())) c.setRequestProperty("Referer", "https://music.163.com/");
                    int code = c.getResponseCode();
                    if (code == 404) {
                        if (cache != null) writeCache(cache, 404, "", 0);
                        cb.done(404, "");
                        return;
                    }
                    if (code < 200 || code >= 300) {
                        cb.done(code, "");
                        return;
                    }
                    String body = new String(readAll(c.getInputStream(), 3 * 1024 * 1024), StandardCharsets.UTF_8);
                    if (cache != null) writeCache(cache, code, body, ttlSec);
                    cb.done(code, body);
                } catch (Exception e) {
                    Log.w(TAG, "get failed: " + e);
                    cb.done(0, String.valueOf(e));
                } finally {
                    if (c != null) c.disconnect();
                }
            }
        });
    }

    /** Kapak görseli: http(s):// ya da content:// adresinden ham bayt. Arka plan iş parçacığında çağrılmalı. */
    static byte[] fetchBytes(Context ctx, String uri) {
        InputStream in = null;
        HttpURLConnection c = null;
        try {
            Uri u = Uri.parse(uri);
            String s = u.getScheme();
            if ("content".equals(s) || "file".equals(s) || "android.resource".equals(s)) {
                if ("file".equals(s)) return null; // dosya sistemine dokunma
                in = ctx.getContentResolver().openInputStream(u);
            } else if ("https".equals(s) || "http".equals(s)) {
                c = (HttpURLConnection) new URL(uri).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(12000);
                if (c.getResponseCode() / 100 != 2) return null;
                in = c.getInputStream();
            } else {
                return null;
            }
            if (in == null) return null;
            return readAll(in, 6 * 1024 * 1024);
        } catch (Exception e) {
            Log.w(TAG, "fetchBytes failed: " + e);
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static byte[] readAll(InputStream raw, int limit) throws IOException {
        InputStream in = new BufferedInputStream(raw);
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                if (out.size() > limit) throw new IOException("too large");
            }
            return out.toByteArray();
        } finally {
            try { in.close(); } catch (IOException ignored) { }
        }
    }

    /* ---------- disk önbelleği ---------- */

    private static File cacheFile(Context c, String url) {
        File dir = new File(c.getCacheDir(), "http");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, sha1(url));
    }

    /** {durum, gövde} ya da süresi dolmuşsa null. 404'ler yalnızca bir gün tutulur. */
    private static String[] readCache(File f, int ttlSec) {
        try {
            if (!f.exists()) return null;
            InputStream in = new FileInputStream(f);
            byte[] all;
            try {
                all = readAll(in, 4 * 1024 * 1024);
            } finally {
                in.close();
            }
            String s = new String(all, StandardCharsets.UTF_8);
            int nl = s.indexOf('\n');
            if (nl < 0) return null;
            int nl2 = s.indexOf('\n', nl + 1);
            if (nl2 < 0) return null;
            int status = Integer.parseInt(s.substring(0, nl));
            long exp = Long.parseLong(s.substring(nl + 1, nl2));
            if (exp < System.currentTimeMillis()) {
                f.delete();
                return null;
            }
            return new String[]{String.valueOf(status), s.substring(nl2 + 1)};
        } catch (Exception e) {
            return null;
        }
    }

    private static void writeCache(File f, int status, String body, int ttlSec) {
        try {
            long ttlMs = status == 404 ? 86400_000L : ttlSec * 1000L;
            FileOutputStream out = new FileOutputStream(f);
            try {
                out.write((status + "\n" + (System.currentTimeMillis() + ttlMs) + "\n" + body).getBytes(StandardCharsets.UTF_8));
            } finally {
                out.close();
            }
            prune(f.getParentFile());
        } catch (Exception ignored) { }
    }

    private static void prune(File dir) {
        File[] list = dir.listFiles();
        if (list == null || list.length <= 500) return;
        java.util.Arrays.sort(list, new java.util.Comparator<File>() {
            @Override
            public int compare(File a, File b) {
                return Long.compare(a.lastModified(), b.lastModified());
            }
        });
        for (int i = 0; i < list.length - 400; i++) list[i].delete();
    }

    private static String sha1(String s) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-1").digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder b = new StringBuilder();
            for (byte x : d) b.append(String.format("%02x", x));
            return b.toString();
        } catch (Exception e) {
            return Integer.toHexString(s.hashCode());
        }
    }
}
