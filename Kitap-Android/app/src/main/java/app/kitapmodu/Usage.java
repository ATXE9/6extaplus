package app.kitapmodu;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.os.Process;

/** Kullanım erişimi: hangi uygulamanın/ekranın öne geldiğini görmek için (isteğe bağlı). */
final class Usage {
    private final UsageStatsManager usm;
    private long from;

    Usage(Context c) {
        usm = (UsageStatsManager) c.getSystemService(Context.USAGE_STATS_SERVICE);
        from = System.currentTimeMillis();
    }

    @SuppressWarnings("deprecation")
    static boolean granted(Context c) {
        try {
            AppOpsManager aom = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
            int mode = Build.VERSION.SDK_INT >= 29
                    ? aom.unsafeCheckOpNoThrow("android:get_usage_stats", Process.myUid(), c.getPackageName())
                    : aom.checkOpNoThrow("android:get_usage_stats", Process.myUid(), c.getPackageName());
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception e) {
            return false;
        }
    }

    static String launcher(Context c) {
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        ResolveInfo ri = c.getPackageManager().resolveActivity(i, 0);
        return ri == null || ri.activityInfo == null ? "" : ri.activityInfo.packageName;
    }

    /** Son sorgudan beri öne gelen en son ekran: {paket, sınıf} ya da null. */
    @SuppressWarnings("deprecation")
    String[] latest() {
        long now = System.currentTimeMillis();
        UsageEvents ev;
        try {
            ev = usm.queryEvents(from - 500, now);
        } catch (Exception e) {
            return null;
        }
        from = now;
        if (ev == null) return null;
        UsageEvents.Event e = new UsageEvents.Event();
        String[] last = null;
        while (ev.hasNextEvent()) {
            ev.getNextEvent(e);
            if (e.getEventType() == UsageEvents.Event.MOVE_TO_FOREGROUND) {
                last = new String[]{e.getPackageName(), e.getClassName() == null ? "" : e.getClassName()};
            }
        }
        return last;
    }
}
