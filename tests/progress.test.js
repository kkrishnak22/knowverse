import test from 'node:test';
import assert from 'node:assert/strict';
import { noProgressYet, upgradeOldProgress, starsFor, nextLevelToPlay, levelsSkippedBefore, stateOfLevel, chapterSummary, withPartDone, withLevelDone, furthestLevelReached } from '../app/learn/learner-progress.js';

const ids = ['a', 'b', 'c', 'd', 'e'];

test('old progress ({ done }) is upgraded, and anything odd becomes empty progress', () => {
  const p = upgradeOldProgress({ done: { a: 100, b: 200 } });
  assert.equal(p.levels.a.done, true);
  assert.equal(p.levels.b.at, 200);
  assert.deepEqual(upgradeOldProgress(null), noProgressYet());
  assert.deepEqual(upgradeOldProgress('nonsense'), noProgressYet());
  const again = upgradeOldProgress(p);
  assert.deepEqual(again.levels, p.levels, 'reading the new shape keeps it');
});

test('stars: one per part done, at least one for a finished level, three at most', () => {
  let p = noProgressYet();
  assert.equal(starsFor(p.levels.a), 0);
  p = withPartDone(p, 'a', 'idea');
  assert.equal(starsFor(p.levels.a), 1);
  p = withPartDone(withPartDone(p, 'a', 'try'), 'a', 'quiz');
  assert.equal(starsFor(p.levels.a), 3);
  p = withPartDone(p, 'a', 'not-a-part');
  assert.equal(starsFor(p.levels.a), 3);
  p = withLevelDone(noProgressYet(), 'b');
  assert.equal(starsFor(p.levels.b), 1, 'finishing earns a star even without parts');
});

test('next in order is the first unfinished level; null when everything is done', () => {
  let p = noProgressYet();
  assert.equal(nextLevelToPlay(p, ids), 'a');
  p = withLevelDone(withLevelDone(p, 'a'), 'b');
  assert.equal(nextLevelToPlay(p, ids), 'c');
  for (const id of ids) p = withLevelDone(p, id);
  assert.equal(nextLevelToPlay(p, ids), null);
});

test('nothing is locked, but jumping ahead marks the levels passed over as skipped', () => {
  let p = withLevelDone(noProgressYet(), 'a');
  p = withLevelDone(p, 'd'); // explored ahead: b and c were passed over
  assert.equal(furthestLevelReached(p, ids), 3);
  assert.deepEqual(levelsSkippedBefore(p, ids, 'd'), ['b', 'c']);
  assert.equal(stateOfLevel(p, ids, 'a'), 'done');
  assert.equal(stateOfLevel(p, ids, 'b'), 'next', 'Continue still goes back to the first unfinished level');
  assert.equal(stateOfLevel(p, ids, 'c'), 'skipped');
  assert.equal(stateOfLevel(p, ids, 'd'), 'done');
  assert.equal(stateOfLevel(p, ids, 'e'), 'ahead');
  // Starting a level (a part done) counts as having been there.
  const started = withPartDone(noProgressYet(), 'c', 'idea');
  assert.equal(stateOfLevel(started, ids, 'b'), 'skipped');
});

test('a chapter adds up its levels and stars', () => {
  let p = withPartDone(withLevelDone(noProgressYet(), 'a'), 'a', 'quiz');
  p = withLevelDone(p, 'b');
  assert.deepEqual(chapterSummary(p, ['a', 'b', 'c']), { total: 3, done: 2, stars: 2, maxStars: 9, complete: false });
  assert.equal(chapterSummary(withLevelDone(p, 'c'), ['a', 'b', 'c']).complete, true);
});

test('updates never change the progress they were given, and remember the last level', () => {
  const p = noProgressYet();
  const q = withPartDone(p, 'a', 'idea');
  assert.deepEqual(p, noProgressYet());
  assert.equal(q.last, 'a');
});
