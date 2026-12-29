package app.islamscroll;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Vibrator;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.MotionEvent;
import android.view.InputDevice;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

/** One screen: a WebView showing the bundled interface, plus photos, sharing, prayer times and relays to the content sites. */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    /** The only sites the page may read through the app, each under its own path. */
    static final String[][] RELAYS = {
        {"/px/", "https://hadeethenc.com/api/v1/"},
        {"/qc/", "https://api.quran.com/api/v4/"},
        {"/yt/", "https://www.youtube.com/feeds/"},
        {"/ys/", "https://www.youtube.com/"},           // only the Shorts page and the search of a channel, see relayFor
    };
    static final int PICK = 7;
    static final int PICK_FOLDER = 8, ASK_NOTIFY = 9, ASK_PLACE = 10, ASK_DAILY = 11, ASK_PLAN = 12;
    static final int MAX_WIDTH = 1080, MAX_HEIGHT = 2600;
    static final long KEEP_FREE = 300L << 20;

    WebView web;
    /** The page that a tapped reminder wants to open, until the interface has asked for it. */
    volatile String opened = "";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (state == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) opened = wanted(getIntent());
        web = new Page(this);
        web.setBackgroundColor(systemDark() ? Color.BLACK : Color.WHITE);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Client());
        web.setWebChromeClient(chrome);
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl("https://" + HOST + "/index.html");
        PrayerAlarm.schedule(this);
        if (state == null) Update.tidy(this);
    }

    /** Tells the interface about a pull from the top of the page: it cannot feel a finger that is on YouTube's player. */
    static class Page extends WebView {
        float x0, y0, density;
        boolean top, pulling;
        int told;

        Page(Context c) { super(c); density = c.getResources().getDisplayMetrics().density; }

        @Override public boolean onTouchEvent(MotionEvent e) {
            int a = e.getActionMasked();
            if (a == MotionEvent.ACTION_DOWN) { x0 = e.getX(); y0 = e.getY(); top = getScrollY() <= 0; pulling = false; told = 0; }
            else if (a == MotionEvent.ACTION_POINTER_DOWN) { if (pulling) tell(0); top = pulling = false; }
            else if (a == MotionEvent.ACTION_MOVE && top) {
                int by = Math.round((e.getY() - y0) / density);
                if (!pulling && by > 12 && e.getY() - y0 > Math.abs(e.getX() - x0)) pulling = true;
                if (pulling && Math.abs(by - told) >= 3) { told = by; tell(Math.max(0, by)); }
            } else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) {
                if (pulling) { if (a == MotionEvent.ACTION_CANCEL) tell(0); tell(-1); }
                top = pulling = false;
            }
            return super.onTouchEvent(e);
        }

        void tell(int by) { evaluateJavascript("window.onPull&&onPull(" + by + ")", null); }

        /** One touch in the middle of the page. */
        void nudge() {
            long t = SystemClock.uptimeMillis();
            for (int a : new int[]{MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP}) {
                MotionEvent e = MotionEvent.obtain(t, t + (a == MotionEvent.ACTION_UP ? 40 : 0), a, getWidth() / 2f, getHeight() * .4f, 0);
                e.setSource(InputDevice.SOURCE_TOUCHSCREEN);
                super.onTouchEvent(e);
                e.recycle();
            }
        }
    }

    final AtomicBoolean updating = new AtomicBoolean();
    String updatesFrom = Update.FROM;

    void updated(final String state, final int percent) {
        runOnUiThread(new Runnable() {
            @Override public void run() { if (!isDestroyed()) web.evaluateJavascript("onUpdate('" + state + "'," + percent + ")", null); }
        });
    }

    static String wanted(Intent i) {
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) {          // a link shared from another app
            String t = i.getStringExtra(Intent.EXTRA_TEXT);
            return t == null ? "" : "share:" + t.substring(0, Math.min(t.length(), 600));
        }
        String s = i == null ? null : i.getStringExtra("open");
        return s == null ? "" : s;
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        opened = wanted(i);
        if (!opened.isEmpty()) web.evaluateJavascript("window.onOpened&&onOpened()", null);
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        web.evaluateJavascript("window.theme&&theme()", null);
    }

    @Override
    public void onBackPressed() {
        if (full != null) { chrome.onHideCustomView(); return; }
        web.evaluateJavascript("!!(window.onBack&&onBack())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) moveTaskToBack(true);
            }
        });
    }

    // ---- a video in full screen ----

    View full;
    final Chrome chrome = new Chrome();

    class Chrome extends WebChromeClient {
        CustomViewCallback done;

        @Override public void onShowCustomView(View v, CustomViewCallback cb) {
            if (full != null) { cb.onCustomViewHidden(); return; }
            full = v;
            done = cb;
            v.setBackgroundColor(Color.BLACK);
            addContentView(v, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            v.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR);
        }

        @Override public void onHideCustomView() {
            if (full == null) return;
            ((ViewGroup) full.getParent()).removeView(full);
            full = null;
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            if (done != null) done.onCustomViewHidden();
        }

        @Override public Bitmap getDefaultVideoPoster() { return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888); }
    }

    boolean systemDark() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    File photoDir() {
        File d = new File(getFilesDir(), "photos");
        d.mkdirs();
        return d;
    }

    /** Only names this app created are ever read or deleted. */
    File photo(String name) {
        return name.matches("[0-9a-f-]{36}s?\\.(jpg|webp)") ? new File(photoDir(), name) : null;
    }

    // ---- photos chosen by the user ----

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_FOLDER && result == RESULT_OK && data != null && data.getData() != null) {
            addFolder(data.getData());
            return;
        }
        if (request != PICK || result != RESULT_OK || data == null) return;
        final List<Uri> uris = new ArrayList<>();
        ClipData clip = data.getClipData();
        if (clip != null) for (int i = 0; i < clip.getItemCount(); i++) uris.add(clip.getItemAt(i).getUri());
        else if (data.getData() != null) uris.add(data.getData());
        new Thread(new Runnable() {
            @Override public void run() {
                final JSONArray names = new JSONArray();
                for (Uri u : uris) {
                    String n = importPhoto(u, isScreenshot(displayName(u)));
                    if (n != null) names.put(n);
                }
                runOnUiThread(new Runnable() {
                    @Override public void run() { web.evaluateJavascript("onPhotosAdded(" + names + ")", null); }
                });
            }
        }).start();
    }

    /** Copies a picture into the app, scaled down, so it keeps working if the original is deleted. */
    String importPhoto(Uri uri, boolean screenshot) {
        String name = UUID.randomUUID() + (screenshot ? "s" : "") + (Build.VERSION.SDK_INT >= 28 ? ".webp" : ".jpg");
        File f = photo(name);
        if (Build.VERSION.SDK_INT >= 28) {
            try {
                Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), uri), new ImageDecoder.OnHeaderDecodedListener() {
                    @Override public void onHeaderDecoded(ImageDecoder d, ImageDecoder.ImageInfo info, ImageDecoder.Source src) {
                        d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                        int w = info.getSize().getWidth(), h = info.getSize().getHeight();
                        float k = Math.min(1f, Math.min(w > h ? 1f * MAX_HEIGHT / w : 1f * MAX_WIDTH / w, 1f * MAX_HEIGHT / h));
                        if (k < 1f) d.setTargetSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
                    }
                });
                try (OutputStream out = new FileOutputStream(f)) {
                    if (b.compress(Bitmap.CompressFormat.WEBP, 82, out)) return name;
                } finally {
                    b.recycle();
                }
            } catch (Exception | OutOfMemoryError e) {
                // fall through: keep the picture as it is
            }
        }
        try (InputStream in = getContentResolver().openInputStream(uri); OutputStream out = new FileOutputStream(f)) {
            byte[] buf = new byte[65536];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return name;
        } catch (Exception e) {
            f.delete();
            return null;
        }
    }

    static boolean isScreenshot(String name) {
        return name != null && name.toLowerCase(Locale.ROOT).replaceAll("[ _-]", "").contains("screenshot");
    }

    String displayName(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            return c != null && c.moveToFirst() ? c.getString(0) : null;
        } catch (RuntimeException e) {
            return null;
        }
    }

    // ---- whole folders ----
    // The chosen folders and the pictures already taken from them are remembered, so an interrupted
    // import continues at the next start, new pictures are added, and removed ones do not come back.

    SharedPreferences folders() { return getSharedPreferences("folders", MODE_PRIVATE); }
    SharedPreferences taken() { return getSharedPreferences("taken", MODE_PRIVATE); }
    volatile boolean importing, stop;

    void addFolder(Uri tree) {
        try {
            getContentResolver().takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (SecurityException e) {
            // still readable until the app closes
        }
        folders().edit().putBoolean(tree.toString(), true).apply();
        syncFolders(true);
    }

    static class Item {
        final Uri uri; final String key, name;
        Item(Uri uri, String key, String name) { this.uri = uri; this.key = key; this.name = name; }
    }

    void listImages(Uri tree, String dir, int depth, List<Item> out) {
        String[] cols = {DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_DISPLAY_NAME};
        List<String> dirs = new ArrayList<>();
        try (Cursor c = getContentResolver().query(DocumentsContract.buildChildDocumentsUriUsingTree(tree, dir), cols, null, null, null)) {
            while (c != null && c.moveToNext()) {
                String id = c.getString(0), mime = c.getString(1), name = c.getString(2);
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) dirs.add(id);
                else if (mime != null && mime.startsWith("image/")) out.add(new Item(DocumentsContract.buildDocumentUriUsingTree(tree, id), tree.getAuthority() + "|" + id, id + "/" + name));
            }
        } catch (RuntimeException e) {
            return;     // the folder was removed or is no longer shared with the app
        }
        if (depth < 6) for (String d : dirs) listImages(tree, d, depth + 1, out);
    }

    void syncFolders(final boolean tell) {
        synchronized (this) {
            if (importing) return;
            importing = true;
            stop = false;
        }
        new Thread(new Runnable() {
            @Override public void run() {
                int seen = -1, done = 0;
                String note = "";
                try {
                    // look again when finished: another folder may have been chosen meanwhile
                    for (int size = folders().getAll().size(); size != seen && !stop && note.isEmpty(); size = folders().getAll().size()) {
                        seen = size;
                        List<Item> all = new ArrayList<>(), todo = new ArrayList<>();
                        for (String f : folders().getAll().keySet()) {
                            Uri t = Uri.parse(f);
                            listImages(t, DocumentsContract.getTreeDocumentId(t), 0, all);
                        }
                        Set<String> had = new HashSet<>(taken().getAll().keySet());
                        for (Item i : all) if (had.add(i.key)) todo.add(i);
                        int total = done + todo.size();
                        for (Item i : todo) {
                            if (stop) break;
                            if (getFilesDir().getUsableSpace() < KEEP_FREE) { note = "space"; break; }
                            if (done % 5 == 0) progress(done, total, false, "");
                            if (importPhoto(i.uri, isScreenshot(i.name)) != null) done++; else total--;
                            taken().edit().putBoolean(i.key, true).apply();
                        }
                    }
                } finally {
                    importing = false;
                }
                if (stop) return;
                if (done > 0 || !note.isEmpty()) progress(done, done, true, note);
                else if (tell) progress(0, 0, true, "empty");
            }
        }).start();
    }

    void progress(final int done, final int total, final boolean end, final String note) {
        runOnUiThread(new Runnable() {
            @Override public void run() { if (!isDestroyed()) web.evaluateJavascript("onImport(" + done + "," + total + "," + end + ",'" + note + "')", null); }
        });
    }

    // ---- prayer times ----

    String prayerDays() throws JSONException {
        SharedPreferences p = PrayerAlarm.prefs(this);
        JSONObject o = new JSONObject();
        o.put("notify", p.getBoolean("notify", false) && mayNotify());
        o.put("daily", p.getBoolean("daily", false) && mayNotify()).put("dailyAt", p.getInt("dailyAt", 420)).put("before", p.getInt("before", 0));
        JSONArray off = new JSONArray();
        for (char x : p.getString("off", "").toCharArray()) off.put(x - '0');
        o.put("off", off);
        if (!p.contains("lat")) return o.toString();
        o.put("city", p.getString("city", "")).put("country", p.getString("country", ""));
        o.put("method", p.getString("method", "karachi")).put("hanafi", p.getBoolean("hanafi", true));
        JSONArray days = new JSONArray();
        Calendar d = Calendar.getInstance();
        for (int i = 0; i < 2; i++, d.add(Calendar.DAY_OF_MONTH, 1)) {
            JSONArray a = new JSONArray();
            for (long t : PrayerAlarm.day(p, d)) a.put(t);
            days.put(a);
        }
        return o.put("days", days).toString();
    }

    boolean mayNotify() {
        return ((android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled();
    }

    void prayerChanged() { web.evaluateJavascript("window.onPrayer&&onPrayer()", null); }

    @Override
    public void onRequestPermissionsResult(int request, String[] names, int[] got) {
        boolean yes = got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED;
        if (request == ASK_NOTIFY) {
            if (yes) PrayerAlarm.prefs(this).edit().putBoolean("notify", true).apply();
            PrayerAlarm.schedule(this);
            web.evaluateJavascript("onNotify(" + yes + ")", null);
        } else if (request == ASK_DAILY) {
            if (yes) PrayerAlarm.prefs(this).edit().putBoolean("daily", true).apply();
            PrayerAlarm.schedule(this);
            web.evaluateJavascript("onDaily(" + yes + ")", null);
        } else if (request == ASK_PLAN) {
            web.evaluateJavascript("onPlan(" + yes + ")", null);
        } else if (request == ASK_PLACE) {
            if (yes) findPlace(); else web.evaluateJavascript("onPlace(null)", null);
        }
    }

    /** One rough position from the phone. It is only used on the phone, for the prayer times. */
    void findPlace() {
        final LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        final Handler h = new Handler(Looper.getMainLooper());
        final boolean[] answered = {false};
        final LocationListener l = new LocationListener() {
            @Override public void onLocationChanged(Location at) {
                if (answered[0]) return;
                answered[0] = true;
                lm.removeUpdates(this);
                web.evaluateJavascript("onPlace(" + (at == null ? "null" : "[" + at.getLatitude() + "," + at.getLongitude() + "]") + ")", null);
            }
            @Override public void onStatusChanged(String p, int s, Bundle b) { }
            @Override public void onProviderEnabled(String p) { }
            @Override public void onProviderDisabled(String p) { }
        };
        try {
            Location last = null;
            for (String p : lm.getProviders(true)) {
                Location x = lm.getLastKnownLocation(p);
                if (x != null && (last == null || x.getTime() > last.getTime())) last = x;
            }
            if (last != null && System.currentTimeMillis() - last.getTime() < 6 * 3600000L) { l.onLocationChanged(last); return; }
            if (lm.getProviders(true).contains(LocationManager.NETWORK_PROVIDER)) lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 0, 0, l, Looper.getMainLooper());
            final Location old = last;
            h.postDelayed(new Runnable() { @Override public void run() { l.onLocationChanged(old); } }, 12000);
        } catch (RuntimeException e) {
            l.onLocationChanged((Location) null);
        }
    }

    // ---- share cards ----

    void shareCards(JSONArray jpegs) throws JSONException, IOException {
        File[] old = CardProvider.dir(this).listFiles();
        if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 3600000L) f.delete();
        ArrayList<Uri> uris = new ArrayList<>();
        long now = System.currentTimeMillis();
        for (int i = 0; i < jpegs.length(); i++) {
            String n = "islam-scroll-" + now + "-" + (i + 1) + ".jpg";
            try (OutputStream out = new FileOutputStream(new File(CardProvider.dir(this), n))) { out.write(Base64.decode(jpegs.getString(i), Base64.DEFAULT)); }
            uris.add(Uri.parse("content://" + CardProvider.AUTHORITY + "/" + n));
        }
        if (uris.isEmpty()) return;
        final Intent s = new Intent(uris.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType("image/jpeg").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        if (uris.size() > 1) s.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris); else s.putExtra(Intent.EXTRA_STREAM, uris.get(0));
        ClipData c = ClipData.newRawUri("", uris.get(0));
        for (int i = 1; i < uris.size(); i++) c.addItem(new ClipData.Item(uris.get(i)));
        s.setClipData(c);
        runOnUiThread(new Runnable() {
            @Override public void run() { startActivity(Intent.createChooser(s, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
        });
    }

    // ---- called from the interface ----

    class Bridge {
        @JavascriptInterface public String listPhotos() {
            File[] fs = photoDir().listFiles();
            JSONArray a = new JSONArray();
            if (fs == null) return a.toString();
            final Map<File, Long> when = new HashMap<>();
            for (File f : fs) when.put(f, f.lastModified());
            Arrays.sort(fs, new Comparator<File>() {
                @Override public int compare(File x, File y) { return Long.compare(when.get(y), when.get(x)); }
            });
            for (File f : fs) if (photo(f.getName()) != null) a.put(f.getName());
            return a.toString();
        }

        @JavascriptInterface public void deletePhoto(String name) {
            File f = photo(name);
            if (f != null) f.delete();
        }

        @JavascriptInterface public void syncFolders() { MainActivity.this.syncFolders(false); }

        @JavascriptInterface public void clearPhotos() {
            stop = true;
            for (UriPermission p : new ArrayList<>(getContentResolver().getPersistedUriPermissions()))
                getContentResolver().releasePersistableUriPermission(p.getUri(), Intent.FLAG_GRANT_READ_URI_PERMISSION);
            folders().edit().clear().apply();
            taken().edit().clear().apply();
            File[] fs = photoDir().listFiles();
            if (fs != null) for (File f : fs) f.delete();
        }

        @JavascriptInterface public void pickFolder() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                    try { startActivityForResult(i, PICK_FOLDER); } catch (RuntimeException e) { web.evaluateJavascript("onPhotosAdded([])", null); }
                }
            });
        }

        @JavascriptInterface public void pickPhotos() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
                    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    try { startActivityForResult(i, PICK); } catch (RuntimeException e) { web.evaluateJavascript("onPhotosAdded([])", null); }
                }
            });
        }

        @JavascriptInterface public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null));
                }
            });
        }

        @JavascriptInterface public void copy(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("", text));
                }
            });
        }

        @JavascriptInterface public boolean shareCards(String jpegs) {
            try {
                MainActivity.this.shareCards(new JSONArray(jpegs));
                return true;
            } catch (Exception | OutOfMemoryError e) {
                return false;
            }
        }

        @JavascriptInterface public void open(final String url) {
            if (!url.startsWith("https://www.youtube.com/") && !url.startsWith("https://www.instagram.com/")) return;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (RuntimeException e) { /* nothing on the phone opens links */ }
                }
            });
        }

        @SuppressWarnings("deprecation")
        @JavascriptInterface public void buzz(int ms) {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (v != null) v.vibrate(Math.max(1, Math.min(400, ms)));
        }

        @JavascriptInterface public String prayer() {
            try { return MainActivity.this.prayerDays(); } catch (JSONException e) { return "{}"; }
        }

        @JavascriptInterface public void setPrayer(String json) {
            try {
                JSONObject o = new JSONObject(json);
                PrayerAlarm.prefs(MainActivity.this).edit().putFloat("lat", (float) o.getDouble("lat")).putFloat("lng", (float) o.getDouble("lng"))
                    .putString("city", o.optString("city")).putString("country", o.optString("country")).commit();
            } catch (JSONException e) {
                return;
            }
            PrayerAlarm.schedule(MainActivity.this);
        }

        @JavascriptInterface public void setPrayerRule(String method, boolean hanafi) {
            PrayerAlarm.prefs(MainActivity.this).edit().putString("method", method).putBoolean("hanafi", hanafi).commit();
            PrayerAlarm.schedule(MainActivity.this);
        }

        @JavascriptInterface public void setNotify(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, ASK_NOTIFY);
                        return;
                    }
                    PrayerAlarm.prefs(MainActivity.this).edit().putBoolean("notify", on).apply();
                    PrayerAlarm.schedule(MainActivity.this);
                    web.evaluateJavascript("onNotify(" + (on && mayNotify()) + ")", null);
                }
            });
        }

        /** Which prayers stay quiet (digits of their places in the day) and how many minutes before to remind. */
        @JavascriptInterface public void setExtras(String off, int before) {
            PrayerAlarm.prefs(MainActivity.this).edit().putString("off", off.replaceAll("[^0-5]", "")).putInt("before", Math.max(0, Math.min(60, before))).commit();
            PrayerAlarm.schedule(MainActivity.this);
        }

        @JavascriptInterface public void setDaily(final boolean on, final int at) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    SharedPreferences.Editor e = PrayerAlarm.prefs(MainActivity.this).edit().putInt("dailyAt", Math.max(0, Math.min(1439, at)));
                    if (on && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                        e.commit();
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, ASK_DAILY);
                        return;
                    }
                    e.putBoolean("daily", on).commit();
                    PrayerAlarm.schedule(MainActivity.this);
                    if (on) web.evaluateJavascript("onDaily(" + mayNotify() + ")", null);
                }
            });
        }

        /** How many texts are still kept for the daily reminder. */
        @JavascriptInterface public int dailyLeft() {
            try { return new JSONArray(PrayerAlarm.prefs(MainActivity.this).getString("notes", "[]")).length(); } catch (JSONException e) { return 0; }
        }

        @JavascriptInterface public void addDaily(String json) {
            try {
                SharedPreferences p = PrayerAlarm.prefs(MainActivity.this);
                JSONArray l = new JSONArray(p.getString("notes", "[]")), more = new JSONArray(json);
                for (int k = 0; k < more.length() && l.length() < 30; k++) l.put(more.getJSONObject(k));
                p.edit().putString("notes", l.toString()).commit();
            } catch (JSONException e) { /* not a list: nothing is kept */ }
        }

        /** The reminders with fixed times, made by the interface for the coming months. */
        @JavascriptInterface public void setPlan(String json) {
            try { new JSONArray(json); } catch (JSONException e) { return; }
            PrayerAlarm.prefs(MainActivity.this).edit().putString("plan", json).commit();
            PrayerAlarm.schedule(MainActivity.this);
        }

        @JavascriptInterface public void askNotify() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, ASK_PLAN);
                    else web.evaluateJavascript("onPlan(" + mayNotify() + ")", null);
                }
            });
        }

        /** The times of n days from the day of a moment on, for tables and reminders. */
        @JavascriptInterface public String prayerDays(double from, int n) {
            SharedPreferences p = PrayerAlarm.prefs(MainActivity.this);
            JSONArray days = new JSONArray();
            if (!p.contains("lat")) return days.toString();
            Calendar d = Calendar.getInstance();
            d.setTimeInMillis((long) from);
            for (int i = 0; i < Math.min(n, 200); i++, d.add(Calendar.DAY_OF_MONTH, 1)) {
                JSONArray a = new JSONArray();
                for (long t : PrayerAlarm.day(p, d)) a.put(t);
                days.put(a);
            }
            return days.toString();
        }

        @JavascriptInterface public String opened() {
            String s = opened;
            opened = "";
            return s;
        }

        @JavascriptInterface public int version() { return Update.self(MainActivity.this).versionCode; }

        @JavascriptInterface public String versionName() { return Update.self(MainActivity.this).versionName; }

        @JavascriptInterface public void update(final String file, final String sha, int code) {
            if (!Update.named(file) || code <= version() || !updating.compareAndSet(false, true)) return;
            new Thread(new Runnable() {
                @Override public void run() {
                    try {
                        File f = Update.get(MainActivity.this, updatesFrom, file, sha, new Update.Progress() {
                            @Override public void at(int percent) { updated("load", percent); }
                        });
                        updated(f == null ? "bad" : "ready", 100);
                        if (f != null) startActivity(Update.install(f));
                    } catch (IOException | RuntimeException e) {
                        updated("fail", 0);
                    } finally {
                        updating.set(false);
                    }
                }
            }).start();
        }

        @JavascriptInterface public void nudge() {
            runOnUiThread(new Runnable() {
                @Override public void run() { if (hasWindowFocus() && full == null) ((Page) web).nudge(); }
            });
        }

        @JavascriptInterface public void awake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface public void leave() {
            runOnUiThread(new Runnable() { @Override public void run() { moveTaskToBack(true); } });
        }

        @JavascriptInterface public void locate() {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) findPlace();
                    else requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, ASK_PLACE);
                }
            });
        }

        @JavascriptInterface public boolean systemDark() { return MainActivity.this.systemDark(); }

        @JavascriptInterface public void bars(boolean dark) { barsOf(dark ? "#000000" : "#ffffff", dark); }

        /** The bars of the phone take the colour of the theme. */
        @JavascriptInterface public void barsOf(final String colour, final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    int c = dark ? Color.BLACK : Color.WHITE, flags = 0;
                    try { c = Color.parseColor(colour); } catch (RuntimeException e) { /* black or white */ }
                    if (!dark) flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    if (!dark && Build.VERSION.SDK_INT >= 26) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                    getWindow().getDecorView().setSystemUiVisibility(flags);
                    getWindow().setStatusBarColor(c);
                    getWindow().setNavigationBarColor(dark || Build.VERSION.SDK_INT >= 26 ? c : Color.BLACK);
                    web.setBackgroundColor(c);
                }
            });
        }
    }

    // ---- serving the interface, the photos and the relay ----

    class Client extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (!r.isForMainFrame()) return false;          // the embedded player
            if (HOST.equals(r.getUrl().getHost())) return false;
            Uri u = r.getUrl();
            if ("www.instagram.com".equals(u.getHost()) && u.getPath() != null && u.getPath().matches("/(p|reel|tv)/[\\w-]{5,40}/?"))
                v.evaluateJavascript("onInsta('https://www.instagram.com" + u.getPath() + "')", null);     // shown whole inside the app
            else new Bridge().open(u.toString());            // "Watch on YouTube" inside the player
            return true;
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            return HOST.equals(r.getUrl().getHost()) ? serve(r.getUrl()) : null;
        }
    }

    WebResourceResponse serve(Uri u) {
        String p = u.getPath() == null ? "/" : u.getPath();
        try {
            if (p.startsWith("/photos/")) {
                File f = photo(p.substring(8));
                return f == null || !f.exists() ? error(404) : reply(f.getName().endsWith("webp") ? "image/webp" : "image/jpeg", new FileInputStream(f));
            }
            if (p.startsWith("/thumbs/")) {
                File f = photo(p.substring(8));
                return f == null || !f.exists() ? error(404) : thumb(f);
            }
            String site = relayFor(u);
            if (site != null) return relay(site);
            return reply(mime(p), getAssets().open(p.substring(1)));
        } catch (IOException e) {
            return error(relayFor(u) != null ? 502 : 404);
        }
    }

    static String relayFor(Uri u) {
        String p = u.getEncodedPath() == null ? "" : u.getEncodedPath();
        if (p.startsWith("/ys/") && !p.matches("/ys/(@?[^/]+|channel/UC[A-Za-z0-9_-]{22}|(c|user)/[^/]+)/shorts|/ys/channel/UC[A-Za-z0-9_-]{22}/search")) return null;
        for (String[] r : RELAYS) if (p.startsWith(r[0]) && !p.contains("..")) return r[1] + p.substring(r[0].length()) + (u.getEncodedQuery() == null ? "" : "?" + u.getEncodedQuery());
        return null;
    }

    /** A small copy for grids, so hundreds of tiles do not fill the memory. */
    static WebResourceResponse thumb(File f) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(f.getPath(), o);
        o.inJustDecodeBounds = false;
        o.inSampleSize = Math.max(1, Integer.highestOneBit(Math.max(1, o.outWidth / 360)));
        Bitmap b = BitmapFactory.decodeFile(f.getPath(), o);
        if (b == null) return error(404);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 80, out);
        b.recycle();
        return reply("image/jpeg", new ByteArrayInputStream(out.toByteArray()));
    }

    WebResourceResponse relay(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(12000);
        boolean page = url.endsWith("/shorts") || url.contains("/shorts?") || url.contains("/search?");
        c.setRequestProperty("Accept", page ? "text/html" : "application/json, text/xml");
        if (page) {         // a plain request without the cookie question gets the channel's page
            c.setRequestProperty("User-Agent", "Mozilla/5.0");
            c.setRequestProperty("Accept-Language", "en");
            c.setRequestProperty("Cookie", "SOCS=CAI");
        }
        if (c.getResponseCode() != 200) { c.disconnect(); return error(502); }
        return reply(page ? "text/html" : url.contains(".xml") ? "text/xml" : "application/json", c.getInputStream());
    }

    static WebResourceResponse reply(String mime, InputStream in) {
        boolean text = mime.startsWith("text") || mime.contains("json") || mime.contains("xml") || mime.contains("script");
        return new WebResourceResponse(mime, text ? "utf-8" : null, in);
    }

    static WebResourceResponse error(int code) {
        return new WebResourceResponse("text/plain", "utf-8", code, "Error", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".txt")) return "text/plain";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }
}
