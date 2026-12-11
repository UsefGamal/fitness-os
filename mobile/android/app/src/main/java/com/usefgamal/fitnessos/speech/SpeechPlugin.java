package com.usefgamal.fitnessos.speech;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import androidx.activity.result.ActivityResult;

import java.util.ArrayList;
import com.usefgamal.fitnessos.timer.TonePlayer;

import java.util.Locale;

/**
 * Spoken cues (UX-16) with the phone's own text-to-speech engine, which
 * works offline. Like the tones (TonePlayer.allowed), nothing is said on
 * silent, vibrate or Do Not Disturb unless headphones are in. Each line asks
 * for transient, may-duck audio focus, so music dips while it is said and
 * comes back after. A new line replaces the one being said. The cue words
 * are English, so the voice is English whatever the phone's language.
 */
@CapacitorPlugin(name = "Speech")
public class SpeechPlugin extends Plugin {
    private static final AudioAttributes ATTRS = new AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build();

    private TextToSpeech tts;
    private boolean ready = false;
    private boolean failed = false;
    private String waiting = null;
    private AudioFocusRequest focus;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            if (tts == null) return;
            if (status != TextToSpeech.SUCCESS) { failed = true; waiting = null; return; }
            int r = tts.setLanguage(Locale.US);
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) r = tts.setLanguage(Locale.UK);
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) { failed = true; waiting = null; return; }
            tts.setAudioAttributes(ATTRS);
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { release(); }
                @Override public void onError(String id) { release(); }
                @Override public void onStop(String id, boolean interrupted) { if (!interrupted) release(); }
            });
            ready = true;
            if (waiting != null) {
                say(waiting);
                waiting = null;
            }
        });
    }

    private AudioManager audio() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    @SuppressWarnings("deprecation")
    private void duck() {
        AudioManager am = audio();
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (focus == null) focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(ATTRS).build();
            am.requestAudioFocus(focus);
        } else {
            am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
        }
    }

    @SuppressWarnings("deprecation")
    private void release() {
        AudioManager am = audio();
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (focus != null) am.abandonAudioFocusRequest(focus);
        } else {
            am.abandonAudioFocus(null);
        }
    }

    private void say(String text) {
        duck();
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), "cue") != TextToSpeech.SUCCESS) release();
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        JSObject out = new JSObject();
        if (text == null || text.isEmpty() || text.length() > 300 || tts == null || failed || !TonePlayer.allowed(getContext())) {
            out.put("spoken", false);
            call.resolve(out);
            return;
        }
        if (ready) say(text);
        else waiting = text;
        out.put("spoken", true);
        call.resolve(out);
    }

    /**
     * Voice logging (trendy pack): the phone's own speech screen, offline
     * when the phone has the language pack. Tafra holds no microphone
     * permission and sends nothing anywhere; it only gets the words back.
     * Resolves { text } ("" when nothing was heard or there is no speech app).
     */
    @PluginMethod
    public void listen(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US")
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        String prompt = call.getString("prompt", "");
        if (prompt != null && !prompt.isEmpty() && prompt.length() <= 80) i.putExtra(RecognizerIntent.EXTRA_PROMPT, prompt);
        try {
            startActivityForResult(call, i, "heard");
        } catch (ActivityNotFoundException e) {
            bridge.releaseCall(call);
            JSObject out = new JSObject();
            out.put("text", "");
            out.put("missing", true);
            call.resolve(out);
        }
    }

    @ActivityCallback
    private void heard(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject out = new JSObject();
        String text = "";
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> words = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (words != null && !words.isEmpty() && words.get(0) != null) text = words.get(0);
        }
        out.put("text", text.length() > 200 ? text.substring(0, 200) : text);
        call.resolve(out);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (tts != null) tts.stop();
        waiting = null;
        release();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        release();
    }
}
