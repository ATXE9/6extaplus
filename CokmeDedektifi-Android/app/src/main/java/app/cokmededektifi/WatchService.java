package app.cokmededektifi;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Canlı izleme: logcat'i sürekli okur, seçilen uygulamanın satırlarını bellekte tutar.
 * Uygulama ölünce birkaç saniye bekleyip (çökme dökümü gelsin diye) otomatik rapor kaydeder.
 * Bildirimdeki "Şimdi oldu" düğmesi, süreç ölmeden olan sorunlar (ana menüye atma) için anlık rapor alır.
 */
public class WatchService extends Service {

    static final String ACTION_START = "app.cokmededektifi.START";
    static final String ACTION_STOP = "app.cokmededektifi.STOP";
    static final String ACTION_MARK = "app.cokmededektifi.MARK";
    static final String EXTRA_PKG = "pkg";

    static volatile boolean running = false;
    static volatile String watchingPkg = null;

    private static final String CH_WATCH = "izleme";
    private static final String CH_REPORT = "raporlar";
    private static final int ID_WATCH = 1;
    private static final int MAX_LINES = 6000;

    private static final Pattern START_PROC = Pattern.compile("Start proc (\\d+):([^/\\s]+)");
    private static final Set<String> CRASH_TAGS = new HashSet<>(java.util.Arrays.asList(
            "DEBUG", "libc", "crash_dump64", "crash_dump32", "tombstoned", "AndroidRuntime",
            "lowmemorykiller", "lmkd"));

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ArrayDeque<LogLine> buffer = new ArrayDeque<>();
    private final Set<Integer> pids = Collections.synchronizedSet(new HashSet<>());
    private volatile java.lang.Process proc;
    private volatile Thread reader;
    private volatile boolean stopping;
    private boolean reportPending;
    private String pkg;
    private String label;
    private int uid;
    private int reportCount = 0;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_MARK.equals(action)) {
            if (pkg != null) saveMarkReport();
            return START_STICKY;
        }
        String p = intent != null ? intent.getStringExtra(EXTRA_PKG) : null;
        if (p == null) p = Prefs.pkg(this);
        if (p == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!p.equals(pkg)) {
            stopReader();
            pkg = p;
            label = CrashAnalyzer.labelOf(this, p);
            uid = CrashAnalyzer.uidOf(this, p);
            synchronized (buffer) { buffer.clear(); }
            pids.clear();
        }
        createChannels();
        Notification n = watchNotification();
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(ID_WATCH, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(ID_WATCH, n);
        }
        running = true;
        watchingPkg = pkg;
        if (reader == null) startReader();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        running = false;
        watchingPkg = null;
        stopReader();
        super.onDestroy();
    }

    // ---------------------------------------------------------------- logcat okuyucu

    private void startReader() {
        stopping = false;
        Thread t = new Thread(this::readLoop, "logcat-izleyici");
        reader = t;
        t.start();
    }

    private void stopReader() {
        stopping = true;
        java.lang.Process p = proc;
        if (p != null) p.destroy();
        proc = null;
        reader = null;
    }

    private void readLoop() {
        String[][] cmds = {
                {"logcat", "-v", "threadtime", "-v", "uid", "-b", "main", "-b", "system", "-b", "crash",
                        "-b", "events", "-T", "1"},
                {"logcat", "-v", "threadtime", "-T", "1"},
                {"logcat", "-v", "threadtime"},
        };
        int attempt = 0;
        while (!stopping && attempt < cmds.length) {
            long started = System.currentTimeMillis();
            int count = 0;
            try {
                java.lang.Process p = Runtime.getRuntime().exec(cmds[attempt]);
                proc = p;
                p.getOutputStream().close();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(p.getInputStream(), StandardCharsets.UTF_8))) {
                    String s;
                    while (!stopping && (s = r.readLine()) != null) {
                        if (s.startsWith("--------- ")) continue;
                        count++;
                        onLine(LogLine.parse(s));
                    }
                }
            } catch (Exception ignored) {
                // aşağıda yeniden denenir
            }
            if (stopping) break;
            // Hemen bittiyse bu telefon seçenekleri tanımıyor: bir sonrakini dene
            if (count < 3 && System.currentTimeMillis() - started < 3000) attempt++;
            try {
                Thread.sleep(1000);
            } catch (InterruptedException e) {
                break;
            }
        }
    }

    private void onLine(LogLine l) {
        Matcher sp = START_PROC.matcher(l.msg);
        if (sp.find()) {
            String proc = sp.group(2);
            if (proc.equals(pkg) || proc.startsWith(pkg + ":")) pids.add(Integer.parseInt(sp.group(1)));
        }
        boolean mine = (uid > 0 && l.uid == uid) || pids.contains(l.pid);
        boolean mentions = LogAnalyzer.mentions(l.msg, pkg);
        if (!mine && !mentions && !CRASH_TAGS.contains(l.tag)) return;

        synchronized (buffer) {
            buffer.addLast(l);
            while (buffer.size() > MAX_LINES) buffer.removeFirst();
        }
        if (isDeath(l, mine, mentions)) {
            main.post(this::scheduleCrashReport);
        }
    }

    private boolean isDeath(LogLine l, boolean mine, boolean mentions) {
        String m = l.msg;
        if (mine && ((l.tag.equals("AndroidRuntime") && m.startsWith("FATAL EXCEPTION")) || m.contains("Fatal signal"))) {
            return true;
        }
        if (!mentions) return false;
        return m.contains(") has died") || l.tag.equals("am_proc_died") || l.tag.equals("am_crash")
                || l.tag.equals("am_anr") || l.tag.equals("am_kill") || m.startsWith("ANR in ")
                || m.startsWith("Killing ") || m.contains("Kill '") || m.contains(">>> " + pkg);
    }

    // ---------------------------------------------------------------- raporlar

    private void scheduleCrashReport() {
        if (reportPending) return;
        reportPending = true;
        // Çökme dökümünün (backtrace) loga düşmesini ve Android'in kaydı yazmasını bekle
        main.postDelayed(() -> new Thread(this::saveCrashReport).start(), 4000);
    }

    private List<LogLine> snapshot() {
        synchronized (buffer) {
            return new ArrayList<>(buffer);
        }
    }

    private void saveCrashReport() {
        try {
            List<LogLine> lines = snapshot();
            LogAnalyzer la = new LogAnalyzer(lines, pkg, uid, new HashSet<>(pids));
            List<String> verdicts = new ArrayList<>();
            StringBuilder exits = new StringBuilder();
            CrashAnalyzer.exitReasons(this, pkg, exits, verdicts, 1);
            String v = la.verdict();
            if (v != null) verdicts.add(0, "Loglara göre: " + v);

            StringBuilder sb = header("OTOMATİK YAKALANAN KAPANMA");
            sb.append("\n══ SONUÇ ══\n");
            if (verdicts.isEmpty()) sb.append("• Süreç kapandı; neden logda görünmüyor. Aşağıdaki son satırlara bakın.\n");
            for (String s : verdicts) sb.append("• ").append(s).append('\n');
            sb.append("\n══ KAPANMA NEDENİ (Android kaydı) ══\n").append(exits);
            sb.append("\n══ LOGLAR ══\n");
            la.appendTo(sb, 80);

            File f = Reports.save(this, "cokme", sb.toString());
            Prefs.setLastReport(this, f.getAbsolutePath());
            String shortV = verdicts.isEmpty() ? "Süreç kapandı" : firstSentence(verdicts.get(0));
            notifyReport(label + " kapandı", shortV, f);
        } catch (Exception e) {
            main.post(() -> Toast.makeText(this, "Rapor kaydedilemedi: " + e.getMessage(), Toast.LENGTH_LONG).show());
        } finally {
            main.post(() -> reportPending = false);
        }
    }

    private void saveMarkReport() {
        new Thread(() -> {
            try {
                List<LogLine> lines = snapshot();
                LogAnalyzer la = new LogAnalyzer(lines, pkg, uid, new HashSet<>(pids));
                StringBuilder sb = header("'ŞİMDİ OLDU' ANI");
                sb.append("\n══ SONUÇ ══\n");
                String v = la.verdict();
                if (v != null) {
                    sb.append("• ").append(v).append('\n');
                } else {
                    sb.append("• Oyunun süreci ölmemiş: Android oyunu kapatmadı.\n"
                            + "• Yani ana menüye atma oyunun kendi kararı. Aşağıdaki 'Dikkat çeken satırlar' ve "
                            + "son satırlarda Exception / Error / timeout / disconnect / scene gibi kelimelere bakın: "
                            + "oyun bir hatayı yakalayıp sizi menüye döndürmüş olabilir (eksik dosya, sunucu, bölüm yükleme hatası).\n");
                }
                sb.append("\n══ LOGLAR ══\n");
                la.appendTo(sb, 150);
                File f = Reports.save(this, "isaret", sb.toString());
                Prefs.setLastReport(this, f.getAbsolutePath());
                notifyReport("An kaydedildi", "Raporu görmek için dokunun", f);
            } catch (Exception e) {
                main.post(() -> Toast.makeText(this, "Kaydedilemedi: " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }).start();
    }

    private StringBuilder header(String title) {
        StringBuilder sb = new StringBuilder();
        sb.append("ÇÖKME DEDEKTİFİ — ").append(title).append('\n');
        sb.append(label).append("  (").append(pkg).append(")\n");
        sb.append("Zaman: ").append(CrashAnalyzer.fmt(System.currentTimeMillis())).append('\n');
        sb.append("Telefon: ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL)
                .append(", Android ").append(Build.VERSION.RELEASE).append('\n');
        CrashAnalyzer.appendMemory(this, sb);
        return sb;
    }

    private static String firstSentence(String s) {
        int i = s.indexOf(". ");
        return i > 0 && i < 140 ? s.substring(0, i + 1) : (s.length() > 140 ? s.substring(0, 140) + "…" : s);
    }

    // ---------------------------------------------------------------- bildirimler

    private void createChannels() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CH_WATCH, "Canlı izleme", NotificationManager.IMPORTANCE_LOW));
        nm.createNotificationChannel(new NotificationChannel(CH_REPORT, "Çökme raporları", NotificationManager.IMPORTANCE_HIGH));
    }

    private PendingIntent servicePI(String action, int code) {
        Intent i = new Intent(this, WatchService.class).setAction(action);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private Notification watchNotification() {
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Builder(this, CH_WATCH)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("İzleniyor: " + label)
                .setContentText("Çökerse rapor kendiliğinden kaydedilir. Ana menüye atarsa 'Şimdi oldu'ya basın.")
                .setStyle(new Notification.BigTextStyle().bigText(
                        "Çökerse rapor kendiliğinden kaydedilir. Ana menüye atarsa hemen 'Şimdi oldu'ya basın."))
                .setOngoing(true)
                .setContentIntent(open)
                .addAction(new Notification.Action.Builder(null, "Şimdi oldu!", servicePI(ACTION_MARK, 1)).build())
                .addAction(new Notification.Action.Builder(null, "Durdur", servicePI(ACTION_STOP, 2)).build())
                .build();
    }

    private void notifyReport(String title, String text, File f) {
        Intent i = new Intent(this, MainActivity.class).putExtra(MainActivity.EXTRA_REPORT, f.getAbsolutePath())
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(this, 100 + (reportCount++ % 50), i,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new Notification.Builder(this, CH_REPORT)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();
        getSystemService(NotificationManager.class).notify(1000 + reportCount, n);
    }

    static void start(Context c, String pkg) {
        Intent i = new Intent(c, WatchService.class).setAction(ACTION_START).putExtra(EXTRA_PKG, pkg);
        c.startForegroundService(i);
    }

    static void stop(Context c) {
        c.startService(new Intent(c, WatchService.class).setAction(ACTION_STOP));
    }
}
