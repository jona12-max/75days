package app.tage75;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.File;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final int REQ_FILE = 1, REQ_EXPORT = 2, REQ_NOTIFY = 3;
    static volatile boolean visible;
    private static WeakReference<MainActivity> current = new WeakReference<MainActivity>(null);
    private static volatile boolean updating;

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private String exportText;
    private volatile String route = "";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        current = new WeakReference<MainActivity>(this);
        Alarms.channels(this);
        takeRoute(getIntent());
        FrameLayout root = new FrameLayout(this);
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets w) {
                if (Build.VERSION.SDK_INT >= 30) {
                    Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    v.setPadding(i.left, i.top, i.right, i.bottom);
                    // Verbraucht melden, sonst rechnet die WebView die Tastatur ein zweites Mal ein.
                    return WindowInsets.CONSUMED;
                }
                v.setPadding(w.getSystemWindowInsetLeft(), w.getSystemWindowInsetTop(), w.getSystemWindowInsetRight(), w.getSystemWindowInsetBottom());
                return w.consumeSystemWindowInsets();
            }
        });
        web = new WebView(this);
        web.setBackgroundColor(0);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setTextZoom(Math.min(130, Math.round(100 * getResources().getConfiguration().fontScale)));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                // Quellen-Links öffnen im Browser, die App selbst lädt nie fremde Seiten.
                if ("https".equals(r.getUrl().getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                    } catch (ActivityNotFoundException ignored) {
                        // Kein Browser installiert.
                    }
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                String[] types = p.getAcceptTypes();
                boolean image = types != null && types.length > 0 && types[0].startsWith("image");
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(image ? "image/*" : "*/*");
                try {
                    startActivityForResult(i, REQ_FILE);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private void takeRoute(Intent i) {
        String r = i == null ? null : i.getStringExtra("route");
        route = r == null ? "" : r;
    }

    /** Meldet der Oberfläche den Stand eines Updates. */
    static void updateState(final String state, final Object value) {
        final MainActivity a = current.get();
        if (a == null) return;
        a.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (!a.isDestroyed()) a.js("window.appUpdate&&appUpdate(" + JSONObject.quote(state) + "," + (value == null ? "null" : value.toString()) + ")");
            }
        });
    }

    private void js(String code) {
        web.evaluateJavascript(code, null);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        takeRoute(i);
        js("window.appResume&&appResume()");
    }

    @Override
    protected void onResume() {
        super.onResume();
        visible = true;
        web.onResume();
        js("window.appResume&&appResume()");
    }

    @Override
    protected void onPause() {
        visible = false;
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.appBack&&appBack())", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] p, int[] r) {
        js("window.appResume&&appResume()");
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        Uri uri = res == RESULT_OK && data != null ? data.getData() : null;
        if (req == REQ_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(uri == null ? null : new Uri[] {uri});
            fileCallback = null;
        }
        if (req == REQ_EXPORT && uri != null && exportText != null) {
            boolean ok = false;
            try {
                OutputStream out = getContentResolver().openOutputStream(uri, "wt");
                out.write(exportText.getBytes("UTF-8"));
                out.close();
                ok = true;
            } catch (Exception ignored) {
                // Meldung folgt unten.
            }
            exportText = null;
            js("window.appToast&&appToast(" + JSONObject.quote(ok ? "Sicherung gespeichert" : "Sicherung hat nicht geklappt. Wähle einen anderen Ordner.") + ")");
        }
    }

    /** Schnittstelle für die Oberfläche. Läuft nicht im UI-Thread. */
    final class Bridge {
        private final Context c = getApplicationContext();

        @JavascriptInterface
        public String load(String key) {
            return Store.load(c, key);
        }

        @JavascriptInterface
        public boolean save(String key, String text) {
            return Store.save(c, key, text);
        }

        @JavascriptInterface
        public void schedule(String json) {
            Alarms.replaceAll(c, json);
        }

        @JavascriptInterface
        public String takeRoute() {
            String r = route;
            route = "";
            return r;
        }

        @JavascriptInterface
        public boolean canNotify() {
            return ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled();
        }

        @JavascriptInterface
        public void askNotify() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (Build.VERSION.SDK_INT >= 33 && !canNotify()) {
                        requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIFY);
                    }
                }
            });
        }

        @JavascriptInterface
        public void openNotifySettings() {
            startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
        }

        @JavascriptInterface
        public void openAppSettings() {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
        }

        @JavascriptInterface
        public void testNotify() {
            Alarms.set(c, Alarms.TEST_ID, System.currentTimeMillis() + 10000, "Erinnerungen funktionieren", "So melden sich Training und Wochenplanung.", "training", "heute");
        }

        @JavascriptInterface
        public void rest(double at) {
            if (at > 0) Alarms.set(c, Alarms.REST_ID, (long) at, "Pause vorbei", "Weiter mit dem nächsten Satz.", "pause", "training");
            else Alarms.cancel(c, Alarms.REST_ID);
        }

        @JavascriptInterface
        public int version() {
            return Updater.installed(c);
        }

        @JavascriptInterface
        public void checkUpdate() {
            new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        updateState("latest", Updater.latest());
                    } catch (Exception e) {
                        updateState("offline", null);
                    }
                }
            }).start();
        }

        @JavascriptInterface
        public void installUpdate() {
            if (!c.getPackageManager().canRequestPackageInstalls()) {
                updateState("permission", null);
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                return;
            }
            if (updating) return;
            updating = true;
            new Thread(new Runnable() {
                @Override
                public void run() {
                    try {
                        JSONObject info = Updater.latest();
                        File f = Updater.download(info.getString("source"), info, c.getCacheDir(), new Updater.Progress() {
                            @Override
                            public void percent(int p) {
                                updateState("progress", p);
                            }
                        });
                        updateState("installing", null);
                        Updater.install(c, f);
                    } catch (Exception e) {
                        updateState("failed", null);
                    } finally {
                        updating = false;
                    }
                }
            }).start();
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            ((Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE)).vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void export(final String name, final String text) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    exportText = text;
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType("application/json").putExtra(Intent.EXTRA_TITLE, name), REQ_EXPORT);
                }
            });
        }
    }
}
