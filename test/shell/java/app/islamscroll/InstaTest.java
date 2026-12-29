package app.islamscroll;
import static org.junit.Assert.*;
import android.content.Intent; import android.net.Uri; import android.webkit.WebResourceRequest; import java.util.*;
import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config;
@RunWith(RobolectricTestRunner.class) @Config(sdk = {24, 27}, manifest = Config.NONE)
public class InstaTest {
  MainActivity a;
  @Before public void up() { a = Robolectric.setupActivity(MainActivity.class); }
  static WebResourceRequest to(final String url, final boolean main) { return new WebResourceRequest() {
    public Uri getUrl() { return Uri.parse(url); } public boolean isForMainFrame() { return main; } public boolean isRedirect() { return false; } public boolean hasGesture() { return true; } public String getMethod() { return "GET"; } public Map<String, String> getRequestHeaders() { return new HashMap<String, String>(); } }; }
  @Test public void sharedLink() {
    assertEquals("share:https://www.instagram.com/x/", MainActivity.wanted(new Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_TEXT, "https://www.instagram.com/x/")));
    assertEquals("", MainActivity.wanted(new Intent(Intent.ACTION_SEND))); assertEquals("", MainActivity.wanted(null));
    assertEquals(606, MainActivity.wanted(new Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_TEXT, new String(new char[5000]).replace('\0', 'x'))).length());
  }
  @Test public void tappedPostStaysInTheApp() {
    assertTrue(a.new Client().shouldOverrideUrlLoading(a.web, to("https://www.instagram.com/p/DAbc-1_x/?utm_source=ig_embed", true)));
    assertEquals("onInsta('https://www.instagram.com/p/DAbc-1_x/')", Shadows.shadowOf(a.web).getLastEvaluatedJavascript()); assertNull(Shadows.shadowOf(a).getNextStartedActivity());
  }
  @Test public void otherLinks() {
    assertFalse(a.new Client().shouldOverrideUrlLoading(a.web, to("https://www.instagram.com/x/embed/", false)));
    a.new Client().shouldOverrideUrlLoading(a.web, to("https://www.instagram.com/youthclubpk/", true)); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertEquals("https://www.instagram.com/youthclubpk/", Shadows.shadowOf(a).getNextStartedActivity().getDataString());
    a.new Client().shouldOverrideUrlLoading(a.web, to("https://www.instagram.com.evil.example/p/DAbc123/", true)); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertNull(Shadows.shadowOf(a).getNextStartedActivity());
    a.new Client().shouldOverrideUrlLoading(a.web, to("https://www.instagram.com/p/x');alert('1/", true)); assertFalse(String.valueOf(Shadows.shadowOf(a.web).getLastEvaluatedJavascript()).contains("alert"));
  }
  @Test public void barsTakeTheTheme() {
    a.new Bridge().barsOf("#032a1f", true); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertEquals(0xff032a1f, a.getWindow().getStatusBarColor()); assertEquals(0xff032a1f, a.getWindow().getNavigationBarColor());
    a.new Bridge().barsOf("nonsense", false); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertEquals(0xffffffff, a.getWindow().getStatusBarColor());
    a.new Bridge().bars(true); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertEquals(0xff000000, a.getWindow().getStatusBarColor());
  }
}
