package app.anersm.overlay;

import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

/** Hızlı ayarlar paneli düğmesi: aşağı çek, AnersM'e dokun — aç/kapat. */
public class OverlayTile extends TileService {

    static void refresh(Context c) {
        try {
            TileService.requestListeningState(c, new ComponentName(c, OverlayTile.class));
        } catch (Exception ignored) { }
    }

    @Override
    public void onStartListening() {
        update();
    }

    @Override
    public void onClick() {
        if (OverlayService.running) {
            stopService(new Intent(this, OverlayService.class));
        } else if (!Perms.overlay(this) || !Perms.listener(this)) {
            Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (Build.VERSION.SDK_INT >= 34) {
                startActivityAndCollapse(PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_IMMUTABLE));
            } else {
                startActivityAndCollapse(i);
            }
        } else {
            startForegroundService(new Intent(this, OverlayService.class));
        }
    }

    private void update() {
        Tile t = getQsTile();
        if (t == null) return;
        t.setState(OverlayService.running ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        t.setLabel("AnersM");
        t.updateTile();
    }
}
