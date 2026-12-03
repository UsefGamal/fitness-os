package com.usefgamal.fitnessos.appicon;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

/** The widget and notification colours follow Settings > Look (QA-5). */
public class AccentTest {
    @Test
    public void knownPalettesAreKept() {
        for (String p : Accent.PALETTES) assertEquals(p, Accent.known(p));
    }

    @Test
    public void missingOrUnknownIsTheDefault() {
        assertEquals("lime", Accent.known(null));
        assertEquals("lime", Accent.known(""));
        assertEquals("lime", Accent.known("tafra-green"));
        assertEquals("lime", Accent.known("OCEAN"));
    }
}
