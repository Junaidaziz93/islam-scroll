package app.islamscroll;
import static org.junit.Assert.*;
import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config;
@RunWith(RobolectricTestRunner.class) @Config(sdk = {24, 27}, manifest = Config.NONE)
public class BarsTest {
  MainActivity a;
  @Before public void up() { a = Robolectric.setupActivity(MainActivity.class); }
  @Test public void barsTakeTheTheme() {
    a.new Bridge().barsOf("#032a1f", true); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertEquals(0xff032a1f, a.getWindow().getStatusBarColor()); assertEquals(0xff032a1f, a.getWindow().getNavigationBarColor());
    a.new Bridge().barsOf("nonsense", false); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertEquals(0xffffffff, a.getWindow().getStatusBarColor());
    a.new Bridge().bars(true); org.robolectric.shadows.ShadowLooper.runUiThreadTasks(); assertEquals(0xff000000, a.getWindow().getStatusBarColor());
  }
}
