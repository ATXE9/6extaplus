package app.anersm.overlay;

import android.service.notification.NotificationListenerService;

/**
 * Boş bir bildirim dinleyicisi. Tek işi: kullanıcı "Bildirim erişimi" verince Android'in
 * MediaSessionManager.getActiveSessions() ile diğer uygulamaların medya oturumlarını
 * (şarkı adı, kapak, konum) okumamıza izin vermesi. Hiçbir bildirimin içeriğini okumayız.
 */
public class MediaListener extends NotificationListenerService {
}
