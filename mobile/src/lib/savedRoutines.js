// Saved plans (friend feedback, Dec 2026). When someone switches plans,
// the plan they leave is kept in data.program.saved if they made it their
// own (built workouts, edited exercises or moved days), so nothing they
// built is lost and they can switch back to it from Routines. Saving is
// automatic; there is no save button. Pure; savedRoutines.test.js.

import { activeBlock, templateSchedule, WEEKDAYS } from './plan.js';

const PREFIX = 'saved_';

export const isSavedId = (id) => String(id || '').startsWith(PREFIX);

export function savedRoutines(data) {
  const list = data?.program?.saved;
  return Array.isArray(list) ? list : [];
}

/** The block's sessions with its exercise edits folded in. */
export function foldedSessions(block) {
  const overrides = block?.overrides || {};
  return (block?.sessions || []).map((s) => (overrides[s.key] ? { ...s, exercises: overrides[s.key] } : s));
}

function sameWeek(a, b) {
  return WEEKDAYS.every((d) => (a.find((e) => e.day === d)?.session ?? 'rest') === (b.find((e) => e.day === d)?.session ?? 'rest'));
}

/** True when the person changed the block away from where it started: a
 * built workout on a day of the week, an edited workout or a moved day. A
 * built workout on no day doesn't count: it comes along to the next plan
 * anyway (ownToCarry), so a plan isn't saved only for carrying it. */
export function madeOwn(block, content) {
  if (!block) return false;
  const custom = new Set((block.sessions || []).filter((s) => s.custom).map((s) => s.key));
  if ((block.schedule || []).some((e) => custom.has(e.session))) return true;
  if (Object.keys(block.overrides || {}).length) return true;
  return Boolean(block.schedule) && !sameWeek(block.schedule, templateSchedule(block, content));
}

function snapshot(block) {
  return {
    schedule: (block.schedule || []).map((d) => ({ ...d })),
    sessions: structuredClone(foldedSessions(block)),
  };
}

function nameOf(block, content) {
  const T = content.training;
  const r = (T.routines || []).find((x) => x.id === block.template_id);
  const name = r?.name || (block.template_id === T.trainer_plan.id ? T.trainer_plan.name : null) || 'My plan';
  // Its week may no longer have the template's day count ("Full body, 3 days").
  return name.replace(/,\s*\d+\s*days?$/i, '');
}

const sameShape = (a, b) => JSON.stringify(a.sessions) === JSON.stringify(b.sessions) && sameWeek(a.schedule, b.schedule);

/** Keep the running plan in the saved list before leaving it. A plan that
 * came from a saved one updates that entry; an unchanged ready-made plan
 * is not saved (it is still in the list); the same version saved twice is
 * kept once. */
export function saveOnLeave(data, content, today) {
  const block = activeBlock(data);
  if (!block) return data;
  const saved = savedRoutines(data);
  const fromSaved = isSavedId(block.template_id);
  if (!fromSaved && !madeOwn(block, content)) return data;
  const snap = snapshot(block);
  if (!snap.schedule.length) snap.schedule = templateSchedule(block, content).map((d) => ({ ...d }));
  let next;
  const at = fromSaved ? saved.findIndex((s) => s.id === block.template_id) : saved.findIndex((s) => s.from === block.template_id && sameShape(s, snap));
  if (at >= 0) {
    next = saved.map((s, i) => (i === at ? { ...s, ...snap, saved_on: today } : s));
  } else {
    // Never reuse a number an older block still points at.
    const ids = [...saved.map((s) => s.id), ...(data.program.blocks || []).map((b) => b.template_id).filter(isSavedId)];
    const n = ids.reduce((m, id) => Math.max(m, Number(String(id).replace(/\D/g, '')) || 0), 0) + 1;
    next = [...saved, { id: `${PREFIX}${n}`, name: (block.name || '').replace(/,\s*\d+\s*days?$/i, '') || nameOf(block, content), from: fromSaved ? null : block.template_id, saved_on: today, ...snap }];
  }
  return { ...data, program: { ...data.program, saved: next } };
}

/** A saved plan in the shape startRoutine() takes, or null. */
export function savedAsRoutine(data, id) {
  const s = savedRoutines(data).find((r) => r.id === id);
  if (!s) return null;
  return {
    id: s.id,
    name: s.name,
    about: null,
    level: null,
    place: 'gym',
    days: s.schedule.filter((d) => d.session !== 'rest').length,
    schedule: s.schedule,
    program: s.sessions,
    saved: true,
    saved_on: s.saved_on,
    from: s.from || null,
  };
}

/** Delete a saved plan. The running block keeps its own copy. */
export function deleteSaved(data, id) {
  const saved = savedRoutines(data);
  if (!saved.some((s) => s.id === id)) return data;
  return { ...data, program: { ...data.program, saved: saved.filter((s) => s.id !== id) } };
}

/** The new plan's sessions with the workouts the person built on the
 * running block brought along. They come without days (the new plan's week
 * stays as it is). A built workout the new plan already has by name is
 * replaced by the one being carried (the newer version), keeping its key
 * and days; a key the new plan already uses gets a new one. `keys` maps
 * each carried workout's old key to its key in the new plan. */
export function withOwn(data, program) {
  const block = activeBlock(data);
  const sessions = structuredClone(program);
  const used = new Set(sessions.map((s) => s.key));
  const keys = {};
  for (const s of foldedSessions(block).filter((x) => x.custom)) {
    const twin = sessions.findIndex((p) => p.custom && p.label === s.label);
    if (twin >= 0) {
      keys[s.key] = sessions[twin].key;
      sessions[twin] = { ...structuredClone(s), key: sessions[twin].key };
      continue;
    }
    let key = s.key;
    if (used.has(key)) {
      let n = 1;
      while (used.has(`my_${n}`)) n += 1;
      key = `my_${n}`;
    }
    used.add(key);
    keys[s.key] = key;
    sessions.push({ ...structuredClone(s), key });
  }
  return { sessions, keys };
}
