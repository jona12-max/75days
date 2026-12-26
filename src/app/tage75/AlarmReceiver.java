package app.tage75;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        int id = i.getIntExtra("id", 0);
        // Während einer Satzpause zeigt die offene App den Timer selbst.
        if (id == Alarms.REST_ID && MainActivity.visible) return;
        String channel = i.getStringExtra("channel");
        Alarms.show(c, id, i.getStringExtra("title"), i.getStringExtra("body"), channel == null ? "training" : channel, i.getStringExtra("route"));
    }
}
