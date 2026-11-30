// Learning progress, kept in this browser (localStorage 'snu.learn').
//
// A lesson is a "level" on the journey map. Each level remembers which parts the learner did and
// earns up to three stars:
//   ★ idea  watched the idea (the explanation)
//   ★ try   did it themselves (the game, the playground, the predict questions)
//   ★ quiz  passed the quiz at the end
// A level is done once the learner finishes it (reaches its end), whatever the stars. Nothing is
// ever locked: the map only shows what is done, what is next in order and what was skipped.
//
// The pure helpers take the progress object, so tests can check the rules without a browser.
// Old progress ({ done: { id: time } }, from the first Learn screen) is upgraded on read.

import { lsGet, lsSet } from './store.js';

export const PROGRESS_KEY = 'snu.learn';
export const PARTS = ['idea', 'try', 'quiz'];

/** A fresh, empty progress object. */
export const emptyProgress = () => ({ levels: {}, last: '' });

/** Upgrade whatever is stored into the current shape (older versions stored only `done`). */
export function migrate(raw) {
  const p = emptyProgress();
  if (!raw || typeof raw !== 'object') return p;
  for (const [id, at] of Object.entries(raw.done || {})) p.levels[id] = { done: true, at: Number(at) || 0, parts: { idea: true } };
  for (const [id, level] of Object.entries(raw.levels || {})) {
    p.levels[id] = { done: Boolean(level?.done), at: Number(level?.at) || 0, parts: { ...(level?.parts || {}) } };
  }
  p.last = typeof raw.last === 'string' ? raw.last : '';
  return p;
}

/** Stars for a level: one per part done; a finished level always has at least one. */
export function starsFor(level) {
  if (!level) return 0;
  const n = PARTS.filter((k) => level.parts?.[k]).length;
  return level.done ? Math.max(1, n) : n;
}

export const isDone = (p, id) => Boolean(p.levels[id]?.done);

/** The next level in order: the first one not done (or null when every level is done). */
export function nextInOrder(p, ids) {
  return ids.find((id) => !isDone(p, id)) ?? null;
}

/** Levels before `id` (in order) that are not done: what the learner skipped to get here. */
export function skippedBefore(p, ids, id) {
  const at = ids.indexOf(id);
  return at < 0 ? [] : ids.slice(0, at).filter((x) => !isDone(p, x));
}

/** How far along the path the learner has been: the last level (index) done or started, or -1. */
export function furthest(p, ids) {
  let at = -1;
  ids.forEach((id, i) => {
    const level = p.levels[id];
    if (level && (level.done || PARTS.some((k) => level.parts?.[k]))) at = i;
  });
  return at;
}

/**
 * A level's state on the map: 'done'; 'next' (the first unfinished one, where Continue goes);
 * 'skipped' (unfinished, but the learner has already been further along); or 'ahead'.
 */
export function levelState(p, ids, id) {
  if (isDone(p, id)) return 'done';
  if (id === nextInOrder(p, ids)) return 'next';
  return ids.indexOf(id) < furthest(p, ids) ? 'skipped' : 'ahead';
}

/** A chapter's summary: how many levels, how many done, its stars out of the maximum. */
export function chapterState(p, ids) {
  const done = ids.filter((id) => isDone(p, id)).length;
  const stars = ids.reduce((sum, id) => sum + starsFor(p.levels[id]), 0);
  return { total: ids.length, done, stars, maxStars: ids.length * PARTS.length, complete: ids.length > 0 && done === ids.length };
}

/** Record a part done (returns a new progress object). */
export function withPart(p, id, part) {
  if (!PARTS.includes(part)) return p;
  const level = p.levels[id] || { done: false, at: 0, parts: {} };
  return { ...p, last: id, levels: { ...p.levels, [id]: { ...level, at: Date.now(), parts: { ...level.parts, [part]: true } } } };
}

/** Mark a level finished, or not (returns a new progress object). */
export function withDone(p, id, done = true) {
  const level = p.levels[id] || { done: false, at: 0, parts: {} };
  return { ...p, last: id, levels: { ...p.levels, [id]: { ...level, done, at: Date.now() } } };
}

// ---------- this browser ----------

export const loadProgress = () => migrate(lsGet(PROGRESS_KEY, null));
const save = (p) => (lsSet(PROGRESS_KEY, p), document.dispatchEvent(new CustomEvent('kv-progress-changed')), p);

export const markPart = (id, part) => save(withPart(loadProgress(), id, part));
export const setDone = (id, done = true) => save(withDone(loadProgress(), id, done));
export const setLast = (id) => {
  const p = loadProgress();
  if (p.last !== id) save({ ...p, last: id });
};
