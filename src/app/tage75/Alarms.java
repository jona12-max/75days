package app.tage75;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/** Plant Erinnerungen. Die Liste kommt fertig aus der App-Oberfläche und liegt als "alarms" in der Ablage. */
final class Alarms {
    static final int REST_ID = 9000;
    static final int TEST_ID = 9001;
    private static final int MAX = 200;

    private Alarms() {}

    static void replaceAll(Context c, String json) {
        cancelAll(c);
        Store.save(c, "alarms", json);
        scheduleStored(c);
    }

    private static void cancelAll(Context c) {
        try {
            int n = new JSONArray(Store.load(c, "alarms")).length();
            for (int i = 0; i < Math.min(n, MAX); i++) cancel(c, i);
        } catch (Exception ignored) {
            // Noch keine Liste gespeichert.
        }
    }

    static void scheduleStored(Context c) {
        try {
            JSONArray list = new JSONArray(Store.load(c, "alarms"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < Math.min(list.length(), MAX); i++) {
                JSONObject a = list.getJSONObject(i);
                if (a.getLong("at") > now) {
                    set(c, i, a.getLong("at"), a.optString("title"), a.optString("body"), a.optString("channel", "training"), a.optString("route"));
                }
            }
        } catch (Exception ignored) {
            // Leere oder fehlende Liste: nichts zu planen.
        }
    }

    private static PendingIntent intent(Context c, int id, Intent i) {
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void cancel(Context c, int id) {
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(intent(c, id, new Intent(c, AlarmReceiver.class)));
    }

    static void set(Context c, int id, long at, String title, String body, String channel, String route) {
        Intent i = new Intent(c, AlarmReceiver.class);
        i.putExtra("id", id).putExtra("title", title).putExtra("body", body).putExtra("channel", channel).putExtra("route", route);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = intent(c, id, i);
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        }
    }

    static void channels(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel("plan", "Wochenplanung", NotificationManager.IMPORTANCE_HIGH));
        nm.createNotificationChannel(new NotificationChannel("training", "Training steht an", NotificationManager.IMPORTANCE_HIGH));
        nm.createNotificationChannel(new NotificationChannel("check", "Tag abhaken", NotificationManager.IMPORTANCE_DEFAULT));
        nm.createNotificationChannel(new NotificationChannel("pause", "Satzpause vorbei", NotificationManager.IMPORTANCE_HIGH));
    }

    static void show(Context c, int id, String title, String body, String channel, String route) {
        channels(c);
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("route", route);
        PendingIntent p = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_stat).setColor(0xFF1F5C86)
                .setContentTitle(title).setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(p).setAutoCancel(true).build();
        // Eine Meldung pro Kanal: eine neue ersetzt die alte, statt sich zu stapeln.
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(channel, 1, n);
    }
}
