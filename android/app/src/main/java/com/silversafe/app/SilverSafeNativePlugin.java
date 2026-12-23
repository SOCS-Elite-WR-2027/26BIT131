package com.silversafe.app;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.speech.tts.TextToSpeech;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;

/**
 * Native Java Capacitor plugin providing Android Dialer, Share Sheet,
 * Text-to-Speech, and device/app metadata for SilverSafe.
 */
@CapacitorPlugin(name = "SilverSafeNative")
public class SilverSafeNativePlugin extends Plugin implements TextToSpeech.OnInitListener {

    private TextToSpeech textToSpeech;
    private boolean ttsReady = false;
    private String pendingSpeechText = null;

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("platform", "android");
        ret.put("nativeBridge", true);
        ret.put("appName", "SilverSafe – Legal Awareness");
        ret.put("sdkInt", Build.VERSION.SDK_INT);
        ret.put("deviceModel", Build.MANUFACTURER + " " + Build.MODEL);

        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo info = pm.getPackageInfo(getContext().getPackageName(), 0);
            ret.put("versionName", info.versionName != null ? info.versionName : "1.0.0");
        } catch (PackageManager.NameNotFoundException e) {
            ret.put("versionName", "1.0.0");
        }

        call.resolve(ret);
    }

    @PluginMethod
    public void dialHelpline(PluginCall call) {
        String rawNumber = call.getString("number", "");
        String cleanNumber = rawNumber != null ? rawNumber.replaceAll("[^0-9+*#]", "") : "";
        if (cleanNumber.isEmpty()) {
            call.reject("Valid helpline number is required.");
            return;
        }

        Intent dialIntent = new Intent(Intent.ACTION_DIAL);
        dialIntent.setData(Uri.parse("tel:" + Uri.encode(cleanNumber)));
        if (getActivity() != null) {
            getActivity().startActivity(dialIntent);
            call.resolve();
        } else {
            call.reject("Activity unavailable.");
        }
    }

    @PluginMethod
    public void shareSummary(PluginCall call) {
        String title = call.getString("title", "SilverSafe – Legal Awareness");
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) {
            call.reject("Nothing to share.");
            return;
        }

        Intent sendIntent = new Intent(Intent.ACTION_SEND);
        sendIntent.setType("text/plain");
        sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
        sendIntent.putExtra(Intent.EXTRA_TEXT, text);

        Intent chooser = Intent.createChooser(sendIntent, title);
        if (getActivity() != null) {
            getActivity().startActivity(chooser);
            call.resolve();
        } else {
            call.reject("Activity unavailable.");
        }
    }

    @PluginMethod
    public void speakText(PluginCall call) {
        boolean stop = Boolean.TRUE.equals(call.getBoolean("stop", false));
        String text = call.getString("text", "");

        if (stop) {
            pendingSpeechText = null;
            if (textToSpeech != null) {
                textToSpeech.stop();
            }
            call.resolve();
            return;
        }

        if (text == null || text.trim().isEmpty()) {
            call.reject("No text provided for speech.");
            return;
        }

        if (textToSpeech == null) {
            pendingSpeechText = text;
            textToSpeech = new TextToSpeech(getContext().getApplicationContext(), this);
            call.resolve();
            return;
        }

        if (ttsReady) {
            speakInternal(text);
        } else {
            pendingSpeechText = text;
        }
        call.resolve();
    }

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS && textToSpeech != null) {
            int langResult = textToSpeech.setLanguage(Locale.getDefault());
            if (langResult == TextToSpeech.LANG_MISSING_DATA || langResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                textToSpeech.setLanguage(Locale.ENGLISH);
            }
            textToSpeech.setSpeechRate(0.92f);
            ttsReady = true;
            if (pendingSpeechText != null) {
                String toSpeak = pendingSpeechText;
                pendingSpeechText = null;
                speakInternal(toSpeak);
            }
        }
    }

    private void speakInternal(String text) {
        if (textToSpeech == null) return;
        textToSpeech.speak(text, TextToSpeech.QUEUE_FLUSH, null, "silversafe_utterance");
    }

    @Override
    protected void handleOnDestroy() {
        if (textToSpeech != null) {
            textToSpeech.stop();
            textToSpeech.shutdown();
            textToSpeech = null;
            ttsReady = false;
        }
        super.handleOnDestroy();
    }
}
