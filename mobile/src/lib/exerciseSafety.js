// Is this exercise allowed for this person's limits and level? (audit C-F1
// to C-F3, Q63-64, 8 Dec 2026.) One answer for any exercise: a plan name
// ("Back Squat") or a catalogue entry ("Hack Squat"), so every place that
// offers or makes a swap (Build a session, the Workout swap sheet, Plan >
// Edit, My routine, the Intervals list) keeps the same limits as the plan.
//
// A plan name is judged by content/safety_swaps.py: swapped there means
// not allowed, listed in FINE means reviewed and allowed. Anything else (a
// catalogue entry, a progression step, a name the person typed) is judged
// by the patterns below, on its name and the catalogue's muscles and
// category. The patterns follow the tables' rules:
//   pregnancy    nothing flat on the back or belly, no crunches, nothing
//                hanging or head down, steadier balance, no jumps, no
//                heavy load on the spine
//   impact       no jumps, hops, bounds or plyometrics ("No jumping")
//   knee, ankle  no jumps, and no squats, lunges, step-ups (knee) or calf,
//                running and lunge work (ankle)
//   hip, lower_back, shoulder, elbow_wrist  the moves that load that spot
// Stretches are not loaded, so injuries leave them alone; pregnancy still
// checks them (lying stretches).
//
// Level: an expert move is never offered to a beginner, nor while the
// beginner_only limit is on. Other moves above the person's level stay,
// labelled "Advanced" (levels.js). Pure; exerciseSafety.test.js.
import { gateOn, swapLimits } from './safety.js';

const JUMP = /jump|\bhops?\b|hopping|\bbound|plyo|burpee|skater|butt kick|skipping|split squat jump|tuck jump|star jump/i;
const BAD_KIND = new Set(['olympic weightlifting', 'strongman']);

const has = (entry, muscle) => (entry?.primary || []).includes(muscle);
const isStretch = (entry) => entry?.category === 'stretching';
// The catalogue's own steps say "lie back on a flat bench", "lie face
// down": a lying move whatever its name. Incline work and push-ups are
// reviewed as fine in content, so they don't count here.
const LIES = /\b(lie|lying|lay)\b[^.]{0,40}\b(back|bench|floor|flat|face down|stomach|mat)\b|on your back|face.down|prone|supine/i;
const liesDown = (n, entry) => !/incline|push.?up/i.test(n) && LIES.test((entry?.instructions || []).join(' '));
const jumpy = (n, entry) => JUMP.test(n) || entry?.category === 'plyometrics' || entry?.category === 'olympic weightlifting';

// Each limit's check on a name not reviewed in content: true = not allowed.
const RULES = {
  impact: (n, e) => jumpy(n, e),
  pregnancy: (n, e) => jumpy(n, e) || BAD_KIND.has(e?.category) || liesDown(n, e)
    || /lying|supine|prone|bench press|floor press|crunch|sit.?up|v.?up|jack.?knife|hollow|dead ?bug|flutter|leg lift|bridge|hip thrust|pullover|skull|decline|hyperextension|back extension|superman|mountain climber|russian twist|ab roll|roll.?out|toes.?to.?bar|hanging|inverted|handstand|headstand|pike|scissor|bicycle|windshield|good morning|swing|\bclean|snatch|jerk|lunge|split squat|pistol|single.?leg|one.?leg|nordic|glute.?ham|reverse hyper|renegade|press sit|floor press|board press|chain press|jm press|neck press|tate press|bottoms up|cocoon|otis/i.test(n)
    || (/plank/i.test(n) && !/side|bear/i.test(n))
    || (/deadlift/i.test(n) && !/romanian|stiff/i.test(n))
    || (/\bfly|flye/i.test(n) && !/incline|cable|machine|butterfly|standing|seated|rear|reverse|bent/i.test(n))
    || (e?.equipment === 'barbell' && /squat|overhead|military|shoulder press/i.test(n))
    || (has(e, 'abdominals') && !isStretch(e) && !/pallof|side|bird dog|bear|woodchop|wood chop|standing/i.test(n)),
  knee: (n, e) => jumpy(n, e)
    || (!isStretch(e) && (has(e, 'quadriceps') || /squat|lunge|step.?up|pistol|leg press|leg extension|sissy|split|wall sit|nordic|glute.?ham/i.test(n))),
  ankle: (n, e) => jumpy(n, e)
    || (!isStretch(e) && (has(e, 'calves') || /lunge|split squat|step.?up|\brun|running|sprint|jog|treadmill|stair|calf|sled|prowler|farmer|carry|agility|shuffle/i.test(n))),
  hip: (n, e) => jumpy(n, e) || BAD_KIND.has(e?.category)
    || (!isStretch(e) && (has(e, 'adductors') || has(e, 'abductors') || /deadlift|good morning|lunge|split|step.?up|squat|pistol|abduct|adduct|hip thrust|swing|sumo|side.?lying leg|copenhagen/i.test(n))),
  lower_back: (n, e) => BAD_KIND.has(e?.category)
    || (!isStretch(e) && (has(e, 'lower back') || /deadlift|good morning|hyperextension|back extension|bent.?over|t-bar|pendlay|swing|\bclean|snatch|jerk|overhead press|military|push press|superman|atlas|rack pull|reverse hyper/i.test(n)))
    || (e?.equipment === 'barbell' && /squat|lunge|row/i.test(n)),
  shoulder: (n, e) => BAD_KIND.has(e?.category)
    || (!isStretch(e) && has(e, 'shoulders') && e?.force === 'push')
    || (!isStretch(e) && /parallel bars|bent press|cuban press|turkish get|halo|overhead|military|shoulder press|push press|behind the neck|arnold|handstand|pike|\bdips?\b|upright row|snatch|jerk|pull.?up|chin.?up|muscle.?up|pullover|\bfly|flye|front raise|lateral raise|bench press|chain press|board press|pin press|guillotine|decline|kipping|hanging|floor press|landmine press|wall walk/i.test(n)),
  elbow_wrist: (n, e) => BAD_KIND.has(e?.category)
    || (!isStretch(e) && (
      (/curl/i.test(n) && !/leg|hamstring|nordic|glute|hammer/i.test(n))
      || (has(e, 'biceps') && !/hammer/i.test(n))
      || (has(e, 'triceps') && !/pushdown|push-down/i.test(n))
      || has(e, 'forearms')
      || /skull|french press|pull.?up|chin.?up|muscle.?up|\bdips?\b|bench press|close.?grip|handstand|planche|wrist|kickback|hanging|farmer|bent.?over.*row|long bar row|upright row|renegade|\bclean|snatch/i.test(n))),
};

/** The person's rules, worked out once for a screen: the limits that are
 * on (safety.js swapLimits), whether expert moves are off (beginner level
 * or the beginner_only limit), and content's training.safety_swaps
 * ({ swaps, fine }). `level` is trainingSettings(data).level. */
export function safetyRules(data, today, safetySwaps, level = null) {
  return {
    limits: swapLimits(data, today),
    beginner: level === 'beginner' || gateOn(data, 'beginner_only', today),
    swaps: safetySwaps?.swaps || {},
    fine: safetySwaps?.fine || {},
  };
}

/** Why `name` isn't allowed for these rules: the limit ('pregnancy',
 * 'knee', 'impact'...), 'level' for an expert move a beginner shouldn't
 * get, or null when it is allowed. `entry` is its catalogue entry, when
 * there is one (muscles, category, level). */
export function blockedBy(rules, name, entry = null) {
  if (!rules || !name) return null;
  for (const why of rules.limits) {
    if (rules.swaps[why]?.[name]) return why;
    if ((rules.fine[why] || []).includes(name)) continue;
    if (RULES[why]?.(name, entry)) return why;
  }
  if (rules.beginner && entry?.level === 'expert') return 'level';
  return null;
}

/** Is `name` (with its catalogue entry, if any) allowed? */
export function allowedFor(rules, name, entry = null) {
  return !blockedBy(rules, name, entry);
}
