package app.tage75;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.os.Build;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import org.json.JSONObject;

/**
 * Sucht, lädt und installiert neue Versionen. Android installiert über die vorhandene App,
 * die Einträge bleiben dabei liegen. Eine fremd signierte Datei lehnt Android selbst ab.
 */
final class Updater {
    /** HEAD zeigt immer auf den Standard-Branch, egal wie er heißt. */
    static final String[] SOURCES = {
        "https://raw.githubusercontent.com/jona12-max/75days-updates/HEAD/",
        "https://raw.githubusercontent.com/jona12-max/75days/HEAD/update/"
    };
    private static final long MAX_BYTES = 50L * 1024 * 1024;

    interface Progress {
        void percent(int p);
    }

    private Updater() {}

    static int installed(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    private static HttpURLConnection open(String url) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(30000);
        h.setUseCaches(false);
        if (h.getResponseCode() != 200) {
            h.disconnect();
            throw new Exception("HTTP " + h.getResponseCode());
        }
        return h;
    }

    /** Nimmt die erste Quelle, die antwortet, und merkt sie sich für den Download. */
    static JSONObject latest() throws Exception {
        Exception last = null;
        for (String s : SOURCES) {
            try {
                return latest(s).put("source", s);
            } catch (Exception e) {
                last = e;
            }
        }
        throw last;
    }

    static JSONObject latest(String source) throws Exception {
        HttpURLConnection h = open(source + "version.json");
        try {
            JSONObject o = new JSONObject(Store.read(h.getInputStream()));
            if (o.getInt("versionCode") < 1 || !o.getString("file").matches("[A-Za-z0-9._-]+\\.apk") || !o.getString("sha256").matches("[0-9a-f]{64}")) {
                throw new Exception("version.json unvollständig");
            }
            return o;
        } finally {
            h.disconnect();
        }
    }

    /** Lädt die Datei und prüft sie gegen die Prüfsumme. Eine unvollständige Datei wird gelöscht. */
    static File download(String source, JSONObject info, File dir, Progress progress) throws Exception {
        File f = new File(dir, "update.apk");
        HttpURLConnection h = open(source + info.getString("file"));
        boolean ok = false;
        try {
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            long total = h.getContentLength(), got = 0;
            InputStream in = h.getInputStream();
            OutputStream out = new FileOutputStream(f);
            try {
                byte[] buf = new byte[16384];
                int n, last = -1;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    sha.update(buf, 0, n);
                    got += n;
                    if (got > MAX_BYTES) throw new Exception("Datei zu groß");
                    int p = total > 0 ? (int) (got * 100 / total) : 0;
                    if (p != last) progress.percent(last = p);
                }
            } finally {
                out.close();
                in.close();
            }
            StringBuilder hex = new StringBuilder();
            for (byte b : sha.digest()) hex.append(String.format("%02x", b));
            if (!hex.toString().equals(info.getString("sha256"))) throw new Exception("Prüfsumme passt nicht");
            ok = true;
            return f;
        } finally {
            h.disconnect();
            if (!ok) f.delete();
        }
    }

    static void install(Context c, File apk) throws Exception {
        PackageInfo p = c.getPackageManager().getPackageArchiveInfo(apk.getPath(), 0);
        if (p == null || !c.getPackageName().equals(p.packageName) || p.versionCode <= installed(c)) throw new Exception("Keine passende neue Version");
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(c.getPackageName());
        int id = pi.createSession(params);
        PackageInstaller.Session s = pi.openSession(id);
        try {
            OutputStream out = s.openWrite("app", 0, apk.length());
            InputStream in = new FileInputStream(apk);
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            s.fsync(out);
            in.close();
            out.close();
            // Veränderlich, weil Android den Status in den Intent schreibt. Der Empfänger ist nicht von außen erreichbar.
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            s.commit(PendingIntent.getBroadcast(c, id, new Intent(c, Result.class), flags).getIntentSender());
        } catch (Exception e) {
            s.abandon();
            throw e;
        } finally {
            s.close();
        }
    }

    /** Android meldet hier, ob es noch eine Bestätigung braucht oder etwas schiefging. */
    public static class Result extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (ask != null) c.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                MainActivity.updateState(status == PackageInstaller.STATUS_FAILURE_ABORTED ? "cancelled" : "failed", null);
            }
        }
    }
}
