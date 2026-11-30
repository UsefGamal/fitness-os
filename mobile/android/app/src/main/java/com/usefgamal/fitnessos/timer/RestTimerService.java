package com.usefgamal.fitnessos.timer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;

import com.usefgamal.fitnessos.AppActivity;
import com.usefgamal.fitnessos.appicon.Accent;
import com.usefgamal.fitnessos.R;

/**
 * The rest timer in the notification shade: an ongoing notification with the
 * workout's name, the next exercise, a countdown (Android draws it, so it
 * keeps going with the app closed), a progress bar, and Pause/Resume, +15s and
 * Skip buttons. On Android 16 it also asks to be a Live Update, so the
 * countdown shows as a chip in the status bar.
 *
 * When the time is up it posts a "Rest done" notification that buzzes and
 * plays the notification sound (or stays silent when sounds are off in the
 * app's settings), then stops. Running as a foreground service keeps the
 * process alive for the few minutes of a rest, and a partial wakelock held for
 * the length of the rest keeps the CPU awake, so the Handler's delayed "done"
 * fires on time with the screen locked (TL-02). The lock goes on Pause, Skip,
 * Stop, at the end, or by its timeout.
 *
 * The rest is also saved to SharedPreferences, so when a phone (Xiaomi,
 * Infinix...) kills the app mid-rest, Android's sticky restart, or the app's
 * next open (RestTimerPlugin.state), picks it up again.
 */
public class RestTimerService extends Service {
    public static final String ACTION_START = "com.usefgamal.fitnessos.timer.START";
    public static final String ACTION_ADD = "com.usefgamal.fitnessos.timer.ADD";
    public static final String ACTION_PAUSE = "com.usefgamal.fitnessos.timer.PAUSE";
    public static final String ACTION_RESUME = "com.usefgamal.fitnessos.timer.RESUME";
    public static final String ACTION_STOP = "com.usefgamal.fitnessos.timer.STOP";
    /** From "Rest done": another 30 s of rest. */
    public static final String ACTION_MORE_REST = "com.usefgamal.fitnessos.timer.MORE_REST";
    /** "Log set & rest" on Rest done: log the set it shows and start the same rest again. */
    public static final String ACTION_LOG_SET = "com.usefgamal.fitnessos.timer.LOG_SET";
    /** Rest done: change the weight of the sets still to log (EXTRA_KG_TENTHS, e.g. -25 = -2.5 kg). */
    public static final String ACTION_KG = "com.usefgamal.fitnessos.timer.KG";
    /** Rest done: "Start set" puts a set clock in the shade with "Done set". */
    public static final String ACTION_START_SET = "com.usefgamal.fitnessos.timer.START_SET";
    /** "Done set": log the set (as "Log set & rest") and start the rest after it. */
    public static final String ACTION_DONE_SET = "com.usefgamal.fitnessos.timer.DONE_SET";
    public static final String EXTRA_KG_TENTHS = "kgTenths";
    /** Change the reps of the sets still to log (EXTRA_REPS, e.g. -1). */
    public static final String ACTION_REPS = "com.usefgamal.fitnessos.timer.REPS";
    public static final String EXTRA_REPS = "reps";
    public static final String EXTRA_PHOTO = "photo";
    private static final String SET_STARTED = "setStartedAt";
    /** The weight step of the -/+ buttons, in tenths of a kg (2.5 kg, one small plate a side),
     * when the app didn't send the exercise's own step. */
    static final int KG_STEP_TENTHS = 25;
    static final int MAX_REPS = 100;
    public static final String EXTRA_ENDS_AT = "endsAt";
    public static final String EXTRA_PAUSED_LEFT = "pausedLeft";
    public static final String EXTRA_TOTAL = "total";
    public static final String EXTRA_LABEL = "label";
    public static final String EXTRA_WORKOUT = "workout";
    public static final String EXTRA_SETS = "sets";
    public static final String EXTRA_DETAIL = "detail";
    public static final String EXTRA_SECONDS = "seconds";
    public static final String EXTRA_SOUND = "sound";
    public static final String EXTRA_LOGS = "logs";
    public static final String EXTRA_LOG_REST = "logRest";
    /** Sets logged in the shade that the app hasn't added yet (a JSON array). */
    private static final String PENDING_LOGS = "pending_logs";

    // v2: the first channel was "low" importance, which many phones (Xiaomi,
    // Infinix) fold away as a silent notification with no status bar icon,
    // so the countdown looked missing. A channel's importance can't change
    // after it's made, hence the new id; the old one is deleted.
    static final String CHANNEL_RUNNING = "rest_timer_v2";
    static final String CHANNEL_RUNNING_OLD = "rest_timer";
    static final String CHANNEL_DONE = "rest_done";
    static final String CHANNEL_DONE_SILENT = "rest_done_silent";
    static final int ID_RUNNING = 9101;
    static final int ID_DONE = 9102;
    private static final String PREFS = "rest_timer";
    private static final long MAX_REST_MS = 60L * 60L * 1000L;

    /** Tells the app (RestTimerPlugin) when the shade buttons change the timer. */
    public interface Listener {
        /** pausedLeft is 0 while running. */
        void onChanged(long endsAt, long pausedLeft, String label);
        void onStopped(boolean finished);
        /** A set was logged with "Log set & rest": the app takes it with takeLogs(). */
        void onLogged();
        /** The weight or reps of the next set were changed in the shade: the set as JSON. */
        void onAdjusted(String setJson);
    }

    static volatile Listener listener;
    /** When the rest ends; 0 when there is none. Kept (stale) while paused. */
    static volatile long endsAt = 0;
    /** Time left while paused, else 0. */
    static volatile long pausedLeft = 0;
    /** The whole rest, for the progress bar (0 = unknown). */
    static volatile long totalMs = 0;
    static volatile String label = "";
    static volatile String workout = "";
    static volatile int sets = 0;
    /** The next set ("Set 3 of 4 · 60 kg × 8"); `workout` holds the workout so far. */
    static volatile String detail = "";
    /** The last rest was ended with Skip in the shade (the app reads it on return). */
    static volatile boolean skipped = false;
    static volatile boolean sound = true;
    /** What "Log set & rest" can log, in order: [{ set, detail, progress }...] as JSON (from the app). */
    static volatile String logs = "[]";
    /** The rest after a set logged from the shade, in ms. */
    static volatile long logRestMs = 0;
    /** The exercise photo (a bundled file under the web assets' exercise-db/), or "". */
    static volatile String photo = "";
    /** When "Start set" was tapped (wall clock ms); 0 when no set is going. */
    static volatile long setStartedAt = 0;
    /** The app is on screen: play the "rest done" chime directly instead of relying on the notification sound. */
    static volatile boolean foreground = false;

    static boolean active() {
        return endsAt > 0 || pausedLeft > 0;
    }

    // The shade texts in the app's language, sent from JS with each start
    // (P14-12: native text goes through i18n). English until the first start.
    private static final java.util.Map<String, String> TEXTS = new java.util.concurrent.ConcurrentHashMap<>();

    public static void setTexts(org.json.JSONObject texts) {
        if (texts == null) return;
        java.util.Iterator<String> keys = texts.keys();
        while (keys.hasNext()) {
            String k = keys.next();
            String v = texts.optString(k, null);
            if (v != null && !v.isEmpty()) TEXTS.put(k, v);
        }
    }

    static String tx(String key, String fallback) {
        String v = TEXTS.get(key);
        return v != null ? v : fallback;
    }

    private static final String DONE_NOTES = "[[660,0,0.35],[990,0.18,0.5]]";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable finish = this::finish;
    /** Moves the progress bar once a second while the rest runs. */
    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (endsAt <= 0 || pausedLeft > 0) return;
            show(false);
        }
    };
    private PowerManager.WakeLock wakeLock;
    /** Slack on the wakelock's own timeout: it outlives the rest by a little, never by much. */
    private static final long WAKE_SLACK_MS = 10_000L;

    public static void start(Context context, long endsAt, long pausedLeft, long totalMs, String label, String workout, String detail, int sets, boolean sound) {
        start(context, endsAt, pausedLeft, totalMs, label, workout, detail, sets, sound, logs, logRestMs, photo);
    }

    public static void start(Context context, long endsAt, long pausedLeft, long totalMs, String label, String workout, String detail, int sets, boolean sound,
                             String logs, long logRestMs) {
        start(context, endsAt, pausedLeft, totalMs, label, workout, detail, sets, sound, logs, logRestMs, photo);
    }

    public static void start(Context context, long endsAt, long pausedLeft, long totalMs, String label, String workout, String detail, int sets, boolean sound,
                             String logs, long logRestMs, String photo) {
        Intent i = new Intent(context, RestTimerService.class).setAction(ACTION_START)
            .putExtra(EXTRA_ENDS_AT, endsAt).putExtra(EXTRA_PAUSED_LEFT, pausedLeft).putExtra(EXTRA_TOTAL, totalMs)
            .putExtra(EXTRA_LABEL, label).putExtra(EXTRA_WORKOUT, workout).putExtra(EXTRA_DETAIL, detail).putExtra(EXTRA_SETS, sets)
            .putExtra(EXTRA_SOUND, sound).putExtra(EXTRA_LOGS, logs).putExtra(EXTRA_LOG_REST, logRestMs)
            .putExtra(EXTRA_PHOTO, safePhoto(photo));
        androidx.core.content.ContextCompat.startForegroundService(context, i);
    }

    /** Put the saved rest back in the shade (after the process was killed). */
    static void startSaved(Context context) {
        start(context, endsAt, pausedLeft, totalMs, label, workout, detail, sets, sound);
    }

    public static void send(Context context, String action) {
        if (!active() && setStartedAt == 0) return; // a set clock (Start set) can be stopped too
        context.startService(new Intent(context, RestTimerService.class).setAction(action));
    }

    public static void stop(Context context) {
        send(context, ACTION_STOP);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        long now = System.currentTimeMillis();
        if (ACTION_START.equals(action)) {
            endsAt = intent.getLongExtra(EXTRA_ENDS_AT, 0);
            pausedLeft = Math.max(0, Math.min(intent.getLongExtra(EXTRA_PAUSED_LEFT, 0), MAX_REST_MS));
            totalMs = Math.max(0, Math.min(intent.getLongExtra(EXTRA_TOTAL, 0), MAX_REST_MS));
            label = orEmpty(intent.getStringExtra(EXTRA_LABEL));
            workout = orEmpty(intent.getStringExtra(EXTRA_WORKOUT));
            detail = orEmpty(intent.getStringExtra(EXTRA_DETAIL));
            sets = intent.getIntExtra(EXTRA_SETS, 0);
            sound = intent.getBooleanExtra(EXTRA_SOUND, true);
            String l = intent.getStringExtra(EXTRA_LOGS);
            logs = l != null ? l : "[]";
            logRestMs = Math.max(0, Math.min(intent.getLongExtra(EXTRA_LOG_REST, 0), MAX_REST_MS));
            photo = safePhoto(intent.getStringExtra(EXTRA_PHOTO));
            setStartedAt = 0;
            skipped = false;
            nm().cancel(ID_DONE);
            save(this);
            show(true);
        } else if (ACTION_ADD.equals(action) && active()) {
            long add = intent.getIntExtra(EXTRA_SECONDS, 15) * 1000L;
            if (pausedLeft > 0) {
                pausedLeft = Math.min(pausedLeft + add, MAX_REST_MS);
            } else {
                endsAt = Math.min(Math.max(now, endsAt) + add, now + MAX_REST_MS);
            }
            if (pausedLeft > 0 && pausedLeft < 1000L) pausedLeft = 1000L;
            if (totalMs > 0) totalMs += add; // the bar keeps its place
            save(this);
            show(false);
            changed();
        } else if (ACTION_PAUSE.equals(action) && endsAt > 0 && pausedLeft == 0) {
            pausedLeft = Math.max(1000L, endsAt - now);
            save(this);
            show(false);
            changed();
        } else if (ACTION_RESUME.equals(action) && pausedLeft > 0) {
            endsAt = now + pausedLeft;
            pausedLeft = 0;
            save(this);
            show(false);
            changed();
        } else if (ACTION_MORE_REST.equals(action)) {
            // "+30s rest" on the Rest done notification: a short new rest.
            endsAt = now + 30_000L;
            pausedLeft = 0;
            totalMs = 30_000L;
            skipped = false;
            nm().cancel(ID_DONE);
            save(this);
            show(true);
            changed();
        } else if (ACTION_LOG_SET.equals(action) || ACTION_DONE_SET.equals(action)) {
            setStartedAt = 0;
            logFromShade(now);
        } else if (ACTION_KG.equals(action)) {
            adjust(intent.getIntExtra(EXTRA_KG_TENTHS, 0), 0);
        } else if (ACTION_REPS.equals(action)) {
            adjust(0, intent.getIntExtra(EXTRA_REPS, 0));
        } else if (ACTION_START_SET.equals(action)) {
            startSet(now);
        } else if (ACTION_STOP.equals(action)) {
            boolean fromShade = intent.getBooleanExtra("fromShade", false);
            if (fromShade) skipped = true;
            setStartedAt = 0;
            end();
            Listener ls = listener;
            if (fromShade && ls != null) ls.onStopped(false);
        } else if (action == null && !active() && restoreSet(this)) {
            // Killed mid-set: the set clock comes back.
            showSet(true);
        } else if (action == null && restore(this) && (pausedLeft > 0 || endsAt > now)) {
            // The phone killed the app mid-rest and Android restarted the
            // service: carry on with the saved rest.
            show(true);
        } else if (!active()) {
            // Restarted by the system with no timer to show.
            end();
        }
        // Sticky: if the phone kills the process mid-rest, Android starts the
        // service again and the saved rest comes back (above).
        return START_STICKY;
    }

    /**
     * "Log set & rest": queue the set Rest done showed for the app (it adds
     * it with takeLogs, now if it is running, else when it next opens), then
     * start the rest before the next one with that set's lines.
     */
    private void logFromShade(long now) {
        if (!active()) restoreLast(this); // a new process after Rest done: the lines are on disk
        org.json.JSONArray chain = parse(logs);
        nm().cancel(ID_DONE);
        org.json.JSONObject head = chain.optJSONObject(0);
        if (head == null || head.optJSONObject("set") == null) {
            if (!active()) {
                startForegroundWith(placeholder()); // started as a foreground service: must post, then go
                end();
            }
            return;
        }
        addPending(this, head.optJSONObject("set").toString());
        chain.remove(0);
        logs = chain.toString();
        org.json.JSONObject next = chain.optJSONObject(0);
        if (next != null && logRestMs > 0) {
            // The rest before the next set, with that set's lines.
            detail = next.optString("detail", "");
            String prog = next.optString("progress", "");
            if (!prog.isEmpty()) workout = prog;
            endsAt = now + logRestMs;
            pausedLeft = 0;
            totalMs = logRestMs;
            skipped = false;
            save(this);
            show(true);
            changed();
        } else {
            // The last set of this lift: logged, and the app shows what's next.
            if (!active()) startForegroundWith(placeholder());
            end();
        }
        Listener ls = listener;
        if (ls != null) ls.onLogged();
    }

    /**
     * The -/+ weight and reps buttons (rest running, Rest done, set going):
     * every set still to log moves by `tenths` (tenths of a kg, never below
     * 0) and `reps` (1 to MAX_REPS), and its line is rewritten ("Set 2 of 3 ·
     * 62.5 kg × 8"). The card is posted again quietly and the app is told,
     * so the workout screen shows the same numbers.
     */
    private void adjust(int tenths, int reps) {
        // A new process: a set clock that was going comes back, else the last card's sets.
        if (!active() && setStartedAt == 0 && !restoreSet(this)) restoreLast(this);
        org.json.JSONArray chain = parse(logs);
        org.json.JSONObject head = chain.optJSONObject(0);
        if (head == null || head.optJSONObject("set") == null || head.optBoolean("timed", false) || (tenths == 0 && reps == 0)) {
            if (head != null) refreshCard();
            else if (!active() && setStartedAt == 0) stopSelf();
            return;
        }
        try {
            for (int i = 0; i < chain.length(); i++) {
                org.json.JSONObject e = chain.optJSONObject(i);
                org.json.JSONObject set = e == null ? null : e.optJSONObject("set");
                if (set == null || e.optBoolean("timed", false)) continue;
                double kg = Math.round(Math.max(0, Math.min(1000, set.optDouble("kg", 0) + tenths / 10.0)) * 100) / 100.0;
                int r = Math.max(1, Math.min(MAX_REPS, set.optInt("r", 1) + reps));
                set.put("kg", kg);
                set.put("r", r);
                String h = e.optString("head", "");
                if (!h.isEmpty()) e.put("detail", kg > 0 ? h + " · " + kgText(kg) + " kg × " + r : h + " · " + r + " reps");
            }
        } catch (org.json.JSONException ignored) {
            // A key we just read: can't happen.
        }
        logs = chain.toString();
        org.json.JSONObject first = chain.optJSONObject(0);
        if (first != null && !first.optString("detail", "").isEmpty()) detail = first.optString("detail", "");
        save(this);
        refreshCard();
        Listener ls = listener;
        if (ls != null && first != null && first.optJSONObject("set") != null) ls.onAdjusted(first.optJSONObject("set").toString());
    }

    /** Post the card that is showing again, with the new numbers. */
    private void refreshCard() {
        if (setStartedAt > 0) {
            showSet(false);
        } else if (active()) {
            show(false);
        } else {
            postDone(false, true);
            stopSelf(); // only the card changed: nothing to keep running for
        }
    }

    /** "62.5", "60": the weight without trailing zeros. */
    static String kgText(double kg) {
        if (kg == Math.floor(kg)) return String.valueOf((long) kg);
        String s = String.format(java.util.Locale.US, "%.2f", kg);
        while (s.endsWith("0")) s = s.substring(0, s.length() - 1);
        return s;
    }

    /** "Start set" on Rest done: a set clock in the shade until "Done set". */
    private void startSet(long now) {
        if (!active()) restoreLast(this);
        nm().cancel(ID_DONE);
        if (parse(logs).optJSONObject(0) == null) {
            startForegroundWith(placeholder()); // nothing to log: just close
            end();
            return;
        }
        handler.removeCallbacks(finish);
        handler.removeCallbacks(tick);
        releaseAwake();
        endsAt = 0;
        pausedLeft = 0;
        setStartedAt = now;
        save(this);
        showSet(true);
    }

    /** The set going: a clock counting up, the set, the photo, and Done set / Open workout. */
    private void showSet(boolean first) {
        ensureChannels();
        String title = label.isEmpty() ? tx("setGoing", "Set going") : label;
        String sub = detail.isEmpty() ? tx("setGoing", "Set going") : detail;
        long since = Math.max(0, System.currentTimeMillis() - setStartedAt);
        RemoteViews small = new RemoteViews(getPackageName(), R.layout.notif_set);
        RemoteViews big = new RemoteViews(getPackageName(), R.layout.notif_set_big);
        Accent a = Accent.of(this);
        for (RemoteViews v : new RemoteViews[] {small, big}) {
            v.setTextColor(R.id.s_clock, a.text);
            v.setChronometer(R.id.s_clock, SystemClock.elapsedRealtime() - since, null, true);
            v.setTextViewText(R.id.s_title, title);
            v.setTextViewText(R.id.s_detail, sub);
        }
        setPhoto(big, R.id.s_photo);
        big.setTextViewText(R.id.s_progress, workout);
        big.setViewVisibility(R.id.s_progress, workout.isEmpty() ? View.GONE : View.VISIBLE);
        adjustRows(big, 20);
        big.setTextViewText(R.id.s_open, tx("openWorkout", "Open workout"));
        big.setTextViewText(R.id.s_done, tx("doneSet", "Done set"));
        paint(big, R.id.s_done, a);
        big.setOnClickPendingIntent(R.id.s_open, openApp());
        big.setOnClickPendingIntent(R.id.s_done, self(ACTION_DONE_SET, 9).let());
        Notification n = new NotificationCompat.Builder(this, CHANNEL_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(Color.parseColor("#1c1c1e"))
            .setColorized(true)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(small)
            .setCustomBigContentView(big)
            .setContentTitle(title)
            .setContentText(sub)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(openApp())
            .build();
        if (first) startForegroundWith(n);
        else nm().notify(ID_RUNNING, n);
    }

    /**
     * The weight row ("−2.5 · 60 kg · +2.5") and the reps row ("−1 · 8 reps ·
     * +1") for the next set to log. Both hide for a timed hold or when there
     * is no set to log; the weight row also hides for a set with no weight
     * (bodyweight). The views are notif_adjust.xml's; request codes are
     * codeBase to codeBase + 3. True when the row shows.
     */
    private boolean adjustRows(RemoteViews v, int codeBase) {
        int[] ids = {R.id.a_kg_row, R.id.a_kg_less, R.id.a_kg, R.id.a_kg_more, R.id.a_reps_row, R.id.a_reps_less, R.id.a_reps, R.id.a_reps_more};
        org.json.JSONObject head = parse(logs).optJSONObject(0);
        org.json.JSONObject set = head == null ? null : head.optJSONObject("set");
        boolean can = set != null && !head.optBoolean("timed", false) && set.optInt("r", 0) > 0;
        double kg = set == null ? 0 : set.optDouble("kg", 0);
        boolean showKg = can && kg > 0;
        v.setViewVisibility(R.id.a_row, can ? View.VISIBLE : View.GONE);
        v.setViewVisibility(ids[0], showKg ? View.VISIBLE : View.GONE);
        if (!can) return false;
        if (showKg) {
            double stepKg = head.optDouble("step", KG_STEP_TENTHS / 10.0);
            int tenths = (int) Math.round(Math.max(0.5, Math.min(10, stepKg)) * 10);
            String step = kgText(tenths / 10.0);
            v.setTextViewText(ids[1], "−" + step);
            v.setTextViewText(ids[3], "+" + step);
            v.setContentDescription(ids[1], tx("kgLess", "Less weight") + " " + step + " kg");
            v.setContentDescription(ids[3], tx("kgMore", "More weight") + " " + step + " kg");
            v.setTextViewText(ids[2], kgText(kg) + " kg");
            v.setOnClickPendingIntent(ids[1], self(ACTION_KG, codeBase).putExtra(EXTRA_KG_TENTHS, -tenths).let());
            v.setOnClickPendingIntent(ids[3], self(ACTION_KG, codeBase + 1).putExtra(EXTRA_KG_TENTHS, tenths).let());
        }
        int r = set.optInt("r", 0);
        v.setTextViewText(ids[5], "−1");
        v.setTextViewText(ids[7], "+1");
        v.setContentDescription(ids[5], tx("repsLess", "One rep less"));
        v.setContentDescription(ids[7], tx("repsMore", "One rep more"));
        v.setTextViewText(ids[6], r + " " + (r == 1 ? tx("rep", "rep") : tx("repsWord", "reps")));
        v.setOnClickPendingIntent(ids[5], self(ACTION_REPS, codeBase + 2).putExtra(EXTRA_REPS, -1).let());
        v.setOnClickPendingIntent(ids[7], self(ACTION_REPS, codeBase + 3).putExtra(EXTRA_REPS, 1).let());
        return true;
    }

    /** The exercise photo, if it was sent and is in the app's files. */
    private void setPhoto(RemoteViews v, int id) {
        android.graphics.Bitmap b = photoBitmap(this, photo);
        if (b != null) v.setImageViewBitmap(id, b);
        v.setViewVisibility(id, b != null ? View.VISIBLE : View.GONE);
    }

    private static String cachedPath = "";
    private static android.graphics.Bitmap cachedBitmap;

    /** A small copy (about 320 px wide) of a bundled exercise photo, or null. */
    static synchronized android.graphics.Bitmap photoBitmap(Context c, String path) {
        if (path == null || path.isEmpty()) return null;
        if (path.equals(cachedPath)) return cachedBitmap;
        android.graphics.Bitmap out = null;
        try {
            android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            try (java.io.InputStream in = c.getAssets().open("public/" + path)) {
                android.graphics.BitmapFactory.decodeStream(in, null, o);
            }
            int sample = 1;
            while (o.outWidth / (sample * 2) >= 320) sample *= 2;
            o = new android.graphics.BitmapFactory.Options();
            o.inSampleSize = sample;
            try (java.io.InputStream in = c.getAssets().open("public/" + path)) {
                out = android.graphics.BitmapFactory.decodeStream(in, null, o);
            }
        } catch (java.io.IOException | RuntimeException e) {
            out = null; // not bundled (photos missing in this build): no picture
        }
        cachedPath = path;
        cachedBitmap = out;
        return out;
    }

    /** Only a bundled photo under exercise-db/, never a web address or a path going up. */
    static String safePhoto(String p) {
        if (p == null || p.length() > 200 || p.contains("..") || p.contains("//")) return "";
        return p.matches("exercise-db/[A-Za-z0-9_\\-./]+\\.(?i)(jpe?g|png|webp)") ? p : "";
    }

    private static org.json.JSONArray parse(String json) {
        try {
            return new org.json.JSONArray(json == null || json.isEmpty() ? "[]" : json);
        } catch (org.json.JSONException e) {
            return new org.json.JSONArray();
        }
    }

    private static synchronized void addPending(Context c, String set) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            org.json.JSONArray a = parse(p.getString(PENDING_LOGS, "[]"));
            if (a.length() < 50) a.put(set);
            p.edit().putString(PENDING_LOGS, a.toString()).commit();
        } catch (RuntimeException ignored) {
            // No storage: the set isn't kept, and the app shows it wasn't logged.
        }
    }

    /** The sets logged in the shade since the last call, as JSON strings, and forget them. */
    static synchronized java.util.List<String> takePending(Context c) {
        java.util.List<String> out = new java.util.ArrayList<>();
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            org.json.JSONArray a = parse(p.getString(PENDING_LOGS, "[]"));
            for (int i = 0; i < a.length(); i++) out.add(a.optString(i, ""));
            if (a.length() > 0) p.edit().remove(PENDING_LOGS).commit();
        } catch (RuntimeException ignored) {
            // No storage: nothing was kept.
        }
        return out;
    }

    private static String orEmpty(String s) {
        return s != null ? s : "";
    }

    private void changed() {
        Listener ls = listener;
        if (ls != null) ls.onChanged(endsAt, pausedLeft, label);
    }

    private static String clock(long ms) {
        long s = Math.max(0, (ms + 999) / 1000);
        return (s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60);
    }

    private void show(boolean first) {
        ensureChannels();
        long now = System.currentTimeMillis();
        boolean paused = pausedLeft > 0;
        long left = paused ? pausedLeft : endsAt - now;
        if (left <= 0) {
            if (first) startForegroundWith(placeholder()); // a foreground start must post a notification
            finish();
            return;
        }
        String rest = paused ? tx("paused", "Paused") : tx("rest", "Rest");
        String title = label.isEmpty() ? rest : tx("next", "Next: {label}").replace("{label}", label);
        String sub = !detail.isEmpty() ? detail : (paused ? rest : tx("restTimer", "Rest timer"));
        long whole = Math.max(totalMs, left);
        int max = (int) Math.max(1, Math.min(Integer.MAX_VALUE, (whole + 999) / 1000));
        int leftS = (int) Math.max(0, Math.min(max, (left + 999) / 1000));

        // Our own dark layout: a big countdown, the next exercise and set, a
        // bar that drains, and -15s / Pause / +15s / Skip (Yusuf, 9 Nov: the
        // system look was too plain). The colour fills the card because the
        // notification belongs to a foreground service (setColorized).
        RemoteViews small = new RemoteViews(getPackageName(), R.layout.notif_timer);
        RemoteViews big = new RemoteViews(getPackageName(), R.layout.notif_timer_big);
        Accent a = Accent.of(this);
        for (RemoteViews v : new RemoteViews[] {small, big}) {
            v.setTextColor(R.id.n_clock, a.text);
            if (paused) {
                v.setViewVisibility(R.id.n_clock, View.GONE);
                v.setViewVisibility(R.id.n_clock_paused, View.VISIBLE);
                v.setTextViewText(R.id.n_clock_paused, clock(left));
            } else {
                v.setViewVisibility(R.id.n_clock, View.VISIBLE);
                v.setViewVisibility(R.id.n_clock_paused, View.GONE);
                v.setChronometer(R.id.n_clock, SystemClock.elapsedRealtime() + left, null, true);
                if (Build.VERSION.SDK_INT >= 24) v.setChronometerCountDown(R.id.n_clock, true);
            }
            v.setTextViewText(R.id.n_title, title);
            v.setTextViewText(R.id.n_detail, sub);
        }
        big.setProgressBar(R.id.n_bar, max, leftS, false);
        if (Build.VERSION.SDK_INT >= 31) big.setColorStateList(R.id.n_bar, "setProgressTintList", ColorStateList.valueOf(a.text));
        paint(big, R.id.n_pause, a);
        String prog = workout.isEmpty() ? "" : workout;
        big.setTextViewText(R.id.n_progress, prog);
        big.setViewVisibility(R.id.n_progress, prog.isEmpty() ? View.GONE : View.VISIBLE);
        // Another set of the same lift: its weight and reps can be changed
        // while resting, in place of the photo (the card has no room for both).
        if (adjustRows(big, 30)) big.setViewVisibility(R.id.n_photo, View.GONE);
        else setPhoto(big, R.id.n_photo);
        big.setTextViewText(R.id.n_pause, paused ? tx("resume", "Resume") : tx("pause", "Pause"));
        big.setTextViewText(R.id.n_skip, tx("skip", "Skip"));
        big.setOnClickPendingIntent(R.id.n_less, self(ACTION_ADD, 4).putExtra(EXTRA_SECONDS, -15).let());
        big.setOnClickPendingIntent(R.id.n_pause, self(paused ? ACTION_RESUME : ACTION_PAUSE, 3).let());
        big.setOnClickPendingIntent(R.id.n_more, self(ACTION_ADD, 1).putExtra(EXTRA_SECONDS, 15).let());
        big.setOnClickPendingIntent(R.id.n_skip, self(ACTION_STOP, 2).putExtra("fromShade", true).let());

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(Color.parseColor("#1c1c1e"))
            .setColorized(true)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(small)
            .setCustomBigContentView(big)
            .setContentTitle(title)
            .setContentText(sub)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(openApp());
        Notification n = b.build();
        if (first) startForegroundWith(n);
        else nm().notify(ID_RUNNING, n);

        handler.removeCallbacks(finish);
        handler.removeCallbacks(tick);
        if (paused) {
            releaseAwake(); // nothing to wake for while paused
            return;
        }
        holdAwake(left + WAKE_SLACK_MS);
        handler.postDelayed(finish, left);
        handler.postDelayed(tick, Math.min(1000L, left));
    }

    /** A main button in the chosen palette's fill (ICON-1, appicon/Accent). */
    private static void paint(RemoteViews v, int id, Accent a) {
        v.setInt(id, "setBackgroundResource", a.buttonRes);
        v.setTextColor(id, a.onFill);
    }

    private Notification placeholder() {
        return new NotificationCompat.Builder(this, CHANNEL_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(Accent.of(this).fill)
            .setContentTitle(tx("rest", "Rest"))
            .setSilent(true)
            .build();
    }

    private void startForegroundWith(Notification n) {
        int type = Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
        ServiceCompat.startForeground(this, ID_RUNNING, n, type);
    }

    /** (Re)take the partial wakelock for `ms`. The timeout means it can never be left held. */
    private void holdAwake(long ms) {
        try {
            if (wakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm == null) return;
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "fitnessos:rest");
                wakeLock.setReferenceCounted(false);
            }
            wakeLock.acquire(ms);
        } catch (RuntimeException ignored) {
            // No lock: the timer still runs, the buzz may just come late.
        }
    }

    private void releaseAwake() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        } catch (RuntimeException ignored) {
            // Already released by its timeout.
        }
    }

    private void finish() {
        boolean chime = sound && foreground;
        if (chime) {
            try {
                TonePlayer.play(this, new org.json.JSONArray(DONE_NOTES), 0.9, false);
            } catch (org.json.JSONException ignored) {
                // Fixed notes: can't happen.
            }
        }
        postDone(!chime, false);
        end();
        Listener ls = listener;
        if (ls != null) ls.onStopped(true);
    }

    /**
     * The "Rest done" card: GO, the set, the photo, the weight -/+ and Start
     * set (or Open workout when there is nothing to log). `loud` uses the
     * channel with the notification sound (off when the app chimed itself);
     * `again` posts it again without any sound or buzz (a weight change).
     */
    private void postDone(boolean loud, boolean again) {
        ensureChannels();
        String doneTitle = label.isEmpty() ? tx("done", "Rest done") : label;
        String doneSub = !detail.isEmpty() ? detail : (label.isEmpty() ? tx("nextSet", "Time for your next set") : tx("done", "Rest done"));
        RemoteViews dSmall = new RemoteViews(getPackageName(), R.layout.notif_done);
        RemoteViews dBig = new RemoteViews(getPackageName(), R.layout.notif_done_big);
        Accent a = Accent.of(this);
        for (RemoteViews v : new RemoteViews[] {dSmall, dBig}) {
            v.setTextColor(R.id.d_go, a.text);
            v.setTextViewText(R.id.d_go, tx("go", "GO"));
            v.setTextViewText(R.id.d_title, doneTitle);
            v.setTextViewText(R.id.d_detail, doneSub);
        }
        dBig.setTextViewText(R.id.d_progress, workout);
        dBig.setViewVisibility(R.id.d_progress, workout.isEmpty() ? View.GONE : View.VISIBLE);
        dBig.setTextViewText(R.id.d_more, tx("moreRest", "+30s rest"));
        dBig.setTextViewText(R.id.d_open, tx("openWorkout", "Open workout"));
        dBig.setOnClickPendingIntent(R.id.d_more, self(ACTION_MORE_REST, 5).let());
        dBig.setOnClickPendingIntent(R.id.d_open, openApp());
        setPhoto(dBig, R.id.d_photo);
        // Start set (then Done set logs it) when the app sent the set to log;
        // the card itself still opens the workout.
        boolean canLog = parse(logs).optJSONObject(0) != null;
        dBig.setViewVisibility(R.id.d_log, canLog ? View.VISIBLE : View.GONE);
        dBig.setViewVisibility(R.id.d_open, canLog ? View.GONE : View.VISIBLE);
        dBig.setTextViewText(R.id.d_log, tx("startSet", "Start set"));
        paint(dBig, R.id.d_log, a);
        paint(dBig, R.id.d_open, a);
        dBig.setOnClickPendingIntent(R.id.d_log, self(ACTION_START_SET, 6).let());
        adjustRows(dBig, 40);
        Notification done = new NotificationCompat.Builder(this, sound && loud ? CHANNEL_DONE : CHANNEL_DONE_SILENT)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(Accent.of(this).fill)
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(dSmall)
            .setCustomBigContentView(dBig)
            .setCustomHeadsUpContentView(dSmall)
            .setContentTitle(tx("done", "Rest done") + " · " + doneTitle)
            .setContentText(doneSub)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVibrate(new long[] {0, 300, 150, 300})
            .setAutoCancel(true)
            .setTimeoutAfter(5 * 60 * 1000L)
            .setOnlyAlertOnce(again)
            .setSilent(again)
            .setContentIntent(openApp())
            .build();
        nm().notify(ID_DONE, done);
    }

    private void end() {
        handler.removeCallbacks(finish);
        handler.removeCallbacks(tick);
        releaseAwake();
        endsAt = 0;
        pausedLeft = 0;
        save(this);
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        nm().cancel(ID_RUNNING);
        stopSelf();
    }

    /** Keep the rest on disk, so it survives the process being killed (endsAt 0 = none). */
    static void save(Context c) {
        try {
            c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putLong(EXTRA_ENDS_AT, endsAt).putLong(EXTRA_PAUSED_LEFT, pausedLeft).putLong(EXTRA_TOTAL, totalMs)
                .putString(EXTRA_LABEL, label).putString(EXTRA_WORKOUT, workout).putString(EXTRA_DETAIL, detail).putInt(EXTRA_SETS, sets)
                .putBoolean(EXTRA_SOUND, sound).putString(EXTRA_LOGS, logs).putLong(EXTRA_LOG_REST, logRestMs)
                .putString(EXTRA_PHOTO, photo).putLong(SET_STARTED, setStartedAt).apply();
        } catch (RuntimeException ignored) {
            // No storage: the rest just isn't kept.
        }
    }

    /** Load the saved rest when nothing is in memory (a new process). True if one is on. */
    static boolean restore(Context c) {
        if (active()) return true;
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            long now = System.currentTimeMillis();
            long savedEnds = p.getLong(EXTRA_ENDS_AT, 0);
            long savedPaused = p.getLong(EXTRA_PAUSED_LEFT, 0);
            if (savedPaused <= 0 && savedEnds <= now) return false;
            if (savedEnds > now + MAX_REST_MS) return false;
            endsAt = savedEnds;
            pausedLeft = Math.min(Math.max(0, savedPaused), MAX_REST_MS);
            totalMs = Math.min(Math.max(0, p.getLong(EXTRA_TOTAL, 0)), MAX_REST_MS);
            label = orEmpty(p.getString(EXTRA_LABEL, ""));
            workout = orEmpty(p.getString(EXTRA_WORKOUT, ""));
            detail = orEmpty(p.getString(EXTRA_DETAIL, ""));
            sets = p.getInt(EXTRA_SETS, 0);
            sound = p.getBoolean(EXTRA_SOUND, true);
            logs = orEmpty(p.getString(EXTRA_LOGS, "[]"));
            logRestMs = Math.min(Math.max(0, p.getLong(EXTRA_LOG_REST, 0)), MAX_REST_MS);
            photo = safePhoto(p.getString(EXTRA_PHOTO, ""));
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    /** The last rest's lines and sets to log, even though it has ended (for "Log set & rest" in a new process). */
    static void restoreLast(Context c) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            totalMs = Math.min(Math.max(0, p.getLong(EXTRA_TOTAL, 0)), MAX_REST_MS);
            label = orEmpty(p.getString(EXTRA_LABEL, ""));
            workout = orEmpty(p.getString(EXTRA_WORKOUT, ""));
            detail = orEmpty(p.getString(EXTRA_DETAIL, ""));
            sets = p.getInt(EXTRA_SETS, 0);
            sound = p.getBoolean(EXTRA_SOUND, true);
            logs = orEmpty(p.getString(EXTRA_LOGS, "[]"));
            logRestMs = Math.min(Math.max(0, p.getLong(EXTRA_LOG_REST, 0)), MAX_REST_MS);
            photo = safePhoto(p.getString(EXTRA_PHOTO, ""));
        } catch (RuntimeException ignored) {
            // No storage: nothing to log.
        }
    }

    /** A set clock that was going when the process died (at most 30 min ago). True if one is back. */
    static boolean restoreSet(Context c) {
        try {
            long at = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(SET_STARTED, 0);
            long now = System.currentTimeMillis();
            if (at <= 0 || at > now || now - at > 30 * 60 * 1000L) return false;
            restoreLast(c);
            setStartedAt = at;
            return parse(logs).optJSONObject(0) != null;
        } catch (RuntimeException e) {
            return false;
        }
    }

    /** Can the countdown show? False when the app's notifications or the rest timer channel are off. */
    static boolean canShow(Context c) {
        if (!NotificationManagerCompat.from(c).areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
            NotificationChannel ch = nm != null ? nm.getNotificationChannel(CHANNEL_RUNNING) : null;
            if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }

    private void ensureChannels() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager m = nm();
        if (m.getNotificationChannel(CHANNEL_RUNNING_OLD) != null) m.deleteNotificationChannel(CHANNEL_RUNNING_OLD);
        if (m.getNotificationChannel(CHANNEL_RUNNING) == null) {
            // Default importance so it sits with the other notifications and
            // shows its icon in the status bar, but with no sound or buzz:
            // the countdown itself is silent, only "Rest done" alerts.
            NotificationChannel c = new NotificationChannel(CHANNEL_RUNNING, tx("restTimer", "Rest timer"), NotificationManager.IMPORTANCE_DEFAULT);
            c.setDescription("The countdown between sets");
            c.setShowBadge(false);
            c.setSound(null, null);
            c.enableVibration(false);
            c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            m.createNotificationChannel(c);
        }
        if (m.getNotificationChannel(CHANNEL_DONE) == null) {
            NotificationChannel c = new NotificationChannel(CHANNEL_DONE, tx("done", "Rest done"), NotificationManager.IMPORTANCE_HIGH);
            c.setDescription("Buzzes when a rest is over");
            c.enableVibration(true);
            c.setVibrationPattern(new long[] {0, 300, 150, 300});
            m.createNotificationChannel(c);
        }
        if (m.getNotificationChannel(CHANNEL_DONE_SILENT) == null) {
            NotificationChannel c = new NotificationChannel(CHANNEL_DONE_SILENT, "Rest done (no sound)", NotificationManager.IMPORTANCE_HIGH);
            c.setDescription("Buzzes when a rest is over, used when sounds are off in the app");
            c.enableVibration(true);
            c.setVibrationPattern(new long[] {0, 300, 150, 300});
            c.setSound(null, null);
            m.createNotificationChannel(c);
        }
    }

    private PendingIntentBuilder self(String action, int code) {
        return new PendingIntentBuilder(new Intent(this, RestTimerService.class).setAction(action), code);
    }

    /** Tiny helper so extras can be chained before the PendingIntent is made. */
    private class PendingIntentBuilder {
        private final Intent intent;
        private final int code;

        PendingIntentBuilder(Intent intent, int code) {
            this.intent = intent;
            this.code = code;
        }

        PendingIntentBuilder putExtra(String k, int v) {
            intent.putExtra(k, v);
            return this;
        }

        PendingIntentBuilder putExtra(String k, boolean v) {
            intent.putExtra(k, v);
            return this;
        }

        PendingIntent let() {
            return PendingIntent.getService(RestTimerService.this, code, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        }
    }

    private PendingIntent openApp() {
        // Straight to the workout (the app's fitnessos://open/<route> link).
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("fitnessos://open/workout"), this, AppActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private NotificationManager nm() {
        return (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(finish);
        handler.removeCallbacks(tick);
        releaseAwake();
        super.onDestroy();
    }
}
