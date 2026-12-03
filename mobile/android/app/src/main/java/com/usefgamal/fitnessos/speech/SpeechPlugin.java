package com.usefgamal.fitnessos.speech;

import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.usefgamal.fitnessos.timer.TonePlayer;

import java.util.Locale;

/**
 * Spoken cues (UX-16) with the phone's own text-to-speech engine, which
 * works offline. Like the tones (TonePlayer.allowed), nothing is said on
 * silent, vibrate or Do Not Disturb unless headphones are in. Speech ducks
 * music for a moment instead of stopping it. A new line replaces the one
 * being said, so cues never queue up behind each other.
 */
@CapacitorPlugin(name = "Speech")
public class SpeechPlugin extends Plugin {
    private TextToSpeech tts;
    private boolean ready = false;
    private String waiting = null;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            if (status != TextToSpeech.SUCCESS || tts == null) return;
            int r = tts.setLanguage(Locale.getDefault());
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) tts.setLanguage(Locale.UK);
            tts.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build());
            ready = true;
            if (waiting != null) {
                say(waiting);
                waiting = null;
            }
        });
    }

    private void say(String text) {
        Bundle params = new Bundle();
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, "cue");
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        JSObject out = new JSObject();
        if (text == null || text.isEmpty() || text.length() > 300 || tts == null || !TonePlayer.allowed(getContext())) {
            out.put("spoken", false);
            call.resolve(out);
            return;
        }
        if (ready) say(text);
        else waiting = text;
        out.put("spoken", true);
        call.resolve(out);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (tts != null) tts.stop();
        waiting = null;
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
    }
}
