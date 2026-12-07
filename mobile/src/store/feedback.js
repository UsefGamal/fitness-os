// Sounds and haptics for workout moments, in one place (SA-01: on a phone
// that is on silent, vibrate or Do Not Disturb, sounds go only to headphones):
//   feedback('restStart' | 'countdown' | 'restDone' | 'stop' | 'workoutStart'
//            | 'workoutSaved' | 'pr' | 'rankUp' | 'work' | 'rest' | 'test')
// Sounds are synthesised (no audio files to license or bundle) and follow
// Settings → Training. On the phone they are played natively (TonePlayer via
// the RestTimer plugin): the WebView's Web Audio stays muted until a tap and
// after the app comes back from the background. The "rest done" chime on the
// phone comes from RestTimerService when the shade timer runs, so it plays
// with the screen off too; the app only plays it when the shade isn't used.
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

import { restQuiet } from '../lib/motion.js';
import { todayISO } from '../lib/dates.js';
import { daysTickingMeals, hapticFor, hapticLevel, isReward, rewardScale } from '../lib/rewards.js';
import { trainingSettings, VOLUMES } from '../lib/training.js';
import { isNative, RestTimer } from './native.js';
import { useData } from './useData.js';
import { useTimer } from './useTimer.js';

// Notes as [frequency Hz, start s, length s].
const SOUNDS = {
  restStart: [[1320, 0, 0.05]],
  countdown: [[880, 0, 0.12]],
  restDone: [[660, 0, 0.35], [990, 0.18, 0.5]],
  stop: [[420, 0, 0.04]],
  workoutStart: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.25]],
  workoutSaved: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.4]],
  pr: [[784, 0, 0.1], [988, 0.08, 0.1], [1175, 0.16, 0.1], [1568, 0.24, 0.45]],
  work: [[1046, 0, 0.3]],
  rest: [[523, 0, 0.25]],
  test: [[660, 0, 0.35], [990, 0.18, 0.5]],
  // Reward ticks (SA-03): short, soft and under 120 ms.
  set: [[1760, 0, 0.06]],
  meal: [[1319, 0, 0.07]],
  water: [[1047, 0, 0.04], [1397, 0.035, 0.05]],
  mealsDone: [[659, 0, 0.1], [880, 0.08, 0.1], [1319, 0.16, 0.22]],
};
// A rank letter earned plays the same 'rare' chime as a personal best.
SOUNDS.rankUp = SOUNDS.pr;

// Browser fallback patterns (ms) when there is no native haptics engine.
const VIBRATION = {
  restDone: [200, 100, 200],
  workoutSaved: [60, 60, 120],
  pr: [80, 60, 80, 60, 160],
  work: [120],
  rest: [60],
  restStart: [20],
  tap: [8],
  set: [12],
  meal: [10],
  water: [8],
  mealsDone: [30, 50, 30],
  commit: [40, 60, 90],
};
VIBRATION.rankUp = VIBRATION.pr;

// The phone's haptics engine: short, crisp taps instead of a motor buzz.
const HAPTIC = {
  tap: () => Haptics.impact({ style: ImpactStyle.Light }),
  restStart: () => Haptics.impact({ style: ImpactStyle.Medium }),
  stop: () => Haptics.impact({ style: ImpactStyle.Light }),
  work: () => Haptics.impact({ style: ImpactStyle.Heavy }),
  rest: () => Haptics.impact({ style: ImpactStyle.Light }),
  workoutStart: () => Haptics.impact({ style: ImpactStyle.Medium }),
  workoutSaved: () => Haptics.notification({ type: NotificationType.Success }),
  set: () => Haptics.impact({ style: ImpactStyle.Light }),
  meal: () => Haptics.impact({ style: ImpactStyle.Light }),
  water: () => Haptics.impact({ style: ImpactStyle.Light }),
  mealsDone: () => Haptics.notification({ type: NotificationType.Success }),
  commit: () => Haptics.notification({ type: NotificationType.Success }),
  pr: async () => {
    await Haptics.impact({ style: ImpactStyle.Heavy });
    setTimeout(() => Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {}), 140);
  },
};
HAPTIC.rankUp = HAPTIC.pr;

/** Buzz for an event at a vibration level (Settings > Training: Off,
 * Light, Strong; lib/rewards.js hapticFor). */
function buzz(event, level = 'light') {
  const how = hapticFor(event, level);
  if (!how) return;
  if (isNative()) {
    if (how !== 'default') {
      Haptics.impact({ style: ImpactStyle[how.impact] }).catch(() => {});
      if (how.vibrateMs) Haptics.vibrate({ duration: how.vibrateMs }).catch(() => {});
    } else if (HAPTIC[event]) Promise.resolve(HAPTIC[event]()).catch(() => {});
  } else if (globalThis.navigator?.vibrate) {
    const pattern = how !== 'default' ? [how.vibrateMs || 20] : VIBRATION[event];
    if (pattern) navigator.vibrate(pattern);
  }
}

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function play(notes, { volume, soft }) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + 0.01;
  for (const [freq, start, len] of notes) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = soft ? 'sine' : 'triangle';
    osc.frequency.value = soft ? freq * 0.75 : freq;
    const peak = volume * (soft ? 0.5 : 0.7);
    gain.gain.setValueAtTime(0.0001, t0 + start);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + len);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0 + start);
    osc.stop(t0 + start + len + 0.05);
  }
}

/** Play notes. `onSilenced` runs when the phone is on silent, vibrate or
 * Do Not Disturb with no headphones in, so the native player skipped it. */
function sound(notes, opts, onSilenced) {
  if (isNative()) {
    RestTimer.tone({ notes, ...opts }).then((r) => {
      if (r && r.played === false && onSilenced) onSilenced();
    }).catch(() => {
      // An older APK without the native player: try the WebView.
      try { play(notes, opts); } catch { /* stay silent */ }
    });
    return;
  }
  try {
    play(notes, opts);
  } catch {
    // No audio on this device: stay silent.
  }
}

/** Play the sound (and buzz) for a workout moment, if switched on.
 * `inShade`: the rest timer runs in the phone's shade, which chimes itself. */
export function feedback(event, { force = false, inShade = false } = {}) {
  // MOVE-1: the screen's own reaction (sparks, a green wash) listens for this.
  try { window.dispatchEvent(new CustomEvent('fos-feedback', { detail: event })); } catch { /* no window in tests */ }
  // SA-06: in the last 3 s of a rest only the timer speaks; anything else
  // just buzzes (the 3-2-1 and rest-done cues themselves are not held back).
  const quiet = !force && !['countdown', 'restDone', 'stop'].includes(event) && restQuiet(useTimer.getState().endsAt);
  const data = useData.getState().data;
  const s = trainingSettings(data);
  if (isReward(event) && !force) {
    // Rewards follow Settings > Touch sounds (Off / Gentle / Full), not the
    // Sounds switch, which is for the workout cues.
    const scale = rewardScale(event, { level: s.reward_sounds, daysUsing: daysTickingMeals(data, todayISO()) });
    if (scale > 0 && SOUNDS[event] && !quiet) {
      sound(SOUNDS[event], { volume: (VOLUMES[s.volume] ?? VOLUMES.medium) * scale, soft: s.sound_set === 'soft' });
    }
    buzz(event, hapticLevel(s));
    return;
  }
  const shadeDone = event === 'restDone' && isNative() && inShade;
  // On a silenced phone the sound is skipped (SA-01), so it buzzes instead,
  // even with vibration off in Settings: a cue never goes missing.
  const level = hapticLevel(s);
  const silenced = () => { if (level === 'off') buzz(event); };
  if ((s.sounds || force) && SOUNDS[event] && !shadeDone && !quiet) {
    sound(SOUNDS[event], { volume: VOLUMES[s.volume] ?? VOLUMES.medium, soft: s.sound_set === 'soft' }, silenced);
  }
  if (!shadeDone) buzz(event, level);
}

/** A light tap for steppers and chips (haptics only, no sound). */
export function tap() {
  buzz('tap', hapticLevel(trainingSettings(useData.getState().data)));
}

/** One Success buzz when the plan is started with a hold (no sound).
 * Not awaited: setup never waits on the native side. */
export function commitBuzz() {
  try { buzz('commit', hapticLevel(trainingSettings(useData.getState().data))); } catch { /* no buzz */ }
}

/** Browsers only allow sound after a tap: call this from the first one. */
export function unlockAudio() {
  if (!isNative()) audio();
}

// Unlock Web Audio on the first touch anywhere, so the first beep isn't lost.
if (!isNative() && globalThis.addEventListener) {
  const once = () => {
    unlockAudio();
    globalThis.removeEventListener('pointerdown', once, true);
  };
  globalThis.addEventListener('pointerdown', once, true);
}
