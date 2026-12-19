package app.cokmededektifi;

import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.os.DropBoxManager;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Telefonun bütün kaynaklarından (kapanma nedenleri, DropBox, kullanım geçmişi, logcat) rapor üretir. */
final class CrashAnalyzer {
    private CrashAnalyzer() {}

    static final Locale TR = new Locale("tr", "TR");

    static String fmt(long t) {
        return new SimpleDateFormat("dd.MM HH:mm:ss", TR).format(new Date(t));
    }

    static int uidOf(Context c, String pkg) {
        try {
            return c.getPackageManager().getApplicationInfo(pkg, 0).uid;
        } catch (PackageManager.NameNotFoundException e) {
            return -1;
        }
    }

    static String labelOf(Context c, String pkg) {
        try {
            PackageManager pm = c.getPackageManager();
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            return pm.getApplicationLabel(ai).toString();
        } catch (PackageManager.NameNotFoundException e) {
            return pkg;
        }
    }

    // ------------------------------------------------------------------ tam rapor

    static String fullReport(Context c, String pkg) {
        String label = labelOf(c, pkg);
        int uid = uidOf(c, pkg);
        List<String> verdicts = new ArrayList<>();

        StringBuilder exits = new StringBuilder();
        exitReasons(c, pkg, exits, verdicts, 8);

        StringBuilder drop = new StringBuilder();
        dropBox(c, pkg, drop);

        StringBuilder usage = new StringBuilder();
        usageTimeline(c, pkg, usage, verdicts);

        StringBuilder logs = new StringBuilder();
        if (Perms.readLogs(c)) {
            List<LogLine> lines = readLogcat(c);
            LogAnalyzer la = new LogAnalyzer(lines, pkg, uid, null);
            String v = la.verdict();
            if (v != null) verdicts.add(0, "Loglara göre: " + v);
            la.appendTo(logs, 50);
        } else {
            logs.append("READ_LOGS izni yok, loglar okunamadı (bkz. İzinler).\n");
        }

        StringBuilder sb = new StringBuilder();
        sb.append("ÇÖKME DEDEKTİFİ RAPORU\n");
        sb.append(label).append("  (").append(pkg).append(")\n");
        sb.append("Rapor zamanı: ").append(fmt(System.currentTimeMillis())).append('\n');
        sb.append("Telefon: ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL)
                .append(", Android ").append(Build.VERSION.RELEASE).append('\n');
        appendMemory(c, sb);

        sb.append("\n══ SONUÇ ══\n");
        if (verdicts.isEmpty()) {
            sb.append("Kesin bir çökme izi bulunamadı.\n"
                    + "• Oyun kapanmıyor da ana menüye atıyorsa bu bir çökme değil, oyunun kendi kararıdır "
                    + "(hata yakalama, sunucu bağlantısı, eksik dosya). Bunu yakalamak için 'Canlı izleme'yi "
                    + "başlatın ve ana menüye attığı anda bildirimdeki 'Şimdi oldu' düğmesine basın.\n"
                    + "• İzinler eksikse önce onları verin; telefonun log tamponu küçüktür, sorundan hemen sonra analiz edin.\n");
        } else {
            for (String v : verdicts) sb.append("• ").append(v).append('\n');
        }

        sb.append("\n══ KAPANMA NEDENLERİ (Android kaydı) ══\n").append(exits);
        sb.append("\n══ ÇÖKME KAYITLARI (DropBox) ══\n").append(drop);
        sb.append("\n══ HANGİ EKRANDAYDI? (kullanım geçmişi) ══\n").append(usage);
        sb.append("\n══ LOGLAR ══\n").append(logs);
        return sb.toString();
    }

    static void appendMemory(Context c, StringBuilder sb) {
        ActivityManager am = c.getSystemService(ActivityManager.class);
        if (am == null) return;
        ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
        am.getMemoryInfo(mi);
        sb.append(String.format(TR, "RAM: toplam %.1f GB, şu an boş %.1f GB%s\n",
                mi.totalMem / 1073741824.0, mi.availMem / 1073741824.0,
                mi.lowMemory ? " (BELLEK AZ!)" : ""));
    }

    // ------------------------------------------------------------------ ApplicationExitInfo

    static String reasonName(int r) {
        switch (r) {
            case 1: return "Kendini kapattı";
            case 2: return "Sinyalle kapatıldı";
            case 3: return "Bellek yetmedi";
            case 4: return "Çöktü (Java)";
            case 5: return "Çöktü (yerel kod)";
            case 6: return "Dondu (ANR)";
            case 7: return "Başlatılamadı";
            case 8: return "İzin değişti";
            case 9: return "Aşırı kaynak kullanımı";
            case 10: return "Kullanıcı kapattı";
            case 11: return "Zorla durduruldu";
            case 12: return "Bağlı süreç öldü";
            case 13: return "Diğer";
            case 14: return "Dondurulmuşken kapatıldı";
            case 15: return "Uygulama durumu değişti";
            case 16: return "Uygulama güncellendi";
            default: return "Bilinmiyor";
        }
    }

    static String reasonExplain(int r, int status) {
        switch (r) {
            case 1: return "Oyun kendi kodundan çıktı. Bu bir çökme değildir: oyun bilerek kapattı "
                    + "(hata yakalayıcı, hile koruması, sunucu hatası ya da Application.Quit).";
            case 2: return "Bir sinyalle sonlandırıldı (sinyal " + status + (status == 9 ? " = SIGKILL" : "")
                    + "). Çoğunlukla sistem arka planda kapattı ya da son uygulamalardan kaydırıldı.";
            case 3: return "Telefonun RAM'i yetmedi, Android oyunu öldürdü.";
            case 4: return "Oyunun Java/Kotlin kodunda yakalanmamış hata.";
            case 5: return "Oyun motoru / grafik sürücüsü seviyesinde (C/C++) çökme.";
            case 6: return "Oyun donup yanıt vermedi, sistem kapattı.";
            case 9: return "Çok fazla işlemci / pil kullandığı için sistem kapattı.";
            case 10: return "Son uygulamalardan kaydırılarak ya da ayarlardan kapatıldı.";
            case 11: return "Ayarlar'dan 'Zorla durdur' yapıldı.";
            default: return "";
        }
    }

    static boolean isProblem(int r) {
        return r == 1 || r == 3 || r == 4 || r == 5 || r == 6 || r == 7 || r == 9;
    }

    /** @return son kaydın nedeni (yoksa -1) */
    static int exitReasons(Context c, String pkg, StringBuilder sb, List<String> verdicts, int max) {
        if (Build.VERSION.SDK_INT < 30) {
            sb.append("Bu bölüm Android 11 ve üstünde çalışır.\n");
            return -1;
        }
        if (!Perms.dump(c)) {
            sb.append("DUMP izni yok; başka uygulamaların kapanma nedenleri okunamıyor (bkz. İzinler).\n");
            return -1;
        }
        List<ApplicationExitInfo> list;
        try {
            ActivityManager am = c.getSystemService(ActivityManager.class);
            list = am.getHistoricalProcessExitReasons(pkg, 0, max);
        } catch (SecurityException | IllegalArgumentException e) {
            sb.append("Okunamadı: ").append(e.getMessage()).append('\n');
            return -1;
        }
        if (list.isEmpty()) {
            sb.append("Kayıt yok.\n");
            return -1;
        }
        boolean first = true;
        for (ApplicationExitInfo e : list) {
            int r = e.getReason();
            sb.append(first ? "▶ " : "• ").append(fmt(e.getTimestamp())).append("  ")
                    .append(reasonName(r));
            if (e.getImportance() <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND) {
                sb.append("  [ekrandayken]");
            }
            sb.append('\n');
            String ex = reasonExplain(r, e.getStatus());
            if (!ex.isEmpty()) sb.append("    ").append(ex).append('\n');
            if (e.getDescription() != null) sb.append("    Sistem notu: ").append(e.getDescription()).append('\n');
            if (e.getPss() > 0) {
                sb.append(String.format(TR, "    Kapanırken kullandığı bellek: %.0f MB (PSS), %.0f MB (RSS)\n",
                        e.getPss() / 1024.0, e.getRss() / 1024.0));
            }
            if (first && (r == 5 || r == 6)) appendTrace(e, sb);
            if (first && isProblem(r)) {
                String v = "Android'in kaydına göre son kapanma (" + fmt(e.getTimestamp()) + "): "
                        + reasonName(r) + ". " + reasonExplain(r, e.getStatus());
                verdicts.add(v);
            }
            first = false;
        }
        return list.get(0).getReason();
    }

    private static void appendTrace(ApplicationExitInfo e, StringBuilder sb) {
        if (Build.VERSION.SDK_INT < 30) return;
        try (InputStream in = e.getTraceInputStream()) {
            if (in == null) return;
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0 && bo.size() < 2_000_000) bo.write(buf, 0, n);
            byte[] data = bo.toByteArray();
            sb.append("    Döküm (ilgili kısımlar):\n");
            if (e.getReason() == 6) {
                // ANR dökümü düz metindir: ana iş parçacığının yığınını göster
                String[] ls = new String(data, StandardCharsets.UTF_8).split("\n");
                boolean inMain = false;
                int shown = 0;
                for (String l : ls) {
                    if (l.startsWith("\"main\"") || l.startsWith("\"UnityMain\"")) inMain = true;
                    else if (inMain && l.trim().isEmpty()) inMain = false;
                    if (inMain && shown < 30) {
                        sb.append("      ").append(l.trim()).append('\n');
                        shown++;
                    }
                }
            } else {
                // Yerel çökme dökümü (tombstone) Android 12+'da ikili biçimdedir: okunabilir parçaları çıkar
                Set<String> found = new LinkedHashSet<>();
                StringBuilder run = new StringBuilder();
                for (byte b : data) {
                    if (b >= 32 && b < 127) {
                        run.append((char) b);
                    } else {
                        String s = run.toString();
                        if (s.length() >= 5 && (s.contains(".so") || s.startsWith("SIG") || s.contains("Abort")
                                || s.contains("Cause") || s.contains("Fatal"))) {
                            found.add(s.length() > 160 ? s.substring(0, 160) : s);
                        }
                        run.setLength(0);
                    }
                    if (found.size() >= 20) break;
                }
                for (String s : found) {
                    sb.append("      ").append(s);
                    String lib = s.substring(s.lastIndexOf('/') + 1);
                    if (lib.endsWith(".so")) sb.append("  ← ").append(LogAnalyzer.explainLibrary(lib));
                    sb.append('\n');
                }
            }
        } catch (Exception ex) {
            sb.append("    (döküm okunamadı: ").append(ex.getClass().getSimpleName()).append(")\n");
        }
    }

    // ------------------------------------------------------------------ DropBox

    static void dropBox(Context c, String pkg, StringBuilder sb) {
        if (!Perms.readLogs(c) || !Perms.usageAccess(c)) {
            sb.append("READ_LOGS ve kullanım erişimi gerekli.\n");
            return;
        }
        DropBoxManager db = c.getSystemService(DropBoxManager.class);
        if (db == null) {
            sb.append("Kullanılamıyor.\n");
            return;
        }
        String[] tags = {"data_app_crash", "data_app_native_crash", "data_app_anr"};
        String[] names = {"Java çökmesi", "Yerel çökme", "Donma (ANR)"};
        long since = System.currentTimeMillis() - 3L * 24 * 3600 * 1000;
        int total = 0;
        try {
            for (int t = 0; t < tags.length; t++) {
                ArrayDeque<String[]> keep = new ArrayDeque<>();
                long time = since;
                DropBoxManager.Entry en;
                while ((en = db.getNextEntry(tags[t], time)) != null) {
                    time = en.getTimeMillis();
                    String txt = en.getText(64 * 1024);
                    en.close();
                    if (txt == null) continue;
                    if (txt.contains("Process: " + pkg) || txt.contains("Package: " + pkg)
                            || txt.contains(">>> " + pkg + " <<<")) {
                        keep.addLast(new String[]{fmt(time), txt});
                        if (keep.size() > 2) keep.removeFirst();
                    }
                }
                for (String[] k : keep) {
                    total++;
                    sb.append("▶ ").append(k[0]).append("  ").append(names[t]).append('\n');
                    String[] ls = k[1].split("\n");
                    int shown = 0;
                    for (String l : ls) {
                        String s = l.trim();
                        if (s.isEmpty()) continue;
                        boolean interesting = !s.startsWith("Flags:") && !s.startsWith("Build:")
                                && !s.startsWith("Foreground:") && !s.startsWith("Loading-Progress");
                        if (interesting && shown < 25) {
                            sb.append("    ").append(s).append('\n');
                            shown++;
                        }
                    }
                }
            }
        } catch (SecurityException e) {
            sb.append("Okunamadı: ").append(e.getMessage()).append('\n');
            return;
        }
        if (total == 0) sb.append("Son 3 günde bu uygulama için kayıt yok.\n");
    }

    // ------------------------------------------------------------------ kullanım geçmişi

    static void usageTimeline(Context c, String pkg, StringBuilder sb, List<String> verdicts) {
        if (!Perms.usageAccess(c)) {
            sb.append("Kullanım erişimi yok (bkz. İzinler).\n");
            return;
        }
        UsageStatsManager usm = c.getSystemService(UsageStatsManager.class);
        long now = System.currentTimeMillis();
        UsageEvents ev = usm.queryEvents(now - 24L * 3600 * 1000, now);
        UsageEvents.Event e = new UsageEvents.Event();
        String home = homePackage(c);

        ArrayDeque<String> out = new ArrayDeque<>();
        String lastScreen = null;
        long lastPause = 0;
        boolean waitingNext = false;
        String nextAfterLast = null;
        long nextAfterGap = 0;

        while (ev.hasNextEvent()) {
            ev.getNextEvent(e);
            int type = e.getEventType();
            String p = e.getPackageName();
            if (pkg.equals(p)) {
                String cls = shortClass(e.getClassName(), pkg);
                String what = null;
                if (type == UsageEvents.Event.ACTIVITY_RESUMED) {
                    what = "▶ açıldı: " + cls;
                    lastScreen = cls;
                    waitingNext = false;
                } else if (type == UsageEvents.Event.ACTIVITY_PAUSED) {
                    what = "⏸ ekrandan çıktı: " + cls;
                    lastPause = e.getTimeStamp();
                    waitingNext = true;
                } else if (Build.VERSION.SDK_INT >= 29 && type == UsageEvents.Event.ACTIVITY_STOPPED) {
                    what = "⏹ durdu: " + cls;
                }
                if (what != null) {
                    out.addLast(fmt(e.getTimeStamp()) + "  " + what);
                    if (out.size() > 30) out.removeFirst();
                }
            } else if (waitingNext && type == UsageEvents.Event.ACTIVITY_RESUMED) {
                waitingNext = false;
                nextAfterLast = p;
                nextAfterGap = e.getTimeStamp() - lastPause;
                String who = p.equals(home) ? "ana ekran" : labelOf(c, p);
                out.addLast(fmt(e.getTimeStamp()) + "  → sonra öne gelen: " + who);
                if (out.size() > 30) out.removeFirst();
            }
        }
        if (out.isEmpty()) {
            sb.append("Son 24 saatte bu uygulama açılmamış.\n");
            return;
        }
        for (String s : out) sb.append(s).append('\n');
        if (lastScreen != null) {
            sb.append("\nSon görülen ekran: ").append(lastScreen).append('\n');
            if (lastScreen.toLowerCase(Locale.ROOT).contains("unity")) {
                sb.append("(Unity oyunlarında bütün bölümler bu tek ekranda çalışır; hangi bölüm olduğu loglardan anlaşılır.)\n");
            }
        }
        if (nextAfterLast != null && nextAfterLast.equals(home) && nextAfterGap < 2000) {
            sb.append("Oyundan çıkılınca doğrudan ana ekran geldi. Ana ekran tuşuna basmadıysanız bu bir çökme belirtisidir.\n");
        }
    }

    static String shortClass(String cls, String pkg) {
        if (cls == null) return "?";
        if (cls.startsWith(pkg + ".")) return cls.substring(pkg.length());
        return cls;
    }

    static String homePackage(Context c) {
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        ResolveInfo ri = c.getPackageManager().resolveActivity(i, PackageManager.MATCH_DEFAULT_ONLY);
        return ri != null && ri.activityInfo != null ? ri.activityInfo.packageName : "";
    }

    // ------------------------------------------------------------------ logcat

    static List<LogLine> readLogcat(Context c) {
        List<LogLine> lines = run(new String[]{"logcat", "-d", "-v", "threadtime", "-v", "uid",
                "-b", "main", "-b", "system", "-b", "crash", "-b", "events"});
        if (lines.size() < 5) {
            // Eski telefonlar bazı seçenekleri tanımayabilir
            lines = run(new String[]{"logcat", "-d", "-v", "threadtime"});
        }
        return lines;
    }

    private static List<LogLine> run(String[] cmd) {
        List<LogLine> lines = new ArrayList<>();
        try {
            java.lang.Process p = Runtime.getRuntime().exec(cmd);
            p.getOutputStream().close();
            try (BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8))) {
                String s;
                while ((s = r.readLine()) != null) {
                    if (s.startsWith("--------- beginning of")) continue;
                    lines.add(LogLine.parse(s));
                }
            }
            p.destroy();
        } catch (Exception e) {
            // boş döner
        }
        return lines;
    }
}
