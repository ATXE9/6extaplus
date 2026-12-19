package app.cokmededektifi;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Tek bir logcat satırı ("-v threadtime -v uid" biçimi). */
final class LogLine {
    // 12-19 14:03:12.345 10123:  1234  1250 I Unity   : mesaj
    // 12-19 14:03:12.345  1234  1250 I Unity   : mesaj      (uid sütunu olmayan telefonlar)
    private static final Pattern P = Pattern.compile(
            "^(\\d\\d-\\d\\d\\s+\\d\\d:\\d\\d:\\d\\d\\.\\d+)\\s+(?:(\\S+):\\s*)?(\\d+)\\s+(\\d+)\\s+([VDIWEFA])\\s+(.*)$");

    final String raw;
    String time = "";
    /** Sayısal uid; bilinmiyorsa -1. */
    int uid = -1;
    /** uid sütunundaki ad (ör. "root", "system"); sayı değilse. */
    String uidName = null;
    int pid = -1;
    int tid = -1;
    char level = '?';
    String tag = "";
    String msg;

    private LogLine(String raw) {
        this.raw = raw;
        this.msg = raw;
    }

    static LogLine parse(String s) {
        LogLine l = new LogLine(s);
        Matcher m = P.matcher(s);
        if (!m.matches()) return l;
        l.time = m.group(1);
        String u = m.group(2);
        if (u != null) {
            try {
                l.uid = Integer.parseInt(u.trim());
            } catch (NumberFormatException e) {
                l.uidName = u.trim();
            }
        }
        l.pid = Integer.parseInt(m.group(3));
        l.tid = Integer.parseInt(m.group(4));
        l.level = m.group(5).charAt(0);
        String rest = m.group(6);
        int c = rest.indexOf(": ");
        if (c >= 0) {
            l.tag = rest.substring(0, c).trim();
            l.msg = rest.substring(c + 2);
        } else if (rest.endsWith(":")) {
            l.tag = rest.substring(0, rest.length() - 1).trim();
            l.msg = "";
        } else {
            l.msg = rest;
        }
        return l;
    }

    /** Rapor için kısa gösterim: saat + seviye + etiket + mesaj. */
    String shortText() {
        if (time.isEmpty()) return raw;
        String t = time.length() > 6 ? time.substring(6) : time; // tarihi at
        return t + " " + level + " " + tag + ": " + msg;
    }

    boolean isWarnOrWorse() {
        return level == 'W' || level == 'E' || level == 'F' || level == 'A';
    }
}
