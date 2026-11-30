import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyProgress, migrate, starsFor, nextInOrder, skippedBefore, levelState, chapterState, withPart, withDone, furthest } from '../js/core/progress.js';

const ids = ['a', 'b', 'c', 'd', 'e'];

test('old progress ({ done }) is upgraded, and anything odd becomes empty progress', () => {
  const p = migrate({ done: { a: 100, b: 200 } });
  assert.equal(p.levels.a.done, true);
  assert.equal(p.levels.b.at, 200);
  assert.deepEqual(migrate(null), emptyProgress());
  assert.deepEqual(migrate('nonsense'), emptyProgress());
  const again = migrate(p);
  assert.deepEqual(again.levels, p.levels, 'reading the new shape keeps it');
});

test('stars: one per part done, at least one for a finished level, three at most', () => {
  let p = emptyProgress();
  assert.equal(starsFor(p.levels.a), 0);
  p = withPart(p, 'a', 'idea');
  assert.equal(starsFor(p.levels.a), 1);
  p = withPart(withPart(p, 'a', 'try'), 'a', 'quiz');
  assert.equal(starsFor(p.levels.a), 3);
  p = withPart(p, 'a', 'not-a-part');
  assert.equal(starsFor(p.levels.a), 3);
  p = withDone(emptyProgress(), 'b');
  assert.equal(starsFor(p.levels.b), 1, 'finishing earns a star even without parts');
});

test('next in order is the first unfinished level; null when everything is done', () => {
  let p = emptyProgress();
  assert.equal(nextInOrder(p, ids), 'a');
  p = withDone(withDone(p, 'a'), 'b');
  assert.equal(nextInOrder(p, ids), 'c');
  for (const id of ids) p = withDone(p, id);
  assert.equal(nextInOrder(p, ids), null);
});

test('nothing is locked, but jumping ahead marks the levels passed over as skipped', () => {
  let p = withDone(emptyProgress(), 'a');
  p = withDone(p, 'd'); // explored ahead: b and c were passed over
  assert.equal(furthest(p, ids), 3);
  assert.deepEqual(skippedBefore(p, ids, 'd'), ['b', 'c']);
  assert.equal(levelState(p, ids, 'a'), 'done');
  assert.equal(levelState(p, ids, 'b'), 'next', 'Continue still goes back to the first unfinished level');
  assert.equal(levelState(p, ids, 'c'), 'skipped');
  assert.equal(levelState(p, ids, 'd'), 'done');
  assert.equal(levelState(p, ids, 'e'), 'ahead');
  // Starting a level (a part done) counts as having been there.
  const started = withPart(emptyProgress(), 'c', 'idea');
  assert.equal(levelState(started, ids, 'b'), 'skipped');
});

test('a chapter adds up its levels and stars', () => {
  let p = withPart(withDone(emptyProgress(), 'a'), 'a', 'quiz');
  p = withDone(p, 'b');
  assert.deepEqual(chapterState(p, ['a', 'b', 'c']), { total: 3, done: 2, stars: 2, maxStars: 9, complete: false });
  assert.equal(chapterState(withDone(p, 'c'), ['a', 'b', 'c']).complete, true);
});

test('updates never change the progress they were given, and remember the last level', () => {
  const p = emptyProgress();
  const q = withPart(p, 'a', 'idea');
  assert.deepEqual(p, emptyProgress());
  assert.equal(q.last, 'a');
});
