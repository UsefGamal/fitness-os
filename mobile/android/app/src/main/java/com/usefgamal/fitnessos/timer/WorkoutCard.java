package com.usefgamal.fitnessos.timer;

import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;

/**
 * The workout card: the notification a workout shows while no rest runs
 * (30 Nov 2026 redesign). "Lifting" shows the workout clock, the exercise up
 * next and its set, with Open workout / Pause workout; "paused" stops the
 * clock and offers Resume. The app sends the card (RestTimer.card) every time
 * the workout changes, so it never shows an old count.
 *
 * The card is one state of the workout's single notification
 * (WorkoutNotifier.ID): a rest or set clock updates that notification in
 * place, Rest over follows the rest, and the next change in the app puts the
 * card back. This class keeps the card's state; WorkoutNotifier draws it.
 * Pause and Resume here are kept for the app (takeAction), which applies
 * them to the workout at the time they were tapped.
 */
final class WorkoutCard {
    private WorkoutCard() {}

    static final String ACTION_PAUSE = "com.usefgamal.fitnessos.timer.CARD_PAUSE";
    static final String ACTION_RESUME = "com.usefgamal.fitnessos.timer.CARD_RESUME";
    static final String EXTRA_WORKOUT_ID = "workoutId";
    private static final String PREFS = "workout_card";
    private static final long MAX_MS = 24L * 60L * 60L * 1000L;

    /** The workout's id; 0 = no card. */
    static volatile long workoutId = 0;
    static volatile String title = "";
    static volatile String exercise = "";
    static volatile String detail = "";
    static volatile String progress = "";
    /** Sets done and planned in the workout (0 planned = not sent). */
    static volatile int done = 0;
    static volatile int planned = 0;
    /** Where each exercise ends, in sets (all but the last), for the dots on the bar. */
    static volatile int[] marks = new int[0];
    /** The exercise's bundled photo (exercise-db/...), or "". */
    static volatile String photo = "";
    /** Workout time (pauses left out) at `at`. */
    static volatile long activeMs = 0;
    /** Wall clock ms when activeMs was measured. */
    static volatile long at = 0;
    static volatile boolean paused = false;
    /** What the card says, without the clock: the same key means nothing changed. */
    static volatile String key = "";
    /** Rest over is showing in the card's place, for this key. */
    static volatile boolean doneUp = false;
    static volatile String doneKey = "";
    /** Pauses and Resumes tapped here, not yet taken by the app, oldest first: [{"w","paused","at"}...] or "". */
    static volatile String pending = "";

    private static String cut(String s, int max) {
        if (s == null) return "";
        return s.length() > max ? s.substring(0, max) : s;
    }

    /** The app's card ({ workoutId, title, exercise, detail, progress, activeMs, paused, key }), or null for none. */
    static synchronized void set(Context c, org.json.JSONObject o) {
        load(c);
        long w = o == null ? 0 : o.optLong("workoutId", 0);
        if (w <= 0) {
            workoutId = 0;
            key = "";
            doneUp = false;
            pending = "";
            save(c);
            WorkoutNotifier.refresh(c);
            return;
        }
        long now = System.currentTimeMillis();
        workoutId = w;
        title = cut(o.optString("title", ""), 80);
        exercise = cut(o.optString("exercise", ""), 80);
        detail = cut(o.optString("detail", ""), 120);
        progress = cut(o.optString("progress", ""), 80);
        planned = (int) Math.max(0, Math.min(o.optLong("planned", 0), 500));
        photo = RestTimerService.safePhoto(o.optString("photo", ""));
        done = (int) Math.max(0, Math.min(o.optLong("done", 0), planned));
        marks = parseMarks(o.optJSONArray("marks"), planned);
        activeMs = Math.max(0, Math.min(o.optLong("activeMs", 0), MAX_MS));
        at = now;
        paused = o.optBoolean("paused", false);
        String k = cut(o.optString("key", ""), 300);
        boolean keepDone = doneUp && k.equals(doneKey) && doneShowing(c);
        key = k;
        if (!keepDone) {
            // The workout moved on: the card takes Rest over's place.
            doneUp = false;
            doneKey = "";
        }
        save(c);
        if (!keepDone) postIfIdle(c);
    }

    static int[] parseMarks(org.json.JSONArray a, int planned) {
        if (a == null) return new int[0];
        int[] raw = new int[Math.min(a.length(), 20)];
        for (int i = 0; i < raw.length; i++) raw[i] = (int) Math.max(0, Math.min(a.optLong(i, 0), 500));
        return WorkoutNotif.marksWithin(raw, planned);
    }

    static int[] parseMarks(String saved, int planned) {
        if (saved == null || saved.isEmpty()) return new int[0];
        String[] bits = saved.split(",");
        int[] raw = new int[Math.min(bits.length, 20)];
        for (int i = 0; i < raw.length; i++) {
            try {
                raw[i] = Integer.parseInt(bits[i].trim());
            } catch (NumberFormatException e) {
                raw[i] = 0;
            }
        }
        return WorkoutNotif.marksWithin(raw, planned);
    }

    static String joinMarks(int[] m) {
        StringBuilder b = new StringBuilder();
        for (int v : m) {
            if (b.length() > 0) b.append(',');
            b.append(v);
        }
        return b.toString();
    }

    /** Rest over took the card's place. */
    static synchronized void donePosted(Context c) {
        load(c);
        doneUp = true;
        doneKey = key;
        save(c);
    }

    /** A rest or a set clock takes the place (or a set was logged from Rest
     * over): the card and Rest over go. Called after the rest's own state is
     * set, under the card's lock, so a card sent at the same moment can't
     * show during the rest. */
    static synchronized void hide(Context c) {
        load(c);
        doneUp = false;
        save(c);
        // Nothing is cancelled: the rest or set clock updates the same notification.
    }

    /** Is Rest over still in the shade? (Swiped or timed out, it isn't.) */
    private static boolean doneShowing(Context c) {
        try {
            for (android.service.notification.StatusBarNotification n : nm(c).getActiveNotifications()) {
                if (n.getId() == WorkoutNotifier.ID) return true;
            }
            return false;
        } catch (RuntimeException e) {
            return true; // can't tell: leave it
        }
    }

    /** Show the card if there is one and nothing else (a rest, a set clock, Rest over) has its place. */
    static synchronized void postIfIdle(Context c) {
        load(c);
        if (workoutId <= 0 || RestTimerService.active() || RestTimerService.setStartedAt > 0) return;
        if (doneUp && doneShowing(c)) return;
        if (!RestTimerService.active() && RestTimerService.savedOn(c)) return; // a rest coming back after a restart
        if (doneUp) {
            doneUp = false; // Rest over was swiped away: the card takes its place
            save(c);
        }
        WorkoutNotifier.refresh(c);
    }

    /** The card's state from disk if this process hasn't read it yet. */
    static synchronized void loadNow(Context c) {
        load(c);
    }

    /** Workout time to show at `now` (paused = frozen). */
    static long shownMs(long now) {
        return paused ? activeMs : Math.min(MAX_MS, activeMs + Math.max(0, now - at));
    }

    /** Pause or Resume tapped on the card. */
    static synchronized boolean tap(Context c, boolean pause, long w) {
        load(c);
        if (w <= 0 || w != workoutId || pause == paused) return false; // an old card's button
        long now = System.currentTimeMillis();
        if (pause) activeMs = Math.min(MAX_MS, activeMs + Math.max(0, now - at));
        at = now;
        paused = pause;
        try {
            // Every tap is kept (Pause then Resume while the app is closed
            // must both reach the workout), at most the last 20.
            org.json.JSONArray list = pending.isEmpty() ? new org.json.JSONArray() : new org.json.JSONArray(pending);
            org.json.JSONObject p = new org.json.JSONObject();
            p.put("w", w);
            p.put("paused", pause);
            p.put("at", now);
            list.put(p);
            while (list.length() > 20) list.remove(0);
            pending = list.toString();
        } catch (org.json.JSONException ignored) {
            pending = "";
        }
        save(c);
        postIfIdle(c);
        return true;
    }

    /** The Pauses and Resumes tapped here since the app last asked (each given once), as a JSON array, or "". */
    static synchronized String takeAction(Context c) {
        load(c);
        String p = pending;
        pending = "";
        save(c);
        return p;
    }

    private static NotificationManager nm(Context c) {
        return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    private static boolean loaded = false;

    /** The card from disk, once per process (it outlives the app being killed). */
    private static void load(Context c) {
        if (loaded) return;
        loaded = true;
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            workoutId = p.getLong("w", 0);
            title = p.getString("title", "");
            exercise = p.getString("exercise", "");
            detail = p.getString("detail", "");
            progress = p.getString("progress", "");
            done = p.getInt("done", 0);
            planned = p.getInt("planned", 0);
            marks = parseMarks(p.getString("marks", ""), planned);
            photo = RestTimerService.safePhoto(p.getString("photo", ""));
            activeMs = p.getLong("activeMs", 0);
            at = p.getLong("at", 0);
            paused = p.getBoolean("paused", false);
            key = p.getString("key", "");
            doneUp = p.getBoolean("doneUp", false);
            doneKey = p.getString("doneKey", "");
            pending = p.getString("pending", "");
        } catch (RuntimeException ignored) {
            // No storage: start empty.
        }
    }

    private static void save(Context c) {
        try {
            c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putLong("w", workoutId).putString("title", title).putString("exercise", exercise)
                .putString("detail", detail).putString("progress", progress).putInt("done", done).putInt("planned", planned).putString("marks", joinMarks(marks)).putString("photo", photo).putLong("activeMs", activeMs)
                .putLong("at", at).putBoolean("paused", paused).putString("key", key)
                .putBoolean("doneUp", doneUp).putString("doneKey", doneKey).putString("pending", pending).apply();
        } catch (RuntimeException ignored) {
            // No storage: the card just isn't kept.
        }
    }
}
