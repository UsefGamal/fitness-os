package com.usefgamal.fitnessos.timer;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** Exercise names to bundled notification symbols (ExerciseSymbol). */
public class ExerciseSymbolTest {
    private static void is(ExerciseSymbol want, String name) {
        assertEquals(name, want, ExerciseSymbol.forName(name));
    }

    @Test
    public void bigLiftsGetTheirOwnSymbol() {
        is(ExerciseSymbol.SQUAT, "Back Squat");
        is(ExerciseSymbol.SQUAT, "Leg press");
        is(ExerciseSymbol.BENCH, "Bench Press");
        is(ExerciseSymbol.BENCH, "Incline dumbbell bench press");
        is(ExerciseSymbol.BENCH, "Push-ups");
        is(ExerciseSymbol.DEADLIFT, "Romanian deadlift");
        is(ExerciseSymbol.PRESS, "Overhead press");
        is(ExerciseSymbol.PRESS, "Lateral raise");
        is(ExerciseSymbol.PULL, "Pull-up");
        is(ExerciseSymbol.PULL, "Lat pulldown");
        is(ExerciseSymbol.ROW, "Barbell row");
        is(ExerciseSymbol.CURL, "Hammer curl");
        is(ExerciseSymbol.LUNGE, "Bulgarian split squat");
    }

    @Test
    public void cardioAndOtherSessions() {
        is(ExerciseSymbol.RUN, "Easy run");
        is(ExerciseSymbol.RUN, "Treadmill walk");
        is(ExerciseSymbol.CYCLE, "Cycling");
        is(ExerciseSymbol.SWIM, "Swimming");
        is(ExerciseSymbol.CORE, "Plank");
        is(ExerciseSymbol.CORE, "Crunches"); // not "run"
        is(ExerciseSymbol.CORE, "Hanging leg raise"); // not a shoulder raise
        is(ExerciseSymbol.STRETCH, "Hip flexor stretch");
    }

    @Test
    public void unknownOrEmptyIsThePlainLift() {
        is(ExerciseSymbol.LIFT, "");
        is(ExerciseSymbol.LIFT, "Zercher carry");
        assertEquals(ExerciseSymbol.LIFT, ExerciseSymbol.forName(null));
        assertEquals("ic_ex_bench", ExerciseSymbol.BENCH.drawable());
    }
}
