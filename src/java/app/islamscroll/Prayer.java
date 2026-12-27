package app.islamscroll;

/** Prayer times from the position of the sun. Times are minutes after midnight, UTC. */
final class Prayer {
    static final String[] NAMES = {"Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"};

    /** Fajr angle, Isha angle, fixed Isha minutes after Maghrib (0 = use the angle), then minutes added to each of the six times. */
    private static double[] method(String m) {
        switch (m) {
            case "mwl": return new double[]{18, 17, 0, 0, 0, 1, 0, 0, 0};
            case "isna": return new double[]{15, 15, 0, 0, 0, 1, 0, 0, 0};
            case "makkah": return new double[]{18.5, 0, 90, 0, 0, 0, 0, 0, 0};
            case "egypt": return new double[]{19.5, 17.5, 0, 0, 0, 1, 0, 0, 0};
            case "dubai": return new double[]{18.2, 18.2, 0, 0, -3, 3, 3, 3, 0};
            case "kuwait": return new double[]{18, 17.5, 0, 0, 0, 0, 0, 0, 0};
            case "qatar": return new double[]{18, 0, 90, 0, 0, 0, 0, 0, 0};
            case "singapore": return new double[]{20, 18, 0, 0, 0, 1, 0, 0, 0};
            case "turkey": return new double[]{18, 17, 0, 0, -7, 5, 4, 7, 0};
            default: return new double[]{18, 18, 0, 0, 0, 1, 0, 0, 0};      // University of Islamic Sciences, Karachi
        }
    }

    private static double sin(double d) { return Math.sin(Math.toRadians(d)); }
    private static double cos(double d) { return Math.cos(Math.toRadians(d)); }

    static double julian(int y, int m, int d) {
        if (m <= 2) { y--; m += 12; }
        int a = y / 100;
        return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + 2 - a + a / 4 - 1524.5;
    }

    /** Declination in degrees and equation of time in minutes. */
    private static double[] sun(double jd) {
        double t = (jd - 2451545.0) / 36525;
        double l0 = 280.46646 + t * (36000.76983 + 0.0003032 * t), g = 357.52911 + t * (35999.05029 - 0.0001537 * t);
        double e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
        double c = sin(g) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin(2 * g) * (0.019993 - 0.000101 * t) + sin(3 * g) * 0.000289;
        double om = 125.04 - 1934.136 * t, lon = l0 + c - 0.00569 - 0.00478 * sin(om);
        double ob = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * cos(om);
        double dec = Math.toDegrees(Math.asin(sin(ob) * sin(lon))), y = Math.pow(Math.tan(Math.toRadians(ob / 2)), 2);
        double eq = y * sin(2 * l0) - 2 * e * sin(g) + 4 * e * y * sin(g) * cos(2 * l0) - 0.5 * y * y * sin(4 * l0) - 1.25 * e * e * sin(2 * g);
        return new double[]{dec, 4 * Math.toDegrees(eq)};
    }

    /** Time at which the sun stands at this altitude, before or after noon; NaN when it never does that day. */
    private static double at(double jd, double lat, double lng, double alt, boolean after) {
        double t = 720 - 4 * lng;
        for (int i = 0; i < 4; i++) {
            double[] s = sun(jd + t / 1440);
            double h = Math.toDegrees(Math.acos((sin(alt) - sin(lat) * sin(s[0])) / (cos(lat) * cos(s[0]))));
            if (Double.isNaN(h)) return h;
            t = 720 - 4 * lng - s[1] + (after ? 4 : -4) * h;
        }
        return t;
    }

    static double[] times(int y, int m, int d, double lat, double lng, String method, boolean hanafi) {
        double jd = julian(y, m, d), noon = 720 - 4 * lng;
        for (int i = 0; i < 2; i++) noon = 720 - 4 * lng - sun(jd + noon / 1440)[1];
        double[] p = method(method), t = new double[6];
        double dec = sun(jd + noon / 1440)[0];
        double asrAlt = Math.toDegrees(Math.atan(1 / ((hanafi ? 2 : 1) + Math.tan(Math.toRadians(Math.abs(lat - dec))))));
        t[2] = noon;
        t[1] = at(jd, lat, lng, -0.8333, false);
        t[4] = at(jd, lat, lng, -0.8333, true);
        t[3] = at(jd, lat, lng, asrAlt, true);
        t[0] = at(jd, lat, lng, -p[0], false);
        t[5] = p[2] > 0 ? t[4] + p[2] : at(jd, lat, lng, -p[1], true);
        // Far from the equator twilight can last all night: then Fajr and Isha are kept to a share of the night.
        double night = 1440 - (t[4] - t[1]), share = Math.abs(lat) > 48 ? night / 7 : night / 2;
        if (Double.isNaN(t[0]) || t[1] - t[0] > share) t[0] = t[1] - share;
        if (p[2] == 0 && (Double.isNaN(t[5]) || t[5] - t[4] > share)) t[5] = t[4] + share;
        for (int i = 0; i < 6; i++) t[i] = Double.isNaN(t[i]) ? t[i] : Math.round(t[i] + p[3 + i]);
        return t;
    }

    private Prayer() { }
}
