import static org.junit.Assert.*;
import android.app.*; import android.content.*; import android.webkit.WebView; import android.widget.FrameLayout;
import app.tage75.*; import java.util.*; import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config; import org.robolectric.shadows.*;
import static org.robolectric.Shadows.shadowOf;
@RunWith(RobolectricTestRunner.class) @Config(sdk = 27, manifest = Config.NONE)
public class NativeTest {
  Context c() { return RuntimeEnvironment.application; }
  Object bridge(MainActivity a) throws Exception { WebView w = (WebView) ((FrameLayout) ((android.view.ViewGroup) a.findViewById(android.R.id.content)).getChildAt(0)).getChildAt(0); return shadowOf(w).getJavascriptInterface("Native"); }
  Object call(Object b, String m, Object... x) throws Exception { for (java.lang.reflect.Method q : b.getClass().getDeclaredMethods()) if (q.getName().equals(m)) { q.setAccessible(true); return q.invoke(b, x); } throw new Exception(m); }
  List<ShadowAlarmManager.ScheduledAlarm> alarms() { return shadowOf((AlarmManager) c().getSystemService("alarm")).getScheduledAlarms(); }
  String json(long... at) { StringBuilder s = new StringBuilder("["); for (long t : at) s.append(s.length() > 1 ? "," : "").append("{\"at\":" + t + ",\"title\":\"Krafttraining um 17:30\",\"body\":\"Mini zählt\",\"channel\":\"training\",\"route\":\"training\"}"); return s + "]"; }

  @Test public void wegVomAlarmBisZurApp() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).create().start().resume().get(); Object b = bridge(a);
    assertEquals("", call(b, "load", "state")); assertEquals(true, call(b, "save", "state", "{\"ä\":1}")); assertEquals("{\"ä\":1}", call(b, "load", "state"));
    long n = System.currentTimeMillis(); call(b, "schedule", json(n - 5000, n + 60000, n + 120000, n + 180000)); assertEquals(3, alarms().size());
    call(b, "schedule", json(n + 60000)); assertEquals("alte Alarme sind weg", 1, alarms().size()); assertEquals(n + 60000, alarms().get(0).triggerAtTime); assertEquals(AlarmManager.RTC_WAKEUP, alarms().get(0).type);
    Intent i = shadowOf(alarms().get(0).operation).getSavedIntent(); assertEquals(AlarmReceiver.class.getName(), i.getComponent().getClassName());
    new AlarmReceiver().onReceive(c(), i); NotificationManager nm = (NotificationManager) c().getSystemService("notification"); List<Notification> l = shadowOf(nm).getAllNotifications(); assertEquals(1, l.size());
    assertEquals("Krafttraining um 17:30", l.get(0).extras.getString("android.title")); assertEquals("training", l.get(0).getChannelId());
    Intent open = shadowOf(l.get(0).contentIntent).getSavedIntent(); assertEquals("training", open.getStringExtra("route"));
    MainActivity a2 = Robolectric.buildActivity(MainActivity.class, open).create().get(); Object b2 = bridge(a2); assertEquals("training", call(b2, "takeRoute")); assertEquals("", call(b2, "takeRoute"));
  }
  @Test public void neustartSetztAlarmeNeu() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).create().get(); call(bridge(a), "schedule", json(System.currentTimeMillis() + 60000, System.currentTimeMillis() + 90000));
    alarms().clear(); shadowOf((AlarmManager) c().getSystemService("alarm")).getScheduledAlarms().clear();
    new BootReceiver().onReceive(c(), new Intent(Intent.ACTION_BOOT_COMPLETED)); assertEquals(2, alarms().size());
  }
  @Test public void satzpauseNurImHintergrund() throws Exception {
    org.robolectric.android.controller.ActivityController<MainActivity> k = Robolectric.buildActivity(MainActivity.class).create().start().resume(); Object b = bridge(k.get()); call(b, "rest", (double) (System.currentTimeMillis() + 90000));
    Intent i = shadowOf(alarms().get(0).operation).getSavedIntent(); NotificationManager nm = (NotificationManager) c().getSystemService("notification");
    new AlarmReceiver().onReceive(c(), i); assertEquals(0, shadowOf(nm).getAllNotifications().size()); k.pause(); new AlarmReceiver().onReceive(c(), i); assertEquals(1, shadowOf(nm).getAllNotifications().size());
    call(b, "rest", 0d); assertEquals(0, alarms().size());
    call(b, "testNotify"); assertEquals(1, alarms().size()); call(b, "vibrate", 10); call(b, "keepAwake", true); call(b, "export", "x.json", "{}"); assertEquals(Intent.ACTION_CREATE_DOCUMENT, shadowOf(k.get()).getNextStartedActivityForResult().intent.getAction());
  }
}
