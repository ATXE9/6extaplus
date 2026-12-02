package app.anersm.overlay;

import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.media.MediaMetadata;
import android.media.session.MediaController;
import android.media.session.MediaSessionManager;
import android.media.session.PlaybackState;
import android.os.Handler;
import android.util.Log;

import java.util.List;

/**
 * YouTube Music'in (ya da seçilen uygulamanın) medya oturumunu izler: şarkı, kapak, çalıyor/duraklatıldı, konum.
 * Tüm geri çağrılar verilen Handler'ın iş parçacığında (ana iş parçacığı) gelir.
 */
final class MediaWatcher {
    private static final String TAG = "AnersM.Media";

    interface Callback {
        /** pkg == null: uygun oturum yok. noAccess: bildirim erişimi verilmemiş. */
        void onSession(String pkg, boolean noAccess);

        void onMetadata(MediaMetadata m);

        void onPlayback(PlaybackState s);
    }

    private final Context ctx;
    private final MediaSessionManager msm;
    private final ComponentName listener;
    private final Handler handler;
    private final Callback cb;

    private boolean anySource;
    private boolean started;
    private MediaController current;
    private final Runnable retry = new Runnable() {
        @Override
        public void run() {
            if (started) refresh();
        }
    };

    private final MediaSessionManager.OnActiveSessionsChangedListener sessionsListener =
            new MediaSessionManager.OnActiveSessionsChangedListener() {
                @Override
                public void onActiveSessionsChanged(List<MediaController> controllers) {
                    pick(controllers);
                }
            };

    private final MediaController.Callback controllerCb = new MediaController.Callback() {
        @Override
        public void onMetadataChanged(MediaMetadata metadata) {
            if (metadata != null) cb.onMetadata(metadata);
        }

        @Override
        public void onPlaybackStateChanged(PlaybackState state) {
            cb.onPlayback(state);
        }

        @Override
        public void onSessionDestroyed() {
            refresh();
        }
    };

    MediaWatcher(Context ctx, ComponentName listener, Handler handler, Callback cb) {
        this.ctx = ctx.getApplicationContext();
        this.msm = (MediaSessionManager) this.ctx.getSystemService(Context.MEDIA_SESSION_SERVICE);
        this.listener = listener;
        this.handler = handler;
        this.cb = cb;
    }

    void setAnySource(boolean any) {
        if (any == anySource) return;
        anySource = any;
        if (started) refresh();
    }

    void start() {
        started = true;
        try {
            msm.addOnActiveSessionsChangedListener(sessionsListener, listener, handler);
        } catch (SecurityException e) {
            Log.w(TAG, "no notification access: " + e);
        }
        refresh();
    }

    void stop() {
        started = false;
        handler.removeCallbacks(retry);
        try {
            msm.removeOnActiveSessionsChangedListener(sessionsListener);
        } catch (Exception ignored) { }
        detach();
    }

    MediaController controller() {
        return current;
    }

    String pkg() {
        return current == null ? null : current.getPackageName();
    }

    private void refresh() {
        handler.removeCallbacks(retry);
        try {
            pick(msm.getActiveSessions(listener));
        } catch (SecurityException e) {
            detach();
            cb.onSession(null, true);
            handler.postDelayed(retry, 3000); // erişim verilince kendiliğinden toparla
        }
    }

    private boolean accept(String pkg) {
        return anySource || Perms.isYtm(pkg);
    }

    private void pick(List<MediaController> list) {
        MediaController best = null;
        boolean bestPlaying = false;
        if (list != null) {
            for (MediaController c : list) {
                if (!accept(c.getPackageName())) continue;
                PlaybackState st = c.getPlaybackState();
                boolean playing = st != null && st.getState() == PlaybackState.STATE_PLAYING;
                if (best == null || (playing && !bestPlaying)) {
                    best = c;
                    bestPlaying = playing;
                }
            }
        }
        if (best == null) {
            boolean had = current != null;
            detach();
            cb.onSession(null, false);
            return;
        }
        if (current != null && current.getSessionToken().equals(best.getSessionToken())) {
            return; // aynı oturum, değişen bir şey yok
        }
        detach();
        current = best;
        current.registerCallback(controllerCb, handler);
        cb.onSession(current.getPackageName(), false);
        MediaMetadata md = current.getMetadata();
        if (md != null) cb.onMetadata(md);
        cb.onPlayback(current.getPlaybackState());
    }

    private void detach() {
        if (current != null) {
            try {
                current.unregisterCallback(controllerCb);
            } catch (Exception ignored) { }
            current = null;
        }
    }

    /* ---------- kapak yardımcıları (arka plan iş parçacığında kullan) ---------- */

    static Bitmap firstBitmap(MediaMetadata m) {
        String[] keys = {MediaMetadata.METADATA_KEY_ALBUM_ART, MediaMetadata.METADATA_KEY_ART, MediaMetadata.METADATA_KEY_DISPLAY_ICON};
        for (String k : keys) {
            Bitmap b = m.getBitmap(k);
            if (b != null && !b.isRecycled()) return b;
        }
        return null;
    }

    static String firstUri(MediaMetadata m) {
        String[] keys = {MediaMetadata.METADATA_KEY_ALBUM_ART_URI, MediaMetadata.METADATA_KEY_ART_URI, MediaMetadata.METADATA_KEY_DISPLAY_ICON_URI};
        for (String k : keys) {
            String u = m.getString(k);
            if (u != null && u.length() > 4) return u;
        }
        return null;
    }
}
