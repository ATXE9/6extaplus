package app.cokmededektifi;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Logcat satırlarından seçilen uygulamaya ait satırları ayıklar, çökme / öldürülme
 * izlerini (işaretleri) bulur ve Türkçe açıklama üretir.
 */
final class LogAnalyzer {

    enum Kind {
        NATIVE("YEREL ÇÖKME (oyun motoru / grafik sürücüsü)", 7),
        CRASH("ÇÖKME (yakalanmamış Java hatası)", 6),
        ANR("DONMA (uygulama yanıt vermiyor)", 5),
        OOM("BELLEK BİTTİ (oyunun kendi belleği)", 4),
        LMK("BELLEK YETMEDİ (Android oyunu öldürdü)", 4),
        KILLED("SİSTEM KAPATTI", 2),
        DIED("SÜREÇ SONA ERDİ", 1);

        final String title;
        final int priority;

        Kind(String title, int priority) {
            this.title = title;
            this.priority = priority;
        }
    }

    static final class Marker {
        final Kind kind;
        final int index;
        final LogLine line;
        String detail;

        Marker(Kind kind, int index, LogLine line, String detail) {
            this.kind = kind;
            this.index = index;
            this.line = line;
            this.detail = detail;
        }
    }

    private static final Pattern START_PROC = Pattern.compile("Start proc (\\d+):([^/\\s]+)");
    private static final Pattern HAS_DIED = Pattern.compile("Process (\\S+) \\(pid (\\d+)\\) has died");
    private static final Pattern KILLING = Pattern.compile("Killing (\\d+):([^/\\s]+)/\\S+(?: \\(adj -?\\d+\\))?: ?(.*)");
    private static final Pattern FATAL_SIGNAL = Pattern.compile("Fatal signal (\\d+) \\((\\w+)\\)");
    private static final Pattern FRAME = Pattern.compile("#(\\d+) pc [0-9a-fA-F]+\\s+(\\S+)(.*)");
    private static final Pattern HINT = Pattern.compile(
            "(?i)(exception|error|fail|crash|timeout|time out|disconnect|kick|banned|cheat|hile|" +
            "out of memory|outofmemory|scene|loadlevel|level|loading|bölüm|mahalle|turk|türk|" +
            "assetbundle|download|server|sunucu|null)");

    final String pkg;
    final int uid;
    final List<LogLine> lines;
    final boolean[] mine;
    final Set<Integer> pids = new HashSet<>();
    final List<Marker> markers = new ArrayList<>();
    int mineCount = 0;
    boolean unity = false;

    LogAnalyzer(List<LogLine> lines, String pkg, int uid, Set<Integer> knownPids) {
        this.lines = lines;
        this.pkg = pkg;
        this.uid = uid;
        this.mine = new boolean[lines.size()];
        if (knownPids != null) pids.addAll(knownPids);
        scan();
    }

    /** Mesaj bu paketi tam adıyla (başka bir paketin ön eki olarak değil) anıyor mu? */
    static boolean mentions(String msg, String pkg) {
        if (msg == null) return false;
        int from = 0;
        while (true) {
            int i = msg.indexOf(pkg, from);
            if (i < 0) return false;
            int end = i + pkg.length();
            boolean leftOk = i == 0 || !isNameChar(msg.charAt(i - 1));
            boolean rightOk = end >= msg.length() || !isNameChar(msg.charAt(end)) || msg.charAt(end) == ':';
            // ':' alt süreç demek (com.oyun:servis); '.' ise başka bir paket olabilir
            if (end < msg.length() && msg.charAt(end) == '.') rightOk = false;
            if (leftOk && rightOk) return true;
            from = i + 1;
        }
    }

    private static boolean isNameChar(char c) {
        return Character.isLetterOrDigit(c) || c == '_' || c == '.';
    }

    private boolean isProcOfPkg(String proc) {
        return proc.equals(pkg) || proc.startsWith(pkg + ":");
    }

    private void scan() {
        for (int i = 0; i < lines.size(); i++) {
            LogLine l = lines.get(i);
            Matcher sp = START_PROC.matcher(l.msg);
            if (sp.find() && isProcOfPkg(sp.group(2))) {
                pids.add(Integer.parseInt(sp.group(1)));
            }
            boolean m = (uid > 0 && l.uid == uid) || (l.pid > 0 && pids.contains(l.pid));
            mine[i] = m;
            if (m) {
                mineCount++;
                if (l.tag.equals("Unity") || l.tag.equalsIgnoreCase("il2cpp") || l.tag.equals("Mono")) unity = true;
            }
            detect(i, l, m);
        }
    }

    private void add(Kind k, int i, LogLine l, String detail) {
        // Aynı olayın tekrar eden satırlarını birleştir
        if (!markers.isEmpty()) {
            Marker last = markers.get(markers.size() - 1);
            if (i - last.index < 60 && last.kind == k) return;
        }
        markers.add(new Marker(k, i, l, detail));
    }

    private void detect(int i, LogLine l, boolean m) {
        String msg = l.msg;
        String tag = l.tag;

        if (tag.equals("AndroidRuntime") && msg.startsWith("FATAL EXCEPTION")) {
            boolean ours = m;
            for (int j = i + 1; j < Math.min(lines.size(), i + 4) && !ours; j++) {
                String n = lines.get(j).msg;
                if (n.startsWith("Process: ") && mentions(n, pkg)) ours = true;
            }
            if (ours) add(Kind.CRASH, i, l, exceptionAfter(i));
            return;
        }
        if (msg.contains("Fatal signal") && (m || mentions(msg, pkg))) {
            Matcher f = FATAL_SIGNAL.matcher(msg);
            add(Kind.NATIVE, i, l, f.find() ? f.group(2) + " (sinyal " + f.group(1) + ")" : null);
            return;
        }
        if (msg.contains(">>> " + pkg) && msg.contains("<<<")) {
            add(Kind.NATIVE, i, l, null);
            return;
        }
        if (msg.startsWith("ANR in ") && mentions(msg, pkg)) {
            add(Kind.ANR, i, l, null);
            return;
        }
        if ((tag.equals("lowmemorykiller") || tag.equals("lmkd")) && mentions(msg, pkg)) {
            add(Kind.LMK, i, l, null);
            return;
        }
        if (m && (msg.contains("OutOfMemoryError") || msg.toLowerCase(Locale.ROOT).contains("out of memory"))) {
            add(Kind.OOM, i, l, null);
            return;
        }
        // events tamponu: am_crash / am_anr / am_kill / am_proc_died / am_low_memory
        if (tag.equals("am_crash") && mentions(msg, pkg)) {
            add(Kind.CRASH, i, l, eventField(msg, 4));
            return;
        }
        if (tag.equals("am_anr") && mentions(msg, pkg)) {
            add(Kind.ANR, i, l, null);
            return;
        }
        if (tag.equals("am_kill") && mentions(msg, pkg)) {
            String reason = eventField(msg, 4);
            add(isMemoryReason(reason) ? Kind.LMK : Kind.KILLED, i, l, reason);
            return;
        }
        if (tag.equals("am_proc_died") && mentions(msg, pkg)) {
            add(Kind.DIED, i, l, null);
            return;
        }
        if (tag.equals("ActivityManager")) {
            Matcher k = KILLING.matcher(msg);
            if (k.find() && isProcOfPkg(k.group(2))) {
                String reason = k.group(3);
                add(isMemoryReason(reason) ? Kind.LMK : Kind.KILLED, i, l, reason);
                return;
            }
            Matcher d = HAS_DIED.matcher(msg);
            if (d.find() && isProcOfPkg(d.group(1))) {
                add(Kind.DIED, i, l, null);
            }
        }
    }

    private static boolean isMemoryReason(String r) {
        if (r == null) return false;
        String s = r.toLowerCase(Locale.ROOT);
        return s.contains("memory") || s.contains("lmk") || s.contains("min2") || s.contains("oom");
    }

    /** events satırı "[a,b,c,...]" içinden n. alanı (0'dan) döndürür. */
    private static String eventField(String msg, int n) {
        int a = msg.indexOf('['), b = msg.lastIndexOf(']');
        if (a < 0 || b <= a) return null;
        String[] parts = msg.substring(a + 1, b).split(",");
        return n < parts.length ? parts[n].trim() : null;
    }

    private String exceptionAfter(int i) {
        String first = null, cause = null;
        for (int j = i + 1; j < Math.min(lines.size(), i + 200); j++) {
            LogLine n = lines.get(j);
            if (!n.tag.equals("AndroidRuntime")) continue;
            String s = n.msg.trim();
            if (s.startsWith("Process: ") || s.startsWith("FATAL EXCEPTION") || s.startsWith("at ")) continue;
            if (s.startsWith("Caused by: ")) cause = s.substring(11);
            else if (first == null && (s.contains("Exception") || s.contains("Error"))) first = s;
        }
        if (cause != null) return cause;
        return first;
    }

    /** Son kapanma kümesindeki en ciddi işaret (yoksa null). */
    Marker primary() {
        if (markers.isEmpty()) return null;
        Marker last = markers.get(markers.size() - 1);
        Marker best = last;
        for (int k = markers.size() - 1; k >= 0; k--) {
            Marker mk = markers.get(k);
            if (last.index - mk.index > 800) break;
            if (mk.kind.priority > best.kind.priority) best = mk;
        }
        return best;
    }

    private int clusterStart() {
        if (markers.isEmpty()) return lines.size();
        Marker last = markers.get(markers.size() - 1);
        int start = last.index;
        for (int k = markers.size() - 1; k >= 0; k--) {
            Marker mk = markers.get(k);
            if (last.index - mk.index > 800) break;
            start = mk.index;
        }
        return start;
    }

    /** Yerel çökmenin kütüphanesini (ör. libunity.so) backtrace'ten bulur. */
    String nativeLibrary(Marker p) {
        String firstLib = null;
        for (int j = p.index; j < Math.min(lines.size(), p.index + 400); j++) {
            Matcher f = FRAME.matcher(lines.get(j).msg.trim());
            if (!f.find()) continue;
            String path = f.group(2);
            String lib = path.substring(path.lastIndexOf('/') + 1);
            if (firstLib == null) firstLib = lib;
            if (!lib.startsWith("libc.so") && !lib.startsWith("libart") && !lib.startsWith("libbase")) return lib;
        }
        return firstLib;
    }

    static String explainLibrary(String lib) {
        if (lib == null) return "";
        String l = lib.toLowerCase(Locale.ROOT);
        if (l.contains("libunity")) return "Unity oyun motorunun kendisi";
        if (l.contains("libil2cpp")) return "oyunun kendi kodu (C#, il2cpp ile derlenmiş)";
        if (l.contains("libmono")) return "oyunun kendi kodu (C#, Mono)";
        if (l.contains("libmain")) return "oyunun başlangıç kodu (Unity)";
        if (l.contains("gles") || l.contains("vulkan") || l.contains("mali") || l.contains("adreno")
                || l.contains("powervr") || l.contains("libgpu") || l.contains("libsc-a3xx"))
            return "telefonun grafik (GPU) sürücüsü — o bölümün grafikleri sürücüyü çökertiyor olabilir";
        if (l.contains("libfmod") || l.contains("libaudio") || l.contains("libopensles") || l.contains("aaudio"))
            return "ses kütüphanesi";
        if (l.contains("libc.so")) return "C kütüphanesi (genelde kod bilerek 'abort' etti; 'Abort message' satırına bakın)";
        return "oyunla gelen yerel kütüphane";
    }

    /** Tek paragraflık Türkçe sonuç. Kapanma izi yoksa null. */
    String verdict() {
        Marker p = primary();
        if (p == null) return null;
        StringBuilder v = new StringBuilder();
        v.append(p.kind.title).append(" — saat ").append(p.line.shortText().split(" ")[0]).append(". ");
        switch (p.kind) {
            case CRASH:
                v.append("Oyunun kodu yakalanmamış bir hata fırlattı ve Android onu kapattı.");
                if (p.detail != null) v.append(" Hata: ").append(p.detail);
                break;
            case NATIVE: {
                v.append("Oyun motoru seviyesinde (C/C++) bir çökme oldu");
                if (p.detail != null) v.append(", ").append(p.detail);
                v.append('.');
                String lib = nativeLibrary(p);
                if (lib != null) v.append(" Çöken yer: ").append(lib).append(" → ").append(explainLibrary(lib)).append('.');
                break;
            }
            case ANR:
                v.append("Oyun birkaç saniye boyunca dondu (genelde ağır bir bölüm yüklenirken), Android de kapattı.");
                break;
            case OOM:
                v.append("Oyun kendine ayrılan belleği aştı. Ağır bir bölüm yüklenirken olur.");
                break;
            case LMK:
                v.append("Telefonun RAM'i yetmedi; Android belleği boşaltmak için oyunu öldürdü. "
                        + "Arka plandaki uygulamaları kapatıp tekrar deneyin; grafik ayarı varsa düşürün.");
                if (p.detail != null) v.append(" (sistem notu: ").append(p.detail).append(')');
                break;
            case KILLED:
                v.append("Android oyunu kapattı");
                if (p.detail != null && !p.detail.isEmpty()) v.append(", neden: ").append(p.detail);
                v.append('.');
                break;
            case DIED:
                v.append("Oyunun süreci bitti ama logda nedeni yazmıyor. Bu çoğunlukla oyunun kendini kapatması "
                        + "ya da logların önceden silinmiş olmasıdır; 'Kapanma nedenleri' bölümüne bakın.");
                break;
        }
        return v.toString();
    }

    /** Log bölümünü rapora yazar. */
    void appendTo(StringBuilder sb, int contextLines) {
        sb.append("Okunan log satırı: ").append(lines.size())
                .append(", bu uygulamaya ait: ").append(mineCount).append('\n');
        if (unity) sb.append("Bu bir Unity oyunu (bütün bölümler tek ekranda çalışır; bölümü loglardan anlarız).\n");
        if (mineCount == 0) {
            sb.append("Bu uygulamaya ait satır bulunamadı. Oyunu açıp sorunu yaşadıktan hemen sonra analiz edin "
                    + "ya da 'Canlı izleme'yi kullanın (telefonun log tamponu küçüktür, eski satırlar silinir).\n");
        }

        if (!markers.isEmpty()) {
            sb.append("\nBulunan olaylar:\n");
            int from = Math.max(0, markers.size() - 12);
            for (int k = from; k < markers.size(); k++) {
                Marker mk = markers.get(k);
                sb.append(" • ").append(mk.line.shortText().split(" ")[0]).append("  ").append(mk.kind.title);
                if (mk.detail != null && !mk.detail.isEmpty()) sb.append(" — ").append(mk.detail);
                sb.append('\n');
            }
            Marker p = primary();
            sb.append("\nÇökme ayrıntısı:\n");
            appendMarkerDetail(sb, p);
        }

        int end = clusterStart();
        List<LogLine> before = new ArrayList<>();
        for (int i = end - 1; i >= 0 && before.size() < contextLines; i--) {
            if (mine[i]) before.add(0, lines.get(i));
        }
        sb.append(markers.isEmpty()
                ? "\nKapanma izi yok. Oyunun son " + before.size() + " log satırı:\n"
                : "\nKapanmadan hemen önceki son " + before.size() + " satır (oyunun o an ne yaptığı):\n");
        for (LogLine l : before) sb.append(l.isWarnOrWorse() ? "⚠ " : "  ").append(l.shortText()).append('\n');

        List<LogLine> hints = new ArrayList<>();
        for (int i = lines.size() - 1; i >= 0 && hints.size() < 25; i--) {
            if (!mine[i]) continue;
            LogLine l = lines.get(i);
            if ((l.isWarnOrWorse() || l.tag.equals("Unity")) && HINT.matcher(l.msg).find()) hints.add(0, l);
        }
        if (!hints.isEmpty()) {
            sb.append("\nDikkat çeken satırlar (hata, bölüm yükleme, bağlantı…):\n");
            for (LogLine l : hints) sb.append("  ").append(l.shortText()).append('\n');
        }
    }

    private void appendMarkerDetail(StringBuilder sb, Marker p) {
        int shown = 0;
        switch (p.kind) {
            case CRASH:
                for (int j = p.index; j < lines.size() && shown < 40; j++) {
                    LogLine l = lines.get(j);
                    if (l.tag.equals("AndroidRuntime") || l.tag.equals("am_crash")) {
                        sb.append("  ").append(l.msg).append('\n');
                        shown++;
                    }
                }
                break;
            case NATIVE:
                for (int j = p.index; j < Math.min(lines.size(), p.index + 600) && shown < 40; j++) {
                    LogLine l = lines.get(j);
                    String s = l.msg.trim();
                    boolean crashTag = l.tag.equals("DEBUG") || l.tag.equals("libc") || l.tag.equals("crash_dump64")
                            || l.tag.equals("crash_dump32") || l.tag.equals("tombstoned");
                    if (!crashTag && !(mine[j] && s.contains("Fatal signal"))) continue;
                    if (s.startsWith("#") || s.contains("signal") || s.startsWith("Abort message")
                            || s.startsWith("pid:") || s.startsWith("Cause:") || s.contains(">>>")) {
                        sb.append("  ").append(s).append('\n');
                        shown++;
                    }
                }
                String lib = nativeLibrary(p);
                if (lib != null) sb.append("  → ").append(lib).append(": ").append(explainLibrary(lib)).append('\n');
                break;
            case ANR:
                for (int j = p.index; j < Math.min(lines.size(), p.index + 40) && shown < 12; j++) {
                    LogLine l = lines.get(j);
                    if (l.tag.equals("ActivityManager") || l.tag.equals("am_anr")) {
                        sb.append("  ").append(l.msg).append('\n');
                        shown++;
                    }
                }
                break;
            default:
                sb.append("  ").append(p.line.shortText()).append('\n');
        }
    }
}
