// One search match for exercise lists (red-team UX F3): "push up",
// "pushups", "rdl", "ohp", "db press", "curls" and "neutral grip" all find
// what a gym person means. Offline and small: lowercase, punctuation and
// spaces ignored, plural "s" dropped, a short alias list.

const ALIASES = {
  rdl: 'romanian deadlift',
  sldl: 'stiff leg deadlift',
  ohp: 'overhead press',
  bss: 'bulgarian split squat',
  db: 'dumbbell',
  dumbell: 'dumbbell',
  bb: 'barbell',
  kb: 'kettlebell',
  ez: 'ez bar',
  ng: 'neutral grip',
  hg: 'hammer grip',
  tva: 'transverse abdominis',
  pushup: 'push up',
  pullup: 'pull up',
  chinup: 'chin up',
  situp: 'sit up',
  bw: 'bodyweight',
};

/** "squats" -> "squat", "crunches" -> "crunch"; "press" stays. */
function stem(w) {
  if (w.length > 4 && /(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 2 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

/** The words of a text as search sees them. */
export function searchWords(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean)
    .flatMap((w) => (ALIASES[w] || ALIASES[stem(w)] || w).split(' '))
    .map(stem);
}

/** Does `text` match the query? Every word of the query must appear, with
 * spaces ignored, so "push up" finds "Push-up" and "pushup" too. */
export function matchesSearch(query, text) {
  const q = searchWords(query);
  if (!q.length) return true;
  const joined = searchWords(text).join('');
  return q.every((w) => joined.includes(w));
}
