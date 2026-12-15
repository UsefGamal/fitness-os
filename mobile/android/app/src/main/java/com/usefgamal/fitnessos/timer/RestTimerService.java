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
 * Skip buttons. On Android 16+ it is a Live Update instead (liveRest): the
 * phone's own card style, a countdown chip in the status bar, and Samsung's
 * Now Bar on the lock screen.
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
    /** Rest done: "Start set" puts a set clock in the shade with "Done set". */
    public static final String ACTION_START_SET = "com.usefgamal.fitnessos.timer.START_SET";
    /** "Done set": log the set (as "Log set & rest") and start the rest after it. */
    public static final String ACTION_DONE_SET = "com.usefgamal.fitnessos.timer.DONE_SET";
    public static final String EXTRA_PHOTO = "photo";
    private static final String SET_STARTED = "setStartedAt";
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
        /** Pause or Resume was tapped on the workout card: the app takes it with takeCardAction(). */
        void onCard();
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
    /** How often the progress bar moves. The clock counts down by itself
     * (Chronometer); each tick re-posts the whole card with its photo, so
     * every 5 s rather than every second spares battery on small phones
     * (red-team F3). */
    static final long TICK_MS = 5000L;
    /** Moves the progress bar every TICK_MS while the rest runs. */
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
            WorkoutCard.hide(this);
            save(this);
            show(true);
        } else if (ACTION_ADD.equals(action) && active()) {
            long add = intent.getIntExtra(EXTRA_SECONDS, 15) * 1000L;
            // -15 sec never ends the rest by itself: at least 1 s stays.
            if (pausedLeft > 0) {
                pausedLeft = Math.max(1000L, Math.min(pausedLeft + add, MAX_REST_MS));
            } else {
                endsAt = Math.max(now + 1000L, Math.min(Math.max(now, endsAt) + add, now + MAX_REST_MS));
            }
            if (totalMs > 0) totalMs = Math.max(totalMs + add, pausedLeft > 0 ? pausedLeft : endsAt - now); // the bar keeps its place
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
            WorkoutCard.hide(this);
            save(this);
            show(true);
            changed();
        } else if (ACTION_LOG_SET.equals(action) || ACTION_DONE_SET.equals(action)) {
            setStartedAt = 0;
            logFromShade(now);
        } else if (WorkoutCard.ACTION_PAUSE.equals(action) || WorkoutCard.ACTION_RESUME.equals(action)) {
            // Pause or Resume on the workout card: the card changes now, the
            // app applies it to the workout (now if it runs, else on return).
            boolean tapped = WorkoutCard.tap(this, WorkoutCard.ACTION_PAUSE.equals(action), intent.getLongExtra(WorkoutCard.EXTRA_WORKOUT_ID, 0));
            Listener ls = listener;
            if (tapped && ls != null) ls.onCard();
            if (!active() && setStartedAt == 0) stopSelf(startId);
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
            // Killed mid-set: the set clock comes back (not the workout card).
            WorkoutCard.hide(this);
            showSet(true);
        } else if (action == null && restore(this) && (pausedLeft > 0 || endsAt > now)) {
            // The phone killed the app mid-rest and Android restarted the
            // service: carry on with the saved rest (not the workout card).
            WorkoutCard.hide(this);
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
        WorkoutCard.hide(this);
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
            WorkoutCard.hide(this); // again now the rest is on: a card sent meanwhile goes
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

    /** "Start set" on Rest done: a set clock in the shade until "Done set". */
    private void startSet(long now) {
        if (!active()) restoreLast(this);
        WorkoutCard.hide(this);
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
        WorkoutCard.hide(this); // again now the set clock is on
        showSet(true);
    }

    /** The set going: a clock counting up, the set, the photo, and Done set / Open workout. */
    private void showSet(boolean first) {
        ensureChannels();
        String title = label.isEmpty() ? tx("setGoing", "Set going") : label;
        String sub = detail.isEmpty() ? tx("setGoing", "Set going") : detail;
        long since = Math.max(0, System.currentTimeMillis() - setStartedAt);
        if (useLiveUpdate(Build.VERSION.SDK_INT)) {
            // Android 16+: the set clock as a Live Update, counting up in the
            // status bar chip. Not run on a phone.
            NotificationCompat.Builder lb = new NotificationCompat.Builder(this, CHANNEL_RUNNING)
                .setSmallIcon(R.drawable.ic_stat_bolt)
                .setColor(Accent.of(this).fill)
                .setContentTitle(title)
                .setContentText(sub)
                .setSubText(workout.isEmpty() ? null : workout)
                .setWhen(System.currentTimeMillis() - since)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setOngoing(true)
                .setRequestPromotedOngoing(true)
            .addExtras(samsungLive())
                .addExtras(samsungLive())
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
                .setContentIntent(openApp())
                .addAction(0, tx("doneSet", "Done set"), self(ACTION_DONE_SET, 9).let())
                .addAction(0, tx("openWorkout", "Open workout"), openApp());
            android.graphics.Bitmap pic = photoBitmap(this, photo);
            if (pic != null) lb.setLargeIcon(pic);
            Notification ln = lb.build();
            if (first) startForegroundWith(ln);
            else nm().notify(ID_RUNNING, ln);
            return;
        }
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
        if (first) {
            if (!startForegroundWith(n)) return;
        } else nm().notify(ID_RUNNING, n);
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

    static String clock(long ms) {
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
        // One pause for the workout and its rest (30 Nov redesign): paused
        // here means the whole workout is paused.
        String state = paused ? tx("workoutPaused", "Workout paused") : tx("resting", "Resting");
        String title = label.isEmpty() ? tx("restTimer", "Rest timer") : tx("next", "Next: {label}").replace("{label}", label);
        String sub = detail;
        long whole = Math.max(totalMs, left);
        int max = (int) Math.max(1, Math.min(Integer.MAX_VALUE, (whole + 999) / 1000));
        int leftS = (int) Math.max(0, Math.min(max, (left + 999) / 1000));

        // Android 16+: a Live Update in the phone's own style (status bar
        // countdown chip, top of the shade, Samsung's Now Bar on the lock
        // screen). Older phones keep our dark card (custom views can't be
        // promoted to a Live Update).
        Notification n = useLiveUpdate(Build.VERSION.SDK_INT)
            ? liveRest(title, sub, state, paused, left, max, leftS)
            : customRest(title, sub, state, paused, left, max, leftS);
        if (first) {
            if (!startForegroundWith(n)) return;
        } else nm().notify(ID_RUNNING, n);

        handler.removeCallbacks(finish);
        handler.removeCallbacks(tick);
        if (paused) {
            releaseAwake(); // nothing to wake for while paused
            return;
        }
        holdAwake(left + WAKE_SLACK_MS);
        handler.postDelayed(finish, left);
        handler.postDelayed(tick, Math.min(TICK_MS, left));
    }

    /** Android 16 promotes ongoing notifications that use a standard style to Live Updates. */
    static boolean useLiveUpdate(int sdk) {
        return sdk >= 36;
    }

    /** Samsung's One UI has its own live-notification pipeline, older than
     * Android's Live Updates, that ignores a plain promoted notification from
     * an app not on Samsung's list. This one extra asks One UI to treat it as
     * an Android Live Update (status bar chip, Now Bar). Leave
     * "android.ongoingActivityNoti.style" unset: any style sends it down
     * Samsung's private lane instead. Other phones ignore the key. */
    static final String SAMSUNG_LIVE_KEY = "android.ongoingActivityNoti.automation";

    static android.os.Bundle samsungLive() {
        android.os.Bundle b = new android.os.Bundle();
        b.putBoolean(SAMSUNG_LIVE_KEY, true);
        return b;
    }

    /** Seconds of the rest already gone: the Live Update's bar fills with it. */
    static int restGone(int max, int leftS) {
        return Math.max(0, Math.min(max, max - leftS));
    }

    /** The rest as an Android 16 Live Update: title, set line, a bar that
     * fills as the rest goes, a countdown chip in the status bar (Android
     * draws it), and +15 sec / Pause / Skip rest. Not colorized and no custom
     * views, or Android won't promote it. Not run on a phone. */
    private Notification liveRest(String title, String sub, String state, boolean paused, long left, int max, int leftS) {
        Accent a = Accent.of(this);
        NotificationCompat.ProgressStyle style = new NotificationCompat.ProgressStyle()
            .setStyledByProgress(true)
            .setProgressSegments(java.util.Collections.singletonList(
                new NotificationCompat.ProgressStyle.Segment(max).setColor(a.fill)))
            .setProgress(restGone(max, leftS));
        String head = workout.isEmpty() ? state : state + " · " + workout;
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(a.fill)
            .setStyle(style)
            .setContentTitle(title)
            .setContentText(sub)
            .setSubText(head)
            .setOngoing(true)
            .setRequestPromotedOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(openApp());
        if (paused) {
            // The chip can't count while paused: it shows the frozen time.
            b.setShowWhen(false).setShortCriticalText(clock(left));
        } else {
            b.setWhen(System.currentTimeMillis() + left)
                .setShowWhen(true)
                .setUsesChronometer(true)
                .setChronometerCountDown(true);
        }
        android.graphics.Bitmap pic = photo.isEmpty() ? null : photoBitmap(this, photo);
        if (pic != null) b.setLargeIcon(pic);
        b.addAction(0, tx("plus15", "+15 sec"), self(ACTION_ADD, 1).putExtra(EXTRA_SECONDS, 15).let());
        b.addAction(0, paused ? tx("resume", "Resume") : tx("pause", "Pause"), self(paused ? ACTION_RESUME : ACTION_PAUSE, 3).let());
        b.addAction(0, tx("skipRest", "Skip rest"), self(ACTION_STOP, 2).putExtra("fromShade", true).let());
        return b.build();
    }

    /** Our own dark rest card, for phones before Android 16. */
    private Notification customRest(String title, String sub, String state, boolean paused, long left, int max, int leftS) {
        // Our own dark layout: a big countdown, Resting or Workout paused, the
        // next exercise and set, a bar that drains, and +15 sec / Pause /
        // Skip rest (30 Nov redesign: no weight or reps steppers here). The colour fills the card because the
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
            v.setTextViewText(R.id.n_state, state);
            v.setTextColor(R.id.n_state, paused ? PAUSED_COLOR : RESTING_COLOR);
            v.setTextViewText(R.id.n_title, title);
            v.setTextViewText(R.id.n_detail, sub);
            v.setViewVisibility(R.id.n_detail, sub.isEmpty() ? View.GONE : View.VISIBLE);
        }
        big.setProgressBar(R.id.n_bar, max, leftS, false);
        if (Build.VERSION.SDK_INT >= 31) big.setColorStateList(R.id.n_bar, "setProgressTintList", ColorStateList.valueOf(a.text));
        // Resume is the one main button while paused; nothing is filled while resting.
        if (paused) paint(big, R.id.n_pause, a);
        else plain(big, R.id.n_pause);
        String prog = workout.isEmpty() ? "" : workout;
        big.setTextViewText(R.id.n_progress, prog);
        big.setViewVisibility(R.id.n_progress, prog.isEmpty() ? View.GONE : View.VISIBLE);
        setPhoto(big, R.id.n_photo);
        big.setTextViewText(R.id.n_pause, paused ? tx("resume", "Resume") : tx("pause", "Pause"));
        big.setTextViewText(R.id.n_less, tx("less15", "−15"));
        big.setTextViewText(R.id.n_more, tx("more15", "+15"));
        big.setTextViewText(R.id.n_skip, tx("skipRest", "Skip rest"));
        // TalkBack reads "−15" as "minus fifteen" with no subject (T-40, RT-Q83).
        big.setContentDescription(R.id.n_less, tx("less15Aria", "Take 15 seconds off the rest"));
        big.setContentDescription(R.id.n_more, tx("more15Aria", "Add 15 seconds to the rest"));
        big.setContentDescription(R.id.n_pause, paused ? tx("resumeAria", "Resume the rest timer") : tx("pauseAria", "Pause the rest timer"));
        big.setContentDescription(R.id.n_skip, tx("skipRest", "Skip rest"));
        big.setOnClickPendingIntent(R.id.n_pause, self(paused ? ACTION_RESUME : ACTION_PAUSE, 3).let());
        big.setOnClickPendingIntent(R.id.n_less, self(ACTION_ADD, 4).putExtra(EXTRA_SECONDS, -15).let());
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
        return b.build();
    }

    /** A main button in the chosen palette's fill (ICON-1, appicon/Accent). */
    private static void paint(RemoteViews v, int id, Accent a) {
        v.setInt(id, "setBackgroundResource", a.buttonRes);
        v.setTextColor(id, a.onFill);
    }

    /** A plain grey button (a RemoteViews keeps the last background set, so it is set every time). */
    private static void plain(RemoteViews v, int id) {
        v.setInt(id, "setBackgroundResource", R.drawable.notif_btn);
        v.setTextColor(id, Color.WHITE);
    }

    /** The state line on the (always dark) rest card: recovery blue and caution amber, as in the app. */
    // Plain ARGB ints, not Color.parseColor: class setup stays free of Android
    // calls, so the JVM unit tests can load this class (RestTimerServiceTest).
    private static final int RESTING_COLOR = 0xFF60A5FA; // #60a5fa
    private static final int PAUSED_COLOR = 0xFFFFB340; // #ffb340

    private Notification placeholder() {
        return new NotificationCompat.Builder(this, CHANNEL_RUNNING)
            .setSmallIcon(R.drawable.ic_stat_bolt)
            .setColor(Accent.of(this).fill)
            .setContentTitle(tx("rest", "Rest"))
            .setSilent(true)
            .build();
    }

    /** Become a foreground service with `n`. False when Android refuses
     * (Android 12+ can refuse a sticky restart in the background with
     * ForegroundServiceStartNotAllowedException): then the service stops
     * quietly instead of crashing the app, and the saved rest stays in the
     * prefs for the next open to restore (red-team F2). This covers the
     * sticky restart; a start through startForegroundService that fails
     * here can still be ended by Android, which is rare. Not run on a phone. */
    private boolean startForegroundWith(Notification n) {
        int type = Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
        try {
            ServiceCompat.startForeground(this, ID_RUNNING, n, type);
            return true;
        } catch (RuntimeException e) {
            // In memory only (no save()): the next open's state() then
            // restores the saved rest or set clock from the prefs.
            endsAt = 0;
            pausedLeft = 0;
            setStartedAt = 0;
            handler.removeCallbacksAndMessages(null);
            releaseAwake();
            stopSelf();
            return false;
        }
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
        dBig.setTextViewText(R.id.d_more, tx("plus30", "+30 sec"));
        dBig.setOnClickPendingIntent(R.id.d_more, self(ACTION_MORE_REST, 5).let());
        dBig.setOnClickPendingIntent(R.id.d_open, openApp());
        setPhoto(dBig, R.id.d_photo);
        // Log set logs the set it shows (at the weight and reps the app sent)
        // and starts the next rest; a timed hold gets Start set, a set clock
        // with Done set. Weight and reps are changed in the app.
        org.json.JSONObject head = parse(logs).optJSONObject(0);
        boolean canLog = head != null && head.optJSONObject("set") != null;
        boolean timed = canLog && head.optBoolean("timed", false);
        dBig.setViewVisibility(R.id.d_log, canLog ? View.VISIBLE : View.GONE);
        dBig.setTextViewText(R.id.d_log, timed ? tx("startSet", "Start set") : tx("logSetShort", "Log set"));
        paint(dBig, R.id.d_log, a);
        dBig.setOnClickPendingIntent(R.id.d_log, timed ? self(ACTION_START_SET, 6).let() : self(ACTION_LOG_SET, 7).let());
        dBig.setTextViewText(R.id.d_open, canLog ? tx("open", "Open") : tx("openWorkout", "Open workout"));
        if (canLog) plain(dBig, R.id.d_open);
        else paint(dBig, R.id.d_open, a);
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
            // It stays until the workout changes (the app sends the workout
            // card, which takes its place) or for three hours at most.
            .setTimeoutAfter(3L * 60L * 60L * 1000L)
            .setOnlyAlertOnce(again)
            .setSilent(again)
            .setContentIntent(openApp())
            .build();
        nm().notify(ID_DONE, done);
        WorkoutCard.donePosted(this);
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
        // No rest now: the workout card comes back (unless Rest over has its place).
        WorkoutCard.postIfIdle(this);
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

    /** A rest or set clock is saved on disk but not loaded (a new process that
     * hasn't brought it back yet): the workout card must not show over it. */
    static boolean savedOn(Context c) {
        try {
            SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            long now = System.currentTimeMillis();
            long ends = p.getLong(EXTRA_ENDS_AT, 0);
            // The same limits restore() keeps: never a rest over an hour ahead.
            if (ends > now + MAX_REST_MS) return false;
            if (p.getLong(EXTRA_PAUSED_LEFT, 0) > 0 || ends > now) return true;
            long at = p.getLong(SET_STARTED, 0);
            return at > 0 && at <= now && now - at <= 30 * 60 * 1000L;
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
        ensureChannels(this);
    }

    /** The notification channels, made once (also for the workout card, which can come before any rest). */
    static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager m = (NotificationManager) ctx.getSystemService(NOTIFICATION_SERVICE);
        if (m == null) return;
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
