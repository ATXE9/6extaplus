package app.anersm.overlay;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Toast;

/**
 * Paylaş menüsündeki "AnersM": YouTube Music'te ⋮ → Paylaş → AnersM.
 * Ekranı yoktur; paylaşılan metni (genelde şarkının bağlantısı) servise iletir ve kapanır.
 * Bu yol bildirim erişimi gerektirmez.
 */
public class ShareActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        String text = in == null ? null : in.getStringExtra(Intent.EXTRA_TEXT);
        String subject = in == null ? null : in.getStringExtra(Intent.EXTRA_SUBJECT);
        if (text == null && subject == null) {
            Toast.makeText(this, "AnersM: paylaşılan şarkı okunamadı", Toast.LENGTH_LONG).show();
        } else if (!Perms.overlay(this)) {
            Toast.makeText(this, "AnersM: önce \"Üzerinde göster\" iznini ver", Toast.LENGTH_LONG).show();
            startActivity(new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } else {
            Intent s = new Intent(this, OverlayService.class).setAction(OverlayService.ACTION_SHARE);
            s.putExtra(Intent.EXTRA_TEXT, text);
            s.putExtra(Intent.EXTRA_SUBJECT, subject);
            startForegroundService(s);
            Toast.makeText(this, "AnersM: sözler aranıyor…", Toast.LENGTH_SHORT).show();
        }
        finish();
    }
}
