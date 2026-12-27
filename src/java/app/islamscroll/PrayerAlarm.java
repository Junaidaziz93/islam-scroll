package app.islamscroll;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.TimeZone;

/** Shows the notification at prayer time, some minutes before it when that is wanted, a daily reminder, and the plan: reminders with
    fixed times that the app made ahead (fasts, durood, sadaqah, the night, Ramadan).
    Only the next one of each is scheduled; each one schedules the one after it. */
public class PrayerAlarm extends BroadcastReceiver {
    static final String FIRE = "app.islamscroll.PRAYER", DAILY = "app.islamscroll.DAILY", PLAN = "app.islamscroll.PLAN", CHANNEL = "prayer", CHANNEL_DAILY = "daily", CHANNEL_PLAN = "plan";
    static final long LATE = 20 * 60000L, LATE_DAILY = 3 * 3600000L;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("prayer", Context.MODE_PRIVATE); }

    /** The day's six times as clock times in milliseconds. NaN times become 0. */
    static long[] day(SharedPreferences p, Calendar day) {
        double[] t = Prayer.times(day.get(Calendar.YEAR), day.get(Calendar.MONTH) + 1, day.get(Calendar.DAY_OF_MONTH),
            p.getFloat("lat", 0), p.getFloat("lng", 0), p.getString("method", "karachi"), p.getBoolean("hanafi", true));
        Calendar utc = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
        utc.clear();
        utc.set(day.get(Calendar.YEAR), day.get(Calendar.MONTH), day.get(Calendar.DAY_OF_MONTH));
        long[] r = new long[6];
        for (int i = 0; i < 6; i++) r[i] = Double.isNaN(t[i]) ? 0 : utc.getTimeInMillis() + (long) t[i] * 60000;
        return r;
    }

    /** The next moment to notify after a given one: {time, prayer, 1 when it is the reminder before it}, or null. */
    static long[] next(SharedPreferences p, long after) {
        Calendar d = Calendar.getInstance();
        d.setTimeInMillis(after);
        d.add(Calendar.DAY_OF_MONTH, -1);
        long[] best = null;
        String off = p.getString("off", "");
        long before = p.getInt("before", 0) * 60000L;
        for (int k = 0; k < 4; k++, d.add(Calendar.DAY_OF_MONTH, 1)) {
            long[] t = day(p, d);
            for (int i = 0; i < 6; i++)
                for (int early = 0; early < (before > 0 ? 2 : 1); early++) {
                    long at = t[i] - early * before;
                    if (i != 1 && t[i] != 0 && off.indexOf('0' + i) < 0 && at > after && (best == null || at < best[0])) best = new long[]{at, i, early};
                }
        }
        return best;
    }

    /** The next daily reminder after a moment. The time is kept as minutes of the day. */
    static long nextDaily(SharedPreferences p, long after) {
        int m = p.getInt("dailyAt", 420);
        Calendar d = Calendar.getInstance();
        d.setTimeInMillis(after);
        d.set(Calendar.HOUR_OF_DAY, m / 60);
        d.set(Calendar.MINUTE, m % 60);
        d.set(Calendar.SECOND, 0);
        d.set(Calendar.MILLISECOND, 0);
        if (d.getTimeInMillis() <= after) d.add(Calendar.DAY_OF_MONTH, 1);
        return d.getTimeInMillis();
    }

    static void schedule(Context c) {
        SharedPreferences p = prefs(c);
        long now = System.currentTimeMillis();
        long[] n = p.getBoolean("notify", false) && p.contains("lat") ? next(p, now) : null;
        Intent i = new Intent(c, PrayerAlarm.class).setAction(FIRE);
        if (n != null) i.putExtra("i", (int) n[1]).putExtra("t", n[0]).putExtra("early", n[2] == 1);
        set(c, 1, i, n == null ? 0 : n[0]);
        long t = p.getBoolean("daily", false) ? nextDaily(p, now) : 0;
        set(c, 2, new Intent(c, PrayerAlarm.class).setAction(DAILY).putExtra("t", t), t);
        long q = nextPlanned(plan(c), now);
        set(c, 3, new Intent(c, PrayerAlarm.class).setAction(PLAN).putExtra("t", q), q);
    }

    static JSONArray plan(Context c) {
        try { return new JSONArray(prefs(c).getString("plan", "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    /** The time of the next planned reminder after a moment, or 0. */
    static long nextPlanned(JSONArray l, long after) {
        long best = 0;
        for (int k = 0; k < l.length(); k++) {
            long t = l.optJSONObject(k) == null ? 0 : l.optJSONObject(k).optLong("t");
            if (t > after && (best == 0 || t < best)) best = t;
        }
        return best;
    }

    /** Shows all planned reminders of one moment. Each says how long it is still of use; an hour when it does not. */
    static void showPlanned(Context c, long t) {
        JSONArray l = plan(c);
        for (int k = 0; k < l.length(); k++) {
            JSONObject o = l.optJSONObject(k);
            if (o == null || o.optLong("t") != t || Math.abs(System.currentTimeMillis() - t) > o.optLong("late", 3600000L)) continue;
            String open = o.optString("open"), title = o.optString("title");
            int id = 10 + (title.hashCode() & 0xffff);
            Intent i = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK).setAction("open." + open).putExtra("open", open);
            ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(id, note(c, CHANNEL_PLAN, "Fasts, durood, sadaqah and more", t)
                .setContentTitle(title).setContentText(o.optString("text")).setContentIntent(PendingIntent.getActivity(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
        }
    }

    /** Sets one alarm in place of the earlier one with that number; time 0 only removes it. */
    private static void set(Context c, int id, Intent i, long at) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (at == 0) return;
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    @Override
    public void onReceive(Context c, Intent in) {
        if (FIRE.equals(in.getAction()) && prefs(c).getBoolean("notify", false)) {
            long t = in.getLongExtra("t", 0);
            int i = in.getIntExtra("i", 0);
            if (Math.abs(System.currentTimeMillis() - t) < LATE && i >= 0 && i < 6) show(c, i, t, in.getBooleanExtra("early", false));
        }
        if (DAILY.equals(in.getAction()) && prefs(c).getBoolean("daily", false)
            && Math.abs(System.currentTimeMillis() - in.getLongExtra("t", 0)) < LATE_DAILY) showDaily(c);
        if (PLAN.equals(in.getAction())) showPlanned(c, in.getLongExtra("t", 0));
        schedule(c);        // also after a restart, an update, or a change of clock or time zone
    }

    /** A notification that opens the app. */
    private static Notification.Builder note(Context c, String channel, String name, long t) {
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).createNotificationChannel(new NotificationChannel(channel, name, NotificationManager.IMPORTANCE_HIGH));
            b = new Notification.Builder(c, channel);
        } else {
            b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        }
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return b.setSmallIcon(R.drawable.ic_note).setColor(0xFF0B6E4F).setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).setWhen(t).setShowWhen(true)
            .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE));
    }

    /** t is when this notification was due: at the prayer time, or the chosen minutes before it. */
    static void show(Context c, int i, long t, boolean early) {
        int before = early ? prefs(c).getInt("before", 0) : 0;
        String city = prefs(c).getString("city", "");
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(1, note(c, CHANNEL, "Prayer times", t)
            .setContentTitle(early ? Prayer.NAMES[i] + " in " + before + " minutes" : "Time for " + Prayer.NAMES[i])
            .setContentText(android.text.format.DateFormat.getTimeFormat(c).format(new java.util.Date(t + before * 60000L)) + (city.isEmpty() ? "" : " · " + city)).build());
    }

    /** Shows the first of the texts that the app downloaded ahead, and takes it off the list. */
    static void showDaily(Context c) {
        String text = "Open the app to read an ayah", ref = "Your daily reminder";
        try {
            JSONArray l = new JSONArray(prefs(c).getString("notes", "[]")), left = new JSONArray();
            for (int k = 1; k < l.length(); k++) left.put(l.get(k));
            if (l.length() > 0) {
                text = l.getJSONObject(0).getString("t");
                ref = l.getJSONObject(0).getString("r");
                prefs(c).edit().putString("notes", left.toString()).commit();
            }
        } catch (JSONException e) {
            prefs(c).edit().remove("notes").commit();
        }
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).notify(2, note(c, CHANNEL_DAILY, "Daily reminder", System.currentTimeMillis())
            .setContentTitle(ref).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).build());
    }
}
