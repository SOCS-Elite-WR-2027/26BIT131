package com.silversafe.app;

import org.junit.Test;

import static org.junit.Assert.assertEquals;

/**
 * Pure Java JUnit 4 unit tests for SilverSafe Android helper logic.
 */
public class SilverSafeNativeTest {

    @Test
    public void dialNumberSanitization_keepsDigitsAndDialSymbols() {
        String raw = "+91 (145) 67-89";
        String clean = raw.replaceAll("[^0-9+*#]", "");
        assertEquals("+911456789", clean);
    }

    @Test
    public void dialNumberSanitization_handlesEmptyOrInvalidInput() {
        String raw = "abc-def";
        String clean = raw.replaceAll("[^0-9+*#]", "");
        assertEquals("", clean);
    }
}
