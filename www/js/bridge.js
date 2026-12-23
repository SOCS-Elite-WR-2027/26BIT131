(function (globalScope) {
  'use strict';

  function getNativePlugin() {
    if (
      typeof window !== 'undefined' &&
      window.Capacitor &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.SilverSafeNative
    ) {
      return window.Capacitor.Plugins.SilverSafeNative;
    }
    return null;
  }

  async function getAppInfo() {
    var plugin = getNativePlugin();
    if (plugin && typeof plugin.getAppInfo === 'function') {
      try {
        return await plugin.getAppInfo();
      } catch (err) {
        return { platform: 'android-fallback', error: String(err) };
      }
    }
    return {
      platform: 'web',
      appName: 'SilverSafe',
      versionName: '1.0.0',
      nativeBridge: false
    };
  }

  async function dialHelpline(number) {
    var clean = String(number || '').replace(/[^\d+*#]/g, '');
    if (!clean) return false;

    var plugin = getNativePlugin();
    if (plugin && typeof plugin.dialHelpline === 'function') {
      try {
        await plugin.dialHelpline({ number: clean });
        return true;
      } catch (err) {
        // Fallback to tel: URI below
      }
    }
    if (typeof window !== 'undefined') {
      window.location.href = 'tel:' + clean;
      return true;
    }
    return false;
  }

  async function shareSummary(title, text) {
    var plugin = getNativePlugin();
    if (plugin && typeof plugin.shareSummary === 'function') {
      try {
        await plugin.shareSummary({ title: title, text: text });
        return { ok: true, method: 'native-android' };
      } catch (err) {
        // Fallback below
      }
    }
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: title, text: text });
        return { ok: true, method: 'web-share' };
      } catch (err) {
        // Ignore user cancel
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(title + '\n\n' + text);
        return { ok: true, method: 'clipboard' };
      } catch (err) {
        return { ok: false, method: 'none' };
      }
    }
    return { ok: false, method: 'none' };
  }

  async function speakText(text) {
    var plugin = getNativePlugin();
    if (plugin && typeof plugin.speakText === 'function') {
      try {
        await plugin.speakText({ text: text, stop: false });
        return { ok: true, method: 'native-tts' };
      } catch (err) {
        // Fallback to Web Speech
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        var utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.92;
        window.speechSynthesis.speak(utterance);
        return { ok: true, method: 'web-speech' };
      } catch (err) {
        return { ok: false, method: 'none' };
      }
    }
    return { ok: false, method: 'none' };
  }

  async function stopSpeaking() {
    var plugin = getNativePlugin();
    if (plugin && typeof plugin.speakText === 'function') {
      try {
        await plugin.speakText({ text: '', stop: true });
      } catch (err) {
        // Ignore
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  globalScope.SilverSafeBridge = {
    getAppInfo: getAppInfo,
    dialHelpline: dialHelpline,
    shareSummary: shareSummary,
    speakText: speakText,
    stopSpeaking: stopSpeaking,
    isNativeAvailable: function () {
      return Boolean(getNativePlugin());
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
