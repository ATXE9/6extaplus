package app.anersm.overlay;

import android.app.AppOpsManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;
import android.text.TextUtils;

/** İzin kontrolleri ve YouTube Music paket adları. */
final class Perms {
    static final String[] YTM_PACKAGES = {
            "com.google.android.apps.youtube.music",
            "app.revanced.android.apps.youtube.music",
            "com.vanced.android.apps.youtube.music"
    };

    private Perms() {}

    static boolean isYtm(String pkg) {
        if (pkg == null) return false;
        for (String p : YTM_PACKAGES) if (p.equals(pkg)) return true;
        return false;
    }

    static boolean overlay(Context c) {
        return Settings.canDrawOverlays(c);
    }

    /** Bildirim erişimi: medya oturumlarını okumak için gerekli. */
    static boolean listener(Context c) {
        String flat = Settings.Secure.getString(c.getContentResolver(), "enabled_notification_listeners");
        if (TextUtils.isEmpty(flat)) return false;
        ComponentName me = new ComponentName(c, MediaListener.class);
        for (String part : flat.split(":")) {
            ComponentName cn = ComponentName.unflattenFromString(part);
            if (cn != null && cn.equals(me)) return true;
        }
        return false;
    }

    /** Kullanım erişimi: hangi uygulamanın ekranda olduğunu görmek için (isteğe bağlı). */
    @SuppressWarnings("deprecation")
    static boolean usage(Context c) {
        try {
            AppOpsManager aom = (AppOpsManager) c.getSystemService(Context.APP_OPS_SERVICE);
            int mode;
            if (Build.VERSION.SDK_INT >= 29) {
                mode = aom.unsafeCheckOpNoThrow("android:get_usage_stats", Process.myUid(), c.getPackageName());
            } else {
                mode = aom.checkOpNoThrow("android:get_usage_stats", Process.myUid(), c.getPackageName());
            }
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception e) {
            return false;
        }
    }

    static boolean notifications(Context c) {
        if (Build.VERSION.SDK_INT < 33) return true;
        return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
    }

    /** Kurulu YouTube Music paketi (yoksa null). */
    static String installedYtm(Context c) {
        PackageManager pm = c.getPackageManager();
        for (String p : YTM_PACKAGES) {
            try {
                pm.getPackageInfo(p, 0);
                return p;
            } catch (PackageManager.NameNotFoundException ignored) { }
        }
        return null;
    }
}
