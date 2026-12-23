package com.silversafe.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

/**
 * Main entry activity for SilverSafe – Legal Awareness.
 * Registers the native Java SilverSafeNativePlugin with Capacitor.
 */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SilverSafeNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}

