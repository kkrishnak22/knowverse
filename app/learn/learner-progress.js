// How far the learner has got, remembered in this browser.
//
// A lesson is a "level" on the journey map. Each level remembers which parts the learner did, and
// earns up to three stars:
//   ★ idea  watched the idea (the explanation)
//   ★ try   did it themselves (the game, the playground, the predict questions)
//   ★ quiz  passed the quiz at the end
// A level is done once the learner reaches its end, whatever the stars. Nothing is ever locked:
// the map only shows what is done, what comes next and what was skipped.
//
// Progress looks like { levels: { id: { done, at, parts: { idea, try, quiz } } }, last: id }.
// The questions below (isLevelDone, nextLevelToPlay…) take the progress as it is, so the tests can
// check the rules without a browser. Progress saved by the first Learn page ({ done: { id: time } })
// is upgraded when it is read.

import { readSaved, writeSaved } from '../shared/saved-in-this-browser.js';
import { announce } from '../shared/browser-words.js';

export const PROGRESS_SAVED_AS = 'snu.learn';
export const LEVEL_PARTS = ['idea', 'try', 'quiz'];

/** Progress for someone who has not started. */
export const noProgressYet = () => ({ levels: {}, last: '' });

/** Whatever was saved, in today's shape (the first version saved only `done`). */
export function upgradeOldProgress(saved) {
  const progress = noProgressYet();
  if (!saved || typeof saved !== 'object') return progress;
  for (const [id, when] of Object.entries(saved.done || {})) progress.levels[id] = { done: true, at: Number(when) || 0, parts: { idea: true } };
  for (const [id, level] of Object.entries(saved.levels || {})) {
    progress.levels[id] = { done: Boolean(level?.done), at: Number(level?.at) || 0, parts: { ...(level?.parts || {}) } };
  }
  progress.last = typeof saved.last === 'string' ? saved.last : '';
  return progress;
}

/** A level's stars: one for each part done. A finished level always has at least one. */
export function starsFor(level) {
  if (!level) return 0;
  const partsDone = LEVEL_PARTS.filter((part) => level.parts?.[part]).length;
  return level.done ? Math.max(1, partsDone) : partsDone;
}

export const isLevelDone = (progress, id) => Boolean(progress.levels[id]?.done);

/** The next level to play: the first one in order that is not done (null when all are done). */
export function nextLevelToPlay(progress, levelIds) {
  return levelIds.find((id) => !isLevelDone(progress, id)) ?? null;
}

/** The levels before this one that are not done: what the learner skipped to get here. */
export function levelsSkippedBefore(progress, levelIds, id) {
  const place = levelIds.indexOf(id);
  return place < 0 ? [] : levelIds.slice(0, place).filter((other) => !isLevelDone(progress, other));
}

/** How far along the learner has been: the place of the last level done or started, or -1. */
export function furthestLevelReached(progress, levelIds) {
  let furthest = -1;
  levelIds.forEach((id, place) => {
    const level = progress.levels[id];
    const wasStarted = level && (level.done || LEVEL_PARTS.some((part) => level.parts?.[part]));
    if (wasStarted) furthest = place;
  });
  return furthest;
}

/**
 * A level's state on the map: 'done'; 'next' (the first one not done, where Continue goes);
 * 'skipped' (not done, but the learner has been further along); or 'ahead'.
 */
export function stateOfLevel(progress, levelIds, id) {
  if (isLevelDone(progress, id)) return 'done';
  if (id === nextLevelToPlay(progress, levelIds)) return 'next';
  return levelIds.indexOf(id) < furthestLevelReached(progress, levelIds) ? 'skipped' : 'ahead';
}

/** A chapter in numbers: how many levels, how many done, its stars out of the most it can have. */
export function chapterSummary(progress, levelIds) {
  const done = levelIds.filter((id) => isLevelDone(progress, id)).length;
  const stars = levelIds.reduce((sum, id) => sum + starsFor(progress.levels[id]), 0);
  return { total: levelIds.length, done, stars, maxStars: levelIds.length * LEVEL_PARTS.length, complete: levelIds.length > 0 && done === levelIds.length };
}

const levelOrNew = (progress, id) => progress.levels[id] || { done: false, at: 0, parts: {} };

/** The progress with one more part done (a new copy; the old one is left as it was). */
export function withPartDone(progress, id, part) {
  if (!LEVEL_PARTS.includes(part)) return progress;
  const level = levelOrNew(progress, id);
  return { ...progress, last: id, levels: { ...progress.levels, [id]: { ...level, at: Date.now(), parts: { ...level.parts, [part]: true } } } };
}

/** The progress with a level marked finished, or not (a new copy). */
export function withLevelDone(progress, id, done = true) {
  const level = levelOrNew(progress, id);
  return { ...progress, last: id, levels: { ...progress.levels, [id]: { ...level, done, at: Date.now() } } };
}

// ---------- remembered in this browser ----------

export const readProgress = () => upgradeOldProgress(readSaved(PROGRESS_SAVED_AS, null));

/** Save the progress and tell every open page ('kv-progress-changed'). */
function saveProgress(progress) {
  writeSaved(PROGRESS_SAVED_AS, progress);
  announce('kv-progress-changed');
  return progress;
}

export const markPartDone = (id, part) => saveProgress(withPartDone(readProgress(), id, part));
export const markLevelDone = (id, done = true) => saveProgress(withLevelDone(readProgress(), id, done));

/** Remember the level the learner was last on. */
export function rememberLastLevel(id) {
  const progress = readProgress();
  if (progress.last !== id) saveProgress({ ...progress, last: id });
}
