package app.islamscroll;
import static org.junit.Assert.*;
import android.app.Activity; import android.content.*; import android.net.Uri; import android.webkit.*; import java.io.*;
import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config; import org.robolectric.shadows.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk = {24, 27}, manifest = Config.NONE)
public class MainActivityTest {
  MainActivity a; Uri u(String p) { return Uri.parse("https://" + MainActivity.HOST + p); }
  @Before public void up() { a = Robolectric.setupActivity(MainActivity.class); }
  @Test public void loadsPage() { assertEquals("https://appassets.androidplatform.net/index.html", Shadows.shadowOf(a.web).getLastLoadedUrl()); assertNotNull(Shadows.shadowOf(a.web).getJavascriptInterface("Native")); }
  @Test public void photosImportListServeDelete() throws Exception {
    Uri src = Uri.parse("content://x/1"); byte[] d = {1, 2, 3, 4};
    Shadows.shadowOf(a.getContentResolver()).registerInputStream(src, new ByteArrayInputStream(d));
    String n = a.importPhoto(src, false); assertNotNull(n);
    MainActivity.Bridge b = a.new Bridge(); assertEquals("[\"" + n + "\"]", b.listPhotos());
    WebResourceResponse r = a.serve(u("/photos/" + n)); assertEquals("image/jpeg", r.getMimeType()); assertEquals(1, r.getData().read());
    b.deletePhoto(n); assertEquals("[]", b.listPhotos()); assertEquals(404, a.serve(u("/photos/" + n)).getStatusCode());
  }
  /** A made-up album with a sub-folder, a text file and three pictures. */
  public static class Album extends android.content.ContentProvider {
    static boolean extra;
    public boolean onCreate() { return true; }
    public android.database.Cursor query(Uri u, String[] p, String s, String[] a, String o) {
      android.database.MatrixCursor c = new android.database.MatrixCursor(p); String d = u.toString();
      if (d.contains("Duas%2Fsub")) c.addRow(new Object[]{"primary:Duas/sub/3.png", "image/png", "3.png"});
      else { c.addRow(new Object[]{"primary:Duas/Screenshot_1.jpg", "image/jpeg", "Screenshot_1.jpg"}); c.addRow(new Object[]{"primary:Duas/2.jpg", "image/jpeg", "2.jpg"});
        c.addRow(new Object[]{"primary:Duas/n.txt", "text/plain", "n.txt"}); c.addRow(new Object[]{"primary:Duas/sub", "vnd.android.document/directory", "sub"});
        if (extra) c.addRow(new Object[]{"primary:Duas/4.jpg", "image/jpeg", "4.jpg"}); }
      return c; }
    public String getType(Uri u) { return null; } public Uri insert(Uri u, ContentValues v) { return null; } public int delete(Uri u, String s, String[] a) { return 0; } public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
  }
  int count() throws Exception { return new org.json.JSONArray(a.new Bridge().listPhotos()).length(); }
  void settle() throws Exception { for (int i = 0; i < 100 && a.importing; i++) Thread.sleep(30); Thread.sleep(50); ShadowLooper.runUiThreadTasks(); }
  @Test public void wholeFolder() throws Exception {
    Album.extra = false; String auth = "com.android.externalstorage.documents";
    Album al = new Album(); android.content.pm.ProviderInfo pi = new android.content.pm.ProviderInfo(); pi.authority = auth; al.attachInfo(a, pi);
    ShadowContentResolver.registerProviderInternal(auth, al);
    Uri tree = android.provider.DocumentsContract.buildTreeDocumentUri(auth, "primary:Duas");
    for (String n : new String[]{"Screenshot_1.jpg", "2.jpg", "sub/3.png", "4.jpg"}) Shadows.shadowOf(a.getContentResolver()).registerInputStream(android.provider.DocumentsContract.buildDocumentUriUsingTree(tree, "primary:Duas/" + n), new ByteArrayInputStream(new byte[]{1}));
    a.onActivityResult(MainActivity.PICK_FOLDER, Activity.RESULT_OK, new Intent().setData(tree)); settle();
    assertEquals(3, count()); assertTrue(a.new Bridge().listPhotos().contains("s.jpg")); assertEquals("onImport(3,3,true,'')", Shadows.shadowOf(a.web).getLastEvaluatedJavascript());
    a.syncFolders(false); settle(); assertEquals("nothing twice", 3, count());
    String one = new org.json.JSONArray(a.new Bridge().listPhotos()).getString(0); a.new Bridge().deletePhoto(one); a.syncFolders(false); settle(); assertEquals("removed stays removed", 2, count());
    Album.extra = true; a.syncFolders(false); settle(); assertEquals("new picture is added", 3, count());
    a.new Bridge().clearPhotos(); assertEquals(0, count()); a.syncFolders(false); settle(); assertEquals(0, count());
  }
  @Test public void rejectsOtherPaths() { assertEquals(404, a.serve(u("/photos/../shared_prefs/x.xml")).getStatusCode()); assertEquals(404, a.serve(u("/none.js")).getStatusCode()); }
  @Test public void picksSeveralImages() { a.new Bridge().pickPhotos(); Intent i = Shadows.shadowOf(a).getNextStartedActivityForResult().intent; assertEquals("image/*", i.getType()); assertTrue(i.getBooleanExtra(Intent.EXTRA_ALLOW_MULTIPLE, false)); }
  @Test public void shareCopyBarsBack() { MainActivity.Bridge b = a.new Bridge(); b.copy("م"); b.share("م"); b.bars(true); b.bars(false); a.onBackPressed(); assertEquals(Intent.ACTION_CHOOSER, Shadows.shadowOf(a).getNextStartedActivity().getAction()); }
  @Test public void resultReachesPage() throws Exception {
    Uri src = Uri.parse("content://x/2"); Shadows.shadowOf(a.getContentResolver()).registerInputStream(src, new ByteArrayInputStream(new byte[]{9}));
    a.onActivityResult(MainActivity.PICK, Activity.RESULT_OK, new Intent().setData(src));
    for (int i = 0; i < 50; i++) { Thread.sleep(40); ShadowLooper.runUiThreadTasks(); String s = Shadows.shadowOf(a.web).getLastEvaluatedJavascript(); if (s != null && s.startsWith("onPhotosAdded([\"")) return; } fail();
  }
  void touch(int action, float x, float y) { android.view.MotionEvent e = android.view.MotionEvent.obtain(0, 0, action, x, y, 0); a.web.onTouchEvent(e); e.recycle(); }
  String said() { return Shadows.shadowOf(a.web).getLastEvaluatedJavascript(); }
  @Test public void tellsOfPull() {
    float d = a.getResources().getDisplayMetrics().density; a.web.evaluateJavascript("none", null);
    touch(0, 100, 100); touch(2, 100, 100 + 8 * d); assertEquals("a small move is not a pull", "none", said());
    touch(2, 100, 100 + 90 * d); assertEquals("window.onPull&&onPull(90)", said());
    touch(1, 100, 100 + 90 * d); assertEquals("window.onPull&&onPull(-1)", said());
    a.web.evaluateJavascript("none", null); touch(0, 100, 100); touch(2, 100 + 200 * d, 100 + 60 * d); touch(1, 100 + 200 * d, 100 + 60 * d); assertEquals("sideways", "none", said());
    touch(0, 100, 400); touch(2, 100, 200); touch(1, 100, 200); assertEquals("upwards", "none", said());
    a.web.scrollTo(0, 500); touch(0, 100, 100); touch(2, 100, 100 + 90 * d); touch(1, 100, 100 + 90 * d); assertEquals("not at the top", "none", said());
    a.web.scrollTo(0, 0); ((MainActivity.Page) a.web).nudge(); a.new Bridge().nudge(); ShadowLooper.runUiThreadTasks(); assertEquals("its own touch is not a pull", "none", said());
  }
}
