package com.usefgamal.fitnessos.timer;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import com.usefgamal.fitnessos.AppActivity;
import com.usefgamal.fitnessos.R;
import com.usefgamal.fitnessos.appicon.Accent;

/**
 * The workout card: the notification a workout shows while no rest runs
 * (30 Nov 2026 redesign). "Lifting" shows the workout clock, the exercise up
 * next and its set, with Open workout / Pause workout; "paused" stops the
 * clock and offers Resume. The app sends the card (RestTimer.card) every time
 * the workout changes, so it never shows an old count.
 *
 * It shares its id with the "Rest over" card (RestTimerService.ID_DONE): a
 * rest hides it (the rest notification shows instead), Rest over takes its
 * place when the rest ends, and the next change in the app puts the card
 * back. Pause and Resume here are kept for the app (takeAction), which
 * applies them to the workout at the time they were tapped.
 */
final class WorkoutCard {
    private WorkoutCard() {}

    static final String ACTION_PAUSE = "com.usefgamal.fitnessos.timer.CARD_PAUSE";
    static final String ACTION_RESUME = "com.usefgamal.fitnessos.timer.CARD_RESUME";
    static final String EXTRA_WORKOUT_ID = "workoutId";
    private static final String PREFS = "workout_card";
    /** A card nobody touched for this long goes (a workout left open overnight). */
    private static final long TIMEOUT_MS = 3L * 60L * 60L * 1000L;
    private static final long MAX_MS = 24L * 60L * 60L * 1000L;

    /** The workout's id; 0 = no card. */
    static volatile long workoutId = 0;
    static volatile String title = "";
    static volatile String exercise = "";
    static volatile String detail = "";
    static volatile String progress = "";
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
            nm(c).cancel(RestTimerService.ID_DONE);
            return;
        }
        long now = System.currentTimeMillis();
        workoutId = w;
        title = cut(o.optString("title", ""), 80);
        exercise = cut(o.optString("exercise", ""), 80);
        detail = cut(o.optString("detail", ""), 120);
        progress = cut(o.optString("progress", ""), 80);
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
        nm(c).cancel(RestTimerService.ID_DONE);
    }

    /** Is Rest over still in the shade? (Tapped, swiped or timed out, it isn't.) */
    private static boolean doneShowing(Context c) {
        try {
            for (android.service.notification.StatusBarNotification n : nm(c).getActiveNotifications()) {
                if (n.getId() == RestTimerService.ID_DONE) return true;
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
        doneUp = false;
        save(c);
        post(c);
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

    private static void post(Context c) {
        RestTimerService.ensureChannels(c);
        long now = System.currentTimeMillis();
        long shown = paused ? activeMs : activeMs + Math.max(0, now - at);
        String stateText = RestTimerService.tx("workoutPaused", "Workout paused");
        String main = exercise.isEmpty() ? title : exercise;
        if (RestTimerService.useLiveUpdate(android.os.Build.VERSION.SDK_INT)) {
            postLive(c, shown, stateText, main);
            return;
        }
        RemoteViews small = new RemoteViews(c.getPackageName(), R.layout.notif_card);
        RemoteViews big = new RemoteViews(c.getPackageName(), R.layout.notif_card_big);
        for (RemoteViews v : new RemoteViews[] {small, big}) {
            if (paused) {
                v.setViewVisibility(R.id.c_clock, View.GONE);
                v.setViewVisibility(R.id.c_clock_paused, View.VISIBLE);
                v.setTextViewText(R.id.c_clock_paused, stopwatch(shown));
            } else {
                v.setViewVisibility(R.id.c_clock, View.VISIBLE);
                v.setViewVisibility(R.id.c_clock_paused, View.GONE);
                v.setChronometer(R.id.c_clock, SystemClock.elapsedRealtime() - shown, null, true);
            }
            v.setViewVisibility(R.id.c_state, paused ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.c_state, stateText);
            v.setTextViewText(R.id.c_title, main);
            v.setTextViewText(R.id.c_detail, detail);
            v.setViewVisibility(R.id.c_detail, detail.isEmpty() ? View.GONE : View.VISIBLE);
        }
        big.setTextViewText(R.id.c_progress, progress);
        big.setViewVisibility(R.id.c_progress, progress.isEmpty() ? View.GONE : View.VISIBLE);
        Accent a = Accent.of(c);
        big.setInt(R.id.c_main, "setBackgroundResource", a.buttonRes);
        big.setTextColor(R.id.c_main, a.onFill);
        String open = RestTimerService.tx("openWorkout", "Open workout");
        if (paused) {
            big.setTextViewText(R.id.c_main, RestTimerService.tx("resume", "Resume"));
            big.setOnClickPendingIntent(R.id.c_main, tapIntent(c, ACTION_RESUME, 11));
            big.setTextViewText(R.id.c_other, open);
            big.setOnClickPendingIntent(R.id.c_other, openApp(c));
        } else {
            big.setTextViewText(R.id.c_main, open);
            big.setOnClickPendingIntent(R.id.c_main, openApp(c));
            big.setTextViewText(R.id.c_other, RestTimerService.tx("pauseWorkout", "Pause workout"));
            big.setOnClickPendingIntent(R.id.c_other, tapIntent(c, ACTION_PAUSE, 10));
        }
        Notification n = new NotificationCompat.Builder(c, RestTimerService.CHANNEL_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(a.fill)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(small)
            .setCustomBigContentView(big)
            .setContentTitle(paused ? stateText + " · " + title : title)
            .setContentText(detail.isEmpty() ? main : main + " · " + detail)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setTimeoutAfter(TIMEOUT_MS)
            .setContentIntent(openApp(c))
            .build();
        try {
            nm(c).notify(RestTimerService.ID_DONE, n);
        } catch (RuntimeException ignored) {
            // Notifications off (SecurityException on Android 13+): the app still works.
        }
    }

    /** Android 16+: the workout card as a Live Update, so the workout clock
     * sits in the status bar chip and the Now Bar between rests. Not run on
     * a phone. */
    private static void postLive(Context c, long shown, String stateText, String main) {
        Accent a = Accent.of(c);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, RestTimerService.CHANNEL_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(a.fill)
            .setContentTitle(main)
            .setContentText(detail)
            .setSubText(paused ? (progress.isEmpty() ? stateText : stateText + " · " + progress) : (progress.isEmpty() ? null : progress))
            .setOngoing(true)
            .setRequestPromotedOngoing(true)
            .addExtras(RestTimerService.samsungLive())
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setTimeoutAfter(TIMEOUT_MS)
            .setContentIntent(openApp(c));
        if (paused) {
            b.setShowWhen(false).setShortCriticalText(stopwatch(shown));
            b.addAction(0, RestTimerService.tx("resume", "Resume"), tapIntent(c, ACTION_RESUME, 11));
        } else {
            b.setWhen(System.currentTimeMillis() - shown).setShowWhen(true).setUsesChronometer(true);
            b.addAction(0, RestTimerService.tx("pauseWorkout", "Pause workout"), tapIntent(c, ACTION_PAUSE, 10));
        }
        b.addAction(0, RestTimerService.tx("openWorkout", "Open workout"), openApp(c));
        try {
            nm(c).notify(RestTimerService.ID_DONE, b.build());
        } catch (RuntimeException ignored) {
            // Notifications off (SecurityException on Android 13+): the app still works.
        }
    }

    /** "12:40", "1:05:09": workout time like the app's stopwatch. */
    static String stopwatch(long ms) {
        long s = Math.max(0, ms / 1000);
        long h = s / 3600;
        long m = (s % 3600) / 60;
        long sec = s % 60;
        String mm = (m < 10 ? "0" : "") + m;
        String ss = (sec < 10 ? "0" : "") + sec;
        return h > 0 ? h + ":" + mm + ":" + ss : mm + ":" + ss;
    }

    private static PendingIntent tapIntent(Context c, String action, int code) {
        Intent i = new Intent(c, RestTimerService.class).setAction(action).putExtra(EXTRA_WORKOUT_ID, workoutId);
        return PendingIntent.getService(c, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent openApp(Context c) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("fitnessos://open/workout"), c, AppActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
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
                .putString("detail", detail).putString("progress", progress).putLong("activeMs", activeMs)
                .putLong("at", at).putBoolean("paused", paused).putString("key", key)
                .putBoolean("doneUp", doneUp).putString("doneKey", doneKey).putString("pending", pending).apply();
        } catch (RuntimeException ignored) {
            // No storage: the card just isn't kept.
        }
    }
}
