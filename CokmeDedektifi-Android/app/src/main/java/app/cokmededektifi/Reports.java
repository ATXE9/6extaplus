package app.cokmededektifi;

import android.content.Context;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Date;

/** Kaydedilen raporlar: files/raporlar/yyyyMMdd-HHmmss_tür.txt */
final class Reports {
    private Reports() {}

    static File dir(Context c) {
        File d = new File(c.getFilesDir(), "raporlar");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static File save(Context c, String kind, String text) throws IOException {
        String name = new SimpleDateFormat("yyyyMMdd-HHmmss", CrashAnalyzer.TR).format(new Date()) + "_" + kind + ".txt";
        File f = new File(dir(c), name);
        try (OutputStream o = new FileOutputStream(f)) {
            o.write(text.getBytes(StandardCharsets.UTF_8));
        }
        // En fazla 40 rapor tut
        File[] all = list(c);
        for (int i = 40; i < all.length; i++) all[i].delete();
        return f;
    }

    /** Yeniden eskiye sıralı. */
    static File[] list(Context c) {
        File[] fs = dir(c).listFiles((d, n) -> n.endsWith(".txt"));
        if (fs == null) return new File[0];
        Arrays.sort(fs, (a, b) -> b.getName().compareTo(a.getName()));
        return fs;
    }

    static String read(File f) {
        try (InputStream in = new FileInputStream(f)) {
            byte[] b = new byte[(int) f.length()];
            int off = 0, n;
            while (off < b.length && (n = in.read(b, off, b.length - off)) > 0) off += n;
            return new String(b, 0, off, StandardCharsets.UTF_8);
        } catch (IOException e) {
            return "Okunamadı: " + e.getMessage();
        }
    }

    /** "20261219-140312_cokme.txt" → "19.12 14:03:12 · Çökme" */
    static String title(File f) {
        String n = f.getName().replace(".txt", "");
        try {
            String d = n.substring(6, 8) + "." + n.substring(4, 6) + " " + n.substring(9, 11) + ":"
                    + n.substring(11, 13) + ":" + n.substring(13, 15);
            String kind = n.length() > 16 ? n.substring(16) : "";
            switch (kind) {
                case "cokme": kind = "Otomatik yakalanan kapanma"; break;
                case "isaret": kind = "'Şimdi oldu' anı"; break;
                case "analiz": kind = "Analiz"; break;
                default: break;
            }
            return d + " · " + kind;
        } catch (RuntimeException e) {
            return n;
        }
    }
}
