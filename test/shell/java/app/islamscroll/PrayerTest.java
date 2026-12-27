package app.islamscroll;
import static org.junit.Assert.*;
import android.app.*; import android.content.*; import android.net.Uri; import android.os.ParcelFileDescriptor; import java.io.*; import java.util.*;
import org.junit.*; import org.junit.runner.RunWith; import org.robolectric.*; import org.robolectric.annotation.Config; import org.robolectric.shadows.*;
@RunWith(RobolectricTestRunner.class) @Config(sdk = {24, 27}, manifest = Config.NONE)
public class PrayerTest {
  Context c; ShadowAlarmManager am; ShadowNotificationManager nm;
  @Before public void up() { TimeZone.setDefault(TimeZone.getTimeZone("Asia/Karachi")); c = RuntimeEnvironment.application; am = Shadows.shadowOf((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)); nm = Shadows.shadowOf((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)); PrayerAlarm.prefs(c).edit().clear().putFloat("lat", 33.72f).putFloat("lng", 73.04f).putString("city", "Islamabad").putBoolean("notify", true).commit(); }
  Intent fire(long t, int i) { return new Intent(c, PrayerAlarm.class).setAction(PrayerAlarm.FIRE).putExtra("t", t).putExtra("i", i); }
  @Test public void schedulesOnlyTheNext() {
    PrayerAlarm.schedule(c); PrayerAlarm.schedule(c); assertEquals(1, am.getScheduledAlarms().size());
    long[] n = PrayerAlarm.next(PrayerAlarm.prefs(c), System.currentTimeMillis()); assertEquals(n[0], am.getScheduledAlarms().get(0).triggerAtTime); assertTrue(n[0] > System.currentTimeMillis()); assertTrue(n[1] != 1);
  }
  @Test public void fiveADayForAYear() {
    Calendar d = Calendar.getInstance(); d.set(2026, 0, 1, 0, 0, 0); long t = d.getTimeInMillis(), end = t + 365L * 86400000; int k = 0; long last = -1;
    while (true) { long[] n = PrayerAlarm.next(PrayerAlarm.prefs(c), t); if (n[0] >= end) break; if (last >= 0) assertEquals(last == 0 ? 2 : last == 5 ? 0 : last + 1, n[1]); last = n[1]; t = n[0]; k++; }
    assertEquals(365 * 5, k);
  }
  @Test public void showsAndGoesOn() {
    long now = System.currentTimeMillis(); new PrayerAlarm().onReceive(c, fire(now, 4)); assertEquals(1, nm.size());
    assertEquals("Time for Maghrib", nm.getAllNotifications().get(0).extras.getString(Notification.EXTRA_TITLE)); assertTrue(nm.getAllNotifications().get(0).extras.getString(Notification.EXTRA_TEXT).endsWith("Islamabad")); assertEquals(1, am.getScheduledAlarms().size());
  }
  @Test public void lateOrOffStaysQuiet() {
    new PrayerAlarm().onReceive(c, fire(System.currentTimeMillis() - 3600000, 2)); assertEquals(0, nm.size());
    PrayerAlarm.prefs(c).edit().putBoolean("notify", false).commit(); new PrayerAlarm().onReceive(c, fire(System.currentTimeMillis(), 2)); assertEquals(0, nm.size()); assertEquals(0, am.getScheduledAlarms().size());
  }
  @Test public void afterRestart() { new PrayerAlarm().onReceive(c, new Intent(Intent.ACTION_BOOT_COMPLETED)); assertEquals(0, nm.size()); assertEquals(1, am.getScheduledAlarms().size()); }
  @Test public void noCityNoAlarm() { PrayerAlarm.prefs(c).edit().remove("lat").commit(); PrayerAlarm.schedule(c); assertEquals(0, am.getScheduledAlarms().size()); }
  @Test public void cardsOnlyCards() throws Exception {
    CardProvider p = new CardProvider(); android.content.pm.ProviderInfo pi = new android.content.pm.ProviderInfo(); pi.authority = CardProvider.AUTHORITY; p.attachInfo(c, pi);
    FileOutputStream o = new FileOutputStream(new File(CardProvider.dir(c), "islam-scroll-12-1.jpg")); o.write(new byte[]{1, 2, 3}); o.close();
    Uri u = Uri.parse("content://" + CardProvider.AUTHORITY + "/islam-scroll-12-1.jpg"); assertEquals(3, p.openFile(u, "r").getStatSize());
    android.database.Cursor q = p.query(u, null, null, null, null); q.moveToFirst(); assertEquals("islam-scroll-12-1.jpg", q.getString(0)); assertEquals(3, q.getLong(1));
    for (String bad : new String[]{"../shared_prefs/prayer.xml", "%2e%2e%2fprayer.xml", "x.jpg", ""}) try { p.openFile(Uri.parse("content://" + CardProvider.AUTHORITY + "/" + bad), "r"); fail(bad); } catch (FileNotFoundException e) { }
  }
  @Test public void relaysOnlyThree() {
    String h = "https://" + MainActivity.HOST;
    assertEquals("https://www.youtube.com/feeds/videos.xml?playlist_id=UULFx", MainActivity.relayFor(Uri.parse(h + "/yt/videos.xml?playlist_id=UULFx")));
    assertEquals("https://api.quran.com/api/v4/quran/translations/158?chapter_number=2", MainActivity.relayFor(Uri.parse(h + "/qc/quran/translations/158?chapter_number=2")));
    assertNull(MainActivity.relayFor(Uri.parse(h + "/px/../../x"))); assertNull(MainActivity.relayFor(Uri.parse(h + "/other/x")));
  }
  @Test public void bridgeGivesDaysAndSaves() throws Exception {
    MainActivity a = Robolectric.setupActivity(MainActivity.class); MainActivity.Bridge b = a.new Bridge(); String s = b.prayer(); assertTrue(s, s.contains("Islamabad")); new org.json.JSONObject(s);
  }
  @Test public void onlyChosenPrayersAndEarly() {
    PrayerAlarm.prefs(c).edit().putString("off", "025").putInt("before", 15).commit(); Calendar d = Calendar.getInstance(); d.set(2026, 0, 1, 0, 0, 0); long t = d.getTimeInMillis(), end = t + 30L * 86400000; int at = 0, early = 0; long[] last = null;
    while (true) { long[] n = PrayerAlarm.next(PrayerAlarm.prefs(c), t); if (n[0] >= end) break; assertTrue(n[1] == 3 || n[1] == 4); if (n[2] == 1) early++; else { at++; assertEquals(last[1], n[1]); assertEquals(1, last[2]); assertEquals(15 * 60000L, n[0] - last[0]); } last = n; t = n[0]; }
    assertEquals(60, at); assertEquals(60, early);
    PrayerAlarm.prefs(c).edit().putString("off", "02345").commit(); PrayerAlarm.schedule(c); assertEquals(0, am.getScheduledAlarms().size());
  }
  @Test public void earlyText() {
    PrayerAlarm.prefs(c).edit().putInt("before", 10).commit(); new PrayerAlarm().onReceive(c, fire(System.currentTimeMillis(), 3).putExtra("early", true));
    assertEquals("Asr in 10 minutes", nm.getAllNotifications().get(0).extras.getString(Notification.EXTRA_TITLE));
  }
  Intent daily(long t) { return new Intent(c, PrayerAlarm.class).setAction(PrayerAlarm.DAILY).putExtra("t", t); }
  @Test public void dailyEveryDayWithItsTexts() throws Exception {
    PrayerAlarm.prefs(c).edit().putBoolean("notify", false).putBoolean("daily", true).putInt("dailyAt", 6 * 60 + 30).putString("notes", "[{\"t\":\"A\",\"r\":\"1\"},{\"t\":\"B\",\"r\":\"2\"}]").commit();
    PrayerAlarm.schedule(c); assertEquals(1, am.getScheduledAlarms().size()); long t = am.getScheduledAlarms().get(0).triggerAtTime; Calendar d = Calendar.getInstance(); d.setTimeInMillis(t);
    assertEquals(6, d.get(Calendar.HOUR_OF_DAY)); assertEquals(30, d.get(Calendar.MINUTE)); assertTrue(t > System.currentTimeMillis() && t <= System.currentTimeMillis() + 86400000L); assertEquals(t + 86400000L, PrayerAlarm.nextDaily(PrayerAlarm.prefs(c), t));
    String[] want = {"A", "B", "Open the app to read an ayah"};
    for (String w : want) { new PrayerAlarm().onReceive(c, daily(System.currentTimeMillis())); assertEquals(1, nm.size()); assertEquals(w, nm.getAllNotifications().get(0).extras.getString(Notification.EXTRA_TEXT)); }
    nm.getAllNotifications(); PrayerAlarm.prefs(c).edit().putBoolean("daily", false).commit(); PrayerAlarm.schedule(c); assertEquals(0, am.getScheduledAlarms().size());
  }
  @Test public void dailyAndPrayerTogether() { PrayerAlarm.prefs(c).edit().putBoolean("daily", true).commit(); PrayerAlarm.schedule(c); assertEquals(2, am.getScheduledAlarms().size()); }
  @Test public void brokenTextsDoNoHarm() { PrayerAlarm.prefs(c).edit().putBoolean("daily", true).putString("notes", "{oops").commit(); new PrayerAlarm().onReceive(c, daily(System.currentTimeMillis())); assertEquals(1, nm.size()); }
  @Test public void bridgeExtras() throws Exception {
    MainActivity a = Robolectric.setupActivity(MainActivity.class); MainActivity.Bridge b = a.new Bridge(); b.setExtras("0x49", 500); b.addDaily("[{\"t\":\"A\",\"r\":\"1\"}]"); b.addDaily("nonsense"); assertEquals(1, b.dailyLeft()); b.setDaily(true, 400); b.awake(true);
    assertTrue((a.getWindow().getAttributes().flags & android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) != 0); b.awake(false); assertEquals(0, a.getWindow().getAttributes().flags & android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    org.json.JSONObject o = new org.json.JSONObject(b.prayer()); assertEquals("[0,4]", o.getJSONArray("off").toString()); assertEquals(60, o.getInt("before")); assertEquals(400, o.getInt("dailyAt")); assertTrue(o.has("days"));
  }
  Intent planned(long t) { return new Intent(c, PrayerAlarm.class).setAction(PrayerAlarm.PLAN).putExtra("t", t); }
  @Test public void planOneAfterAnother() {
    long n = System.currentTimeMillis(), h = 3600000L; PrayerAlarm.prefs(c).edit().putBoolean("notify", false).putString("plan", "[{\"t\":" + (n - h) + ",\"title\":\"old\"},{\"t\":" + (n + 2 * h) + ",\"title\":\"b\"},{\"t\":" + (n + h) + ",\"title\":\"a\"}]").commit();
    PrayerAlarm.schedule(c); assertEquals(1, am.getScheduledAlarms().size()); assertEquals(n + h, am.getScheduledAlarms().get(0).triggerAtTime); assertEquals(n + 2 * h, PrayerAlarm.nextPlanned(PrayerAlarm.plan(c), n + h)); assertEquals(0, PrayerAlarm.nextPlanned(PrayerAlarm.plan(c), n + 2 * h));
  }
  @Test public void planShowsAndOpensItsPage() {
    long n = System.currentTimeMillis() - 1000; PrayerAlarm.prefs(c).edit().putBoolean("notify", false).putString("plan", "[{\"t\":" + n + ",\"title\":\"Durood\",\"text\":\"x\",\"open\":\"durood\"},{\"t\":" + n + ",\"title\":\"Sadaqah\",\"text\":\"y\",\"open\":\"give\"},{\"t\":" + (n + 9000000) + ",\"title\":\"Later\"}]").commit();
    new PrayerAlarm().onReceive(c, planned(n)); assertEquals(2, nm.size()); assertEquals(1, am.getScheduledAlarms().size());
    Set<String> open = new HashSet<>(); for (Notification x : nm.getAllNotifications()) open.add(Shadows.shadowOf(x.contentIntent).getSavedIntent().getStringExtra("open")); assertEquals(new HashSet<>(Arrays.asList("durood", "give")), open);
  }
  @Test public void planTooLateOrBroken() {
    long n = System.currentTimeMillis() - 1800000; PrayerAlarm.prefs(c).edit().putString("plan", "[{\"t\":" + n + ",\"title\":\"Suhoor\",\"late\":600000}]").commit(); new PrayerAlarm().onReceive(c, planned(n)); assertEquals(0, nm.size());
    PrayerAlarm.prefs(c).edit().putString("plan", "{oops").commit(); new PrayerAlarm().onReceive(c, planned(n)); assertEquals(0, nm.size());
  }
  @Test public void planBridge() throws Exception {
    MainActivity a = Robolectric.buildActivity(MainActivity.class, new Intent().putExtra("open", "night")).setup().get(); MainActivity.Bridge b = a.new Bridge(); assertEquals("night", b.opened()); assertEquals("", b.opened());
    a.onNewIntent(new Intent().putExtra("open", "give")); assertEquals("give", b.opened()); b.setPlan("[]"); b.setPlan("no"); assertEquals("[]", PrayerAlarm.prefs(c).getString("plan", ""));
    org.json.JSONArray d = new org.json.JSONArray(b.prayerDays(System.currentTimeMillis(), 30)); assertEquals(30, d.length()); assertEquals(6, d.getJSONArray(29).length()); assertTrue(d.getJSONArray(1).getLong(0) > d.getJSONArray(0).getLong(0) + 80000000L);
  }
  @Test public void onlyShortsPages() {
    String h = "https://" + MainActivity.HOST + "/ys/"; assertEquals("https://www.youtube.com/@abc/shorts", MainActivity.relayFor(Uri.parse(h + "@abc/shorts"))); assertEquals("https://www.youtube.com/channel/UCct5L-DaVYK8UtmqGU8gJtw/shorts", MainActivity.relayFor(Uri.parse(h + "channel/UCct5L-DaVYK8UtmqGU8gJtw/shorts")));
    assertEquals("https://www.youtube.com/channel/UCct5L-DaVYK8UtmqGU8gJtw/search?query=dua%20shorts", MainActivity.relayFor(Uri.parse(h + "channel/UCct5L-DaVYK8UtmqGU8gJtw/search?query=dua%20shorts")));
    for (String x : new String[]{"@abc/search?query=x", "results?search_query=x", "watch?v=1", "@abc/videos", "account", "a/b/c/shorts", "../shorts"}) assertNull(x, MainActivity.relayFor(Uri.parse(h + x)));
  }
}
