package com.usefgamal.fitnessos.appinfo;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

import org.junit.Test;

/** Delete everything's native list (DATA-5); tests/test_native_wipe.py checks it against the code. */
public class NativeWipeTest {
    @Test
    public void listsEachPrefsFileOnce() {
        Set<String> names = new HashSet<>(Arrays.asList(NativeWipe.PREFS));
        assertEquals(NativeWipe.PREFS.length, names.size());
        assertTrue(names.contains("rest_timer"));
        assertTrue(names.contains("fitness_os_widget"));
        assertTrue(names.contains(NativeWipe.CRASH_PREFS));
    }
}
