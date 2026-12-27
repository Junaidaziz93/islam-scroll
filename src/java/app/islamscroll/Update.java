package app.islamscroll;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/** Fetches a newer APK of this app from its own page and hands it to the installer of the phone. */
class Update {
    static final String FROM = "https://raw.githubusercontent.com/Junaidaziz93/islam-scroll/apk/";
    static final long LARGEST = 80L << 20;

    interface Progress { void at(int percent); }

    static File dir(Context c) {
        File d = new File(c.getCacheDir(), "update");
        d.mkdirs();
        return d;
    }

    static boolean named(String file) { return file != null && file.matches("[A-Za-z0-9_-][A-Za-z0-9._-]*\\.apk"); }

    static PackageInfo self(Context c) {
        try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0); } catch (PackageManager.NameNotFoundException e) { throw new IllegalStateException(e); }
    }

    /** Removes files of versions that are installed by now. */
    static void tidy(Context c) {
        File[] l = dir(c).listFiles();
        if (l != null) for (File f : l) if (!newer(c, f)) f.delete();
    }

    /** A whole APK of this very app with a higher version. */
    static boolean newer(Context c, File f) {
        PackageInfo p = f.getName().endsWith(".apk") ? c.getPackageManager().getPackageArchiveInfo(f.getPath(), 0) : null;
        return newer(self(c), p);
    }

    static boolean newer(PackageInfo mine, PackageInfo p) {
        return p != null && mine.packageName.equals(p.packageName) && p.versionCode > mine.versionCode;
    }

    static String sha256(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            MessageDigest d = MessageDigest.getInstance("SHA-256");
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n);
            StringBuilder s = new StringBuilder();
            for (byte x : d.digest()) s.append(String.format("%02x", x));
            return s.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IOException(e);
        }
    }

    static void fetch(String url, File to, Progress p) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            long all = c.getContentLength(), got = 0;
            int told = -1;
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(to)) {
                byte[] b = new byte[65536];
                for (int n; (n = in.read(b)) > 0; ) {
                    out.write(b, 0, n);
                    got += n;
                    if (got > LARGEST) throw new IOException("too large");
                    int now = all > 0 ? (int) (got * 100 / all) : 0;
                    if (now != told) p.at(told = now);
                }
            }
            if (all > 0 && got != all) throw new IOException("cut off");
        } finally {
            c.disconnect();
        }
    }

    /** The file, or null when it is not what was promised or no newer version of this app. */
    static File get(Context c, String from, String name, String sha, Progress p) throws IOException {
        File f = load(c, from, name, sha, p);
        return f != null && newer(c, f) ? f : null;
    }

    /** The file with this sum, or null. One that is already here is not fetched again. */
    static File load(Context c, String from, String name, String sha, Progress p) throws IOException {
        File f = new File(dir(c), name), part = new File(dir(c), name + ".part");
        if (!f.exists() || !sha.equals(sha256(f))) {
            f.delete();
            try {
                fetch(from + name, part, p);
                if (!sha.equals(sha256(part)) || !part.renameTo(f)) return null;
            } finally {
                part.delete();
            }
        }
        return f;
    }

    static Intent install(File f) {
        return new Intent(Intent.ACTION_VIEW)
            .setDataAndType(Uri.parse("content://" + CardProvider.AUTHORITY + "/update/" + f.getName()), "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
    }
}
