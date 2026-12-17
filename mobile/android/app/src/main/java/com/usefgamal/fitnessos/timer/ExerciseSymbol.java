package com.usefgamal.fitnessos.timer;

import java.util.Locale;

/**
 * Which bundled symbol stands for an exercise in the workout notification.
 * Pure Java (no Android), so the mapping has its own JVM test. The drawables
 * (res/drawable/ic_ex_*.xml) are local vectors, so the notification works
 * offline. Matching is by words in the exercise name, most specific first;
 * anything else gets the plain lift symbol.
 */
enum ExerciseSymbol {
    REST, SQUAT, DEADLIFT, BENCH, PRESS, PULL, ROW, CURL, LUNGE, RUN, CYCLE, SWIM, CORE, STRETCH, LIFT;

    /** Words that pick each symbol, checked in this order (the first match wins). */
    private static final Object[][] WORDS = {
        {STRETCH, new String[] {"stretch", "mobility", "yoga", "foam roll", "warm up", "cool down"}},
        {CORE, new String[] {"plank", "crunch", "sit up", "situp", "ab wheel", "abs", "core", "hollow", "dead bug", "russian twist", "leg raise", "knee raise"}},
        {SWIM, new String[] {"swim", "freestyle", "breaststroke"}},
        {CYCLE, new String[] {"cycl", "bike", "spin", "airdyne"}},
        {RUN, new String[] {"run", "jog", "sprint", "treadmill", "walk", "hike", "padel", "football", "jump rope", "skipping"}},
        {ROW, new String[] {"row"}},
        {DEADLIFT, new String[] {"deadlift", "rdl", "good morning", "hip hinge", "swing"}},
        {LUNGE, new String[] {"lunge", "split squat", "step up"}},
        {SQUAT, new String[] {"squat", "leg press", "hack", "goblet"}},
        {BENCH, new String[] {"bench", "chest press", "push up", "pushup", "dip", "fly", "flye"}},
        {PULL, new String[] {"pull", "chin", "lat "}},
        {CURL, new String[] {"curl", "extension", "pushdown", "skull"}},
        {PRESS, new String[] {"press", "raise", "shoulder", "overhead", "ohp"}},
    };

    /** The symbol for an exercise name ("" or null = the plain lift). Words
     * match from their start ("run" finds "running", not "crunch"). */
    static ExerciseSymbol forName(String name) {
        if (name == null) return LIFT;
        String n = " " + name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim() + " ";
        if (n.trim().isEmpty()) return LIFT;
        for (Object[] row : WORDS) {
            for (String w : (String[]) row[1]) {
                if (n.contains(" " + w)) return (ExerciseSymbol) row[0];
            }
        }
        return LIFT;
    }

    /** The drawable's name under res/drawable (looked up by name, so this file needs no R). */
    String drawable() {
        return "ic_ex_" + name().toLowerCase(Locale.ROOT);
    }
}
