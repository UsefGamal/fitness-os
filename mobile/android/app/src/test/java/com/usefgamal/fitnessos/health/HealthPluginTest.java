package com.usefgamal.fitnessos.health;

import static org.junit.Assert.assertEquals;

import androidx.health.connect.client.records.ExerciseSessionRecord;

import org.junit.Test;

/** Health Connect record ids and types (audit AND-3, QA-5). */
public class HealthPluginTest {
    @Test
    public void aKeyFromTheAppIsUsedWhenItIsOurs() {
        assertEquals("fitness-os-workout-ab12cd34ef56-7", HealthPlugin.recordId("fitness-os-workout-ab12cd34ef56-7", 7));
        assertEquals("fitness-os-workout-7", HealthPlugin.recordId("fitness-os-workout-7", 7));
    }

    @Test
    public void anythingElseFallsBackToTheOldId() {
        assertEquals("fitness-os-workout-7", HealthPlugin.recordId(null, 7));
        assertEquals("fitness-os-workout-7", HealthPlugin.recordId("", 7));
        // another workout's id, another app's prefix, odd characters, too long
        assertEquals("fitness-os-workout-7", HealthPlugin.recordId("fitness-os-workout-k9-8", 7));
        assertEquals("fitness-os-workout-7", HealthPlugin.recordId("other-app-7", 7));
        assertEquals("fitness-os-workout-7", HealthPlugin.recordId("fitness-os-workout-K9!-7", 7));
        assertEquals("fitness-os-workout-7", HealthPlugin.recordId("fitness-os-workout-" + "a".repeat(17) + "-7", 7));
    }

    @Test
    public void sessionKindsMapToHealthConnectTypes() {
        assertEquals(ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING, HealthPlugin.exerciseType("strength"));
        assertEquals(ExerciseSessionRecord.EXERCISE_TYPE_CALISTHENICS, HealthPlugin.exerciseType("calisthenics"));
        assertEquals(ExerciseSessionRecord.EXERCISE_TYPE_STRETCHING, HealthPlugin.exerciseType("stretching"));
        assertEquals(ExerciseSessionRecord.EXERCISE_TYPE_WALKING, HealthPlugin.exerciseType("walking"));
        assertEquals(ExerciseSessionRecord.EXERCISE_TYPE_OTHER_WORKOUT, HealthPlugin.exerciseType("other"));
        assertEquals(ExerciseSessionRecord.EXERCISE_TYPE_OTHER_WORKOUT, HealthPlugin.exerciseType(""));
    }
}
