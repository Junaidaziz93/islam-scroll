package app.islamscroll;

import static org.junit.Assert.*;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetSocketAddress;
import java.util.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.*;

@RunWith(RobolectricTestRunner.class) @Config(sdk = 27, manifest = Config.NONE, constants = Void.class)
public class UpdateTest {
  Activity a; HttpServer s; String from; byte[] apk = new byte[200000]; int asked; List<Integer> steps = new ArrayList<>();
  Update.Progress p = new Update.Progress() { @Override public void at(int n) { steps.add(n); } };
  @Before public void up() throws Exception {
    a = Robolectric.setupActivity(Activity.class); new Random(1).nextBytes(apk); s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    s.createContext("/", x -> { asked++; if (!x.getRequestURI().getPath().equals("/new.apk")) { x.sendResponseHeaders(404, -1); return; } x.sendResponseHeaders(200, apk.length); x.getResponseBody().write(apk); x.close(); }); s.start(); from = "http://127.0.0.1:" + s.getAddress().getPort() + "/";
  }
  @After public void down() { s.stop(0); }
  PackageInfo info(String pkg, int code) { PackageInfo i = new PackageInfo(); i.packageName = pkg; i.versionCode = code; return i; }
  String sha() throws IOException { File f = File.createTempFile("sum", "y"); try (OutputStream o = new FileOutputStream(f)) { o.write(apk); } return Update.sha256(f); }
  @Test public void fetchesOnce() throws Exception {
    File f = Update.load(a, from, "new.apk", sha(), p);
    assertNotNull(f); assertEquals(apk.length, f.length()); assertEquals(100, (int) steps.get(steps.size() - 1)); assertNotNull(Update.load(a, from, "new.apk", sha(), p)); assertEquals("not fetched again", 1, asked);
  }
  @Test public void refusesOthers() throws Exception {
    assertNull("wrong sum", Update.load(a, from, "new.apk", "00", p)); assertEquals(0, Update.dir(a).listFiles().length);
    assertNull("no app at all", Update.get(a, from, "new.apk", sha(), p)); PackageInfo me = info("app.islamscroll", 13);
    assertTrue(Update.newer(me, info("app.islamscroll", 14))); assertFalse(Update.newer(me, info("app.islamscroll", 13))); assertFalse("another app", Update.newer(me, info("some.other", 99))); assertFalse(Update.newer(me, null));
    try { Update.get(a, from, "gone.apk", sha(), p); fail(); } catch (IOException e) { /* right */ }
    assertFalse(Update.named("../x.apk")); assertFalse(Update.named("a/b.apk")); assertFalse(Update.named("x.txt")); assertTrue(Update.named("islam-scroll-2.8.apk"));
  }
  @Test public void tidies() throws Exception { new File(Update.dir(a), "new.apk").createNewFile(); Update.tidy(a); assertEquals(0, Update.dir(a).listFiles().length); }
  @Test public void opensInstaller() throws Exception {
    File f = new File(Update.dir(a), "new.apk"); try (OutputStream o = new FileOutputStream(f)) { o.write(apk); } Intent i = Update.install(f); assertEquals("application/vnd.android.package-archive", i.getType()); assertTrue((i.getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0);
    CardProvider c = Robolectric.setupContentProvider(CardProvider.class); assertEquals(i.getType(), c.getType(i.getData())); assertEquals(apk.length, c.openFile(i.getData(), "r").getStatSize());
    for (String bad : new String[]{"/update/..%2Fx.apk", "/update/x.txt", "/new.apk"}) try { c.openFile(Uri.parse("content://" + CardProvider.AUTHORITY + bad), "r"); fail(bad); } catch (FileNotFoundException e) { /* right */ }
  }
}
