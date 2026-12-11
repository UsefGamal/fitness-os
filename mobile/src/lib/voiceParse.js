// Voice logging (trendy pack): turn what the phone heard into numbers.
// Pure; the words come from the phone's own speech screen (store/voice.js).
// Nothing is logged from here: the screen fills the fields and the person
// still taps the tick or Save.

const SMALL = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

/** "one hundred and twenty two point five" -> "122.5"; digits stay as they are. */
export function wordsToNumbers(text) {
  const words = String(text || '').toLowerCase().replace(/[,]/g, ' ').replace(/(\d)\s*(kgs?|kilos?|kilograms?)\b/g, '$1 kg').split(/\s+/).filter(Boolean);
  const out = [];
  let n = null;
  let frac = null;
  const flush = () => { if (n !== null) out.push(frac !== null ? `${n}.${frac}` : String(n)); n = null; frac = null; };
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/[^a-z0-9.×-]/g, '');
    if (w in SMALL || w in TENS) {
      const v = SMALL[w] ?? TENS[w];
      if (frac !== null) { frac = `${frac}${v}`; continue; }
      if (n !== null && n % 10 === 0 && n % 100 !== 0 && v < 10 && w in SMALL) n += v;
      else if (n !== null && n >= 100 && n % 100 === 0) n += v;
      else { flush(); n = v; }
      continue;
    }
    if (w === 'hundred' && n !== null) { n *= 100; continue; }
    if (w === 'and' && n !== null && n >= 100 && words[i + 1] && (words[i + 1] in SMALL || words[i + 1] in TENS)) continue;
    if (w === 'point' && n !== null) { frac = ''; continue; }
    if (w === 'half' && n !== null && words[i - 1] === 'a' && words[i - 2] === 'and') { out.splice(-2, 2); n += 0.5; continue; }
    flush();
    out.push(w);
  }
  flush();
  // "62 and a half" said with digits.
  return out.join(' ').replace(/(\d+(?:\.\d+)?) and a half/g, (_, d) => String(Number(d) + 0.5)).replace(/(\d)\s*[x×]\s*(\d)/g, '$1 by $2')
    .replace(/(\d)\s*(?:kgs?|kilos?|kilograms?)\b/g, '$1 kg');
}

const NUM = '(\\d+(?:\\.\\d+)?)';

/** "100 kilos for 8", "8 reps at 60", "45 seconds" -> { kg, reps, secs } (only what was heard). */
export function parseSet(text) {
  const s = wordsToNumbers(text);
  const out = {};
  const kg = new RegExp(`${NUM}\\s*(?:kg|kilo)`).exec(s);
  const reps = new RegExp(`${NUM}\\s*(?:reps?|repetitions?|times)\\b`).exec(s);
  const secs = new RegExp(`${NUM}\\s*(?:seconds?|secs?|s)\\b`).exec(s);
  if (kg) out.kg = Number(kg[1]);
  if (reps) out.reps = Math.round(Number(reps[1]));
  if (secs) out.secs = Math.round(Number(secs[1]));
  // "100 by 8", "100 for 8": weight then reps.
  const pair = new RegExp(`${NUM}\\s*(?:kg)?\\s+(?:by|for|times)\\s+${NUM}`).exec(s);
  if (pair) {
    if (out.kg === undefined) out.kg = Number(pair[1]);
    if (out.reps === undefined) out.reps = Math.round(Number(pair[2]));
  }
  // A lone number: reps when small, kg when it has a decimal or is large.
  if (!Object.keys(out).length) {
    const lone = new RegExp(`^${NUM}$`).exec(s.trim());
    if (lone) { const v = Number(lone[1]); if (Number.isInteger(v) && v <= 30) out.reps = v; else out.kg = v; }
  }
  if (out.kg !== undefined && !(out.kg >= 0 && out.kg <= 500)) delete out.kg;
  if (out.reps !== undefined && !(out.reps >= 1 && out.reps <= 100)) delete out.reps;
  if (out.secs !== undefined && !(out.secs >= 5 && out.secs <= 3600)) delete out.secs;
  return out;
}

/** "chicken shawarma 600 calories 35 grams of protein" -> { name, kcal, protein }. */
export function parseFood(text) {
  const s = wordsToNumbers(text);
  const out = {};
  const kcal = new RegExp(`${NUM}\\s*(?:k?cals?|calories|kilocalories)\\b`).exec(s);
  const protein = new RegExp(`${NUM}\\s*(?:g|grams?)?\\s*(?:of\\s+)?protein\\b`).exec(s) || new RegExp(`protein\\s+(?:of\\s+)?${NUM}`).exec(s);
  if (kcal) out.kcal = Math.round(Number(kcal[1]));
  if (protein) out.protein = Math.round(Number(protein[1]));
  const name = s
    .replace(new RegExp(`${NUM}\\s*(?:k?cals?|calories|kilocalories)\\b`, 'g'), ' ')
    .replace(new RegExp(`${NUM}\\s*(?:g|grams?)?\\s*(?:of\\s+)?protein\\b`, 'g'), ' ')
    .replace(new RegExp(`protein\\s+(?:of\\s+)?${NUM}`, 'g'), ' ')
    .replace(/\b(with|and|about|around|roughly)\b/g, ' ')
    .replace(/\s+/g, ' ').trim();
  if (name) out.name = name.slice(0, 60).replace(/^\w/, (c) => c.toUpperCase());
  if (out.kcal !== undefined && !(out.kcal >= 1 && out.kcal <= 5000)) delete out.kcal;
  if (out.protein !== undefined && !(out.protein >= 0 && out.protein <= 300)) delete out.protein;
  return out;
}
