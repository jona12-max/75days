package app.tage75;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;

/** Kleine Dateiablage. Schreibt erst in eine Zweitdatei, damit ein Absturz nie die Daten zerstört. */
final class Store {
    private Store() {}

    private static File file(Context c, String key) {
        File dir = new File(c.getFilesDir(), "data");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, key.replaceAll("[^a-z0-9_]", "") + ".json");
    }

    static synchronized boolean save(Context c, String key, String text) {
        File f = file(c, key);
        File tmp = new File(f.getPath() + ".tmp");
        try {
            FileOutputStream out = new FileOutputStream(tmp);
            try {
                out.write(text.getBytes("UTF-8"));
                out.getFD().sync();
            } finally {
                out.close();
            }
            return tmp.renameTo(f);
        } catch (Exception e) {
            return false;
        }
    }

    static synchronized String load(Context c, String key) {
        File f = file(c, key);
        if (!f.exists()) return "";
        try {
            return read(new FileInputStream(f));
        } catch (Exception e) {
            return "";
        }
    }

    static String read(InputStream in) throws Exception {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString("UTF-8");
        } finally {
            in.close();
        }
    }
}
