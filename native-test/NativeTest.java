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
  Object up(String m, Object... x) throws Throwable { Class<?> u = Class.forName("app.tage75.Updater"); for (java.lang.reflect.Method q : u.getDeclaredMethods()) if (q.getName().equals(m) && q.getParameterTypes().length == x.length) { q.setAccessible(true); try { return q.invoke(null, x); } catch (java.lang.reflect.InvocationTargetException e) { throw e.getCause(); } } throw new Exception(m); }
  @Test public void updateLadenUndPruefen() throws Throwable {
    final byte[] apk = new byte[300000]; new Random(1).nextBytes(apk); StringBuilder sha = new StringBuilder(); for (byte x : java.security.MessageDigest.getInstance("SHA-256").digest(apk)) sha.append(String.format("%02x", x));
    final Map<String, byte[]> files = new HashMap<String, byte[]>(); files.put("/75-tage-4.apk", apk);
    com.sun.net.httpserver.HttpServer s = com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1", 0), 0);
    s.createContext("/", new com.sun.net.httpserver.HttpHandler() { public void handle(com.sun.net.httpserver.HttpExchange e) throws java.io.IOException { byte[] r = files.get(e.getRequestURI().getPath()); e.sendResponseHeaders(r == null ? 404 : 200, r == null ? -1 : r.length); if (r != null) e.getResponseBody().write(r); e.close(); } });
    s.start(); String src = "http://127.0.0.1:" + s.getAddress().getPort() + "/"; java.io.File dir = c().getCacheDir(), f = new java.io.File(dir, "update.apk");
    try {
      try { up("latest", src); fail(); } catch (Exception e) { assertEquals("HTTP 404", e.getMessage()); }
      String v = "{\"versionCode\":4,\"versionName\":\"4.0\",\"file\":\"%s\",\"sha256\":\"%s\"}";
      files.put("/version.json", String.format(v, "../x.apk", sha).getBytes("UTF-8")); try { up("latest", src); fail(); } catch (Exception e) { assertTrue(e.getMessage().contains("unvollständig")); }
      files.put("/version.json", String.format(v, "75-tage-4.apk", sha).getBytes("UTF-8")); Object info = up("latest", src); final List<Integer> p = new ArrayList<Integer>();
      Class<?> pc = Class.forName("app.tage75.Updater$Progress"); Object pr = java.lang.reflect.Proxy.newProxyInstance(pc.getClassLoader(), new Class<?>[]{pc}, new java.lang.reflect.InvocationHandler() { public Object invoke(Object o, java.lang.reflect.Method m, Object[] a) { p.add((Integer) a[0]); return null; } });
      assertEquals(f, up("download", src, info, dir, pr)); assertArrayEquals(apk, java.nio.file.Files.readAllBytes(f.toPath())); assertEquals(100, (int) p.get(p.size() - 1));
      try { up("install", c(), f); fail(); } catch (Exception e) { assertEquals("Keine passende neue Version", e.getMessage()); }
      java.lang.reflect.Field sf = Class.forName("app.tage75.Updater").getDeclaredField("SOURCES"); sf.setAccessible(true); String[] so = (String[]) sf.get(null), alt = so.clone();
      so[0] = src + "fehlt/"; so[1] = src; try { assertEquals("zweite Quelle springt ein", src, ((org.json.JSONObject) up("latest")).getString("source")); } finally { so[0] = alt[0]; so[1] = alt[1]; }
      apk[5]++; try { up("download", src, info, dir, pr); fail(); } catch (Exception e) { assertEquals("Prüfsumme passt nicht", e.getMessage()); } assertFalse("falsche Datei bleibt nicht liegen", f.exists());
    } finally { s.stop(0); }
  }
  @org.robolectric.annotation.Implements(className = "android.app.ApplicationPackageManager", isInAndroidSdk = false) public static class OhneErlaubnis extends ShadowApplicationPackageManager { @org.robolectric.annotation.Implementation public boolean canRequestPackageInstalls() { return false; } }
  @Test @Config(sdk = 27, manifest = Config.NONE, shadows = OhneErlaubnis.class) public void updateFragtAndroidUmErlaubnisUndBestaetigung() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class).create().start().resume().get(); call(bridge(a), "installUpdate"); assertEquals("android.settings.MANAGE_UNKNOWN_APP_SOURCES", shadowOf(a).getNextStartedActivity().getAction());
    new Updater_().r().onReceive(c(), new Intent().putExtra("android.content.pm.extra.STATUS", -1).putExtra(Intent.EXTRA_INTENT, new Intent("bestaetigen"))); assertEquals("bestaetigen", shadowOf(RuntimeEnvironment.application).getNextStartedActivity().getAction());
  }
  static class Updater_ { BroadcastReceiver r() throws Exception { java.lang.reflect.Constructor<?> k = Class.forName("app.tage75.Updater$Result").getDeclaredConstructor(); k.setAccessible(true); return (BroadcastReceiver) k.newInstance(); } }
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
