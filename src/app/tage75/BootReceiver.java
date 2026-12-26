package app.tage75;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Android löscht Alarme bei Neustart und Update, hier werden sie neu gesetzt. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
                || Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a)) {
            Alarms.scheduleStored(c);
        }
    }
}
