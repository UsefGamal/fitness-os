package com.usefgamal.fitnessos.timer;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** The rest timer's plain helpers (audit QA-5). */
public class RestTimerServiceTest {
    @Test
    public void clockRoundsUpToTheNextSecond() {
        assertEquals("0:00", RestTimerService.clock(0));
        assertEquals("0:01", RestTimerService.clock(1));
        assertEquals("0:59", RestTimerService.clock(59_000));
        assertEquals("1:00", RestTimerService.clock(59_001));
        assertEquals("1:01", RestTimerService.clock(61_000));
        assertEquals("10:00", RestTimerService.clock(600_000));
    }

    @Test
    public void clockNeverShowsLessThanZero() {
        assertEquals("0:00", RestTimerService.clock(-5_000));
    }

    @Test
    public void onlyBundledPhotosAreShown() {
        assertEquals("exercise-db/Bench_Press/0.jpg", RestTimerService.safePhoto("exercise-db/Bench_Press/0.jpg"));
        assertEquals("exercise-db/a-b/1.PNG", RestTimerService.safePhoto("exercise-db/a-b/1.PNG"));
        assertEquals("", RestTimerService.safePhoto(null));
        assertEquals("", RestTimerService.safePhoto("https://example.com/x.jpg"));
        assertEquals("", RestTimerService.safePhoto("exercise-db/../../secret.jpg"));
        assertEquals("", RestTimerService.safePhoto("exercise-db//x.jpg"));
        assertEquals("", RestTimerService.safePhoto("/data/data/x.jpg"));
        assertEquals("", RestTimerService.safePhoto("exercise-db/x.gif"));
        assertEquals("", RestTimerService.safePhoto("exercise-db/" + "a".repeat(200) + ".jpg"));
    }

    @Test
    public void shadeTextsFallBackWhenNotSent() {
        assertEquals("Rest", RestTimerService.tx("never-sent-key", "Rest"));
    }

    @Test
    public void theShadeCardIsRepostedEveryFewSecondsNotEverySecond() {
        // Red-team F3: each tick re-posts the card with its photo.
        assertEquals(5000L, RestTimerService.TICK_MS);
    }

    @Test
    public void liveUpdateOnlyFromAndroid16() {
        assertEquals(false, RestTimerService.useLiveUpdate(35));
        assertEquals(true, RestTimerService.useLiveUpdate(36));
        assertEquals(true, RestTimerService.useLiveUpdate(37));
    }

    @Test
    public void liveUpdateBarFillsAsTheRestGoes() {
        assertEquals(0, RestTimerService.restGone(90, 90));
        assertEquals(42, RestTimerService.restGone(90, 48));
        assertEquals(90, RestTimerService.restGone(90, 0));
        assertEquals(0, RestTimerService.restGone(90, 120)); // after +15 past the start
    }

    @Test
    public void samsungLiveKeyIsTheAutomationFlagNotAStyle() {
        // A "style" key would send it down Samsung's private lane instead.
        assertEquals("android.ongoingActivityNoti.automation", RestTimerService.SAMSUNG_LIVE_KEY);
    }
}
