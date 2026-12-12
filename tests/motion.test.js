import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameLoop, MOVING, MOVING_GENTLY, RESTING } from '../app/shared/motion/frame-loop.js';
import { chooseLabelsThatFit } from '../app/shared/motion/name-placement.js';
import { whereTheCopyIs } from '../app/shared/motion/flying-copies.js';
import { createTimeline, Interrupted, SLOW_MODE_STRETCH } from '../app/shared/motion/timeline.js';
import { createFilmClock } from '../app/shared/motion/film-clock.js';

/** A hand-turned clock in place of the browser's frames, so the loop can be tested without a browser. */
function fakeClock() {
  let queue = [];
  let now = 0;
  const tab = { hidden: false };
  return {
    tab,
    theTab: { isHidden: () => tab.hidden, whenShownOrHidden() {} },
    beforeTheNextFrame: (doThis) => (queue.push(doThis), () => (queue = [])),
    pending: () => queue.length,
    tick(ms = 16.7) {
      now += ms;
      const run = queue;
      queue = [];
      run.forEach((fn) => fn(now));
    },
  };
}

test('an idle loop requests no frames until woken', () => {
  const clock = fakeClock();
  const loop = createFrameLoop(clock);
  let calls = 0;
  const t = loop.add(() => (calls++, RESTING));
  clock.tick();
  assert.equal(calls, 1);
  assert.equal(clock.pending(), 0, 'no frame requested once idle');
  clock.tick();
  assert.equal(calls, 1);
  t.wake();
  assert.equal(clock.pending(), 1);
  clock.tick();
  assert.equal(calls, 2);
});

test('the loop says whether it is moving, so ?audit can tell a page that never rests', () => {
  const clock = fakeClock();
  const loop = createFrameLoop(clock);
  let state = MOVING_GENTLY;
  const drawer = loop.add(() => state);
  assert.equal(loop.isMoving, true);
  clock.tick();
  assert.equal(loop.isMoving, true, 'motion for show keeps it moving');
  state = RESTING;
  clock.tick(40);
  assert.equal(loop.isMoving, false, 'still once every drawer rests');
  drawer.wake();
  assert.equal(loop.isMoving, true);
});

test('an active ticker runs every frame and receives real elapsed time', () => {
  const clock = fakeClock();
  const loop = createFrameLoop(clock);
  const dts = [];
  loop.add((dt) => (dts.push(dt), MOVING));
  clock.tick(16);
  clock.tick(8);
  clock.tick(400); // a stall is clamped so animations never jump
  assert.equal(dts.length, 3);
  assert.equal(dts[1], 8);
  assert.equal(dts[2], 50);
});

test('ambient-only work is held to a reduced frame rate', () => {
  const clock = fakeClock();
  const loop = createFrameLoop(clock);
  let calls = 0;
  loop.add(() => (calls++, MOVING_GENTLY));
  for (let i = 0; i < 60; i++) clock.tick(16.7); // one second at 60 Hz
  assert.ok(calls >= 28 && calls <= 32, `about 30 calls, got ${calls}`);
});

test('nothing runs while the tab is hidden', () => {
  const clock = fakeClock();
  const loop = createFrameLoop(clock);
  let calls = 0;
  loop.add(() => (calls++, MOVING));
  clock.tick();
  clock.tab.hidden = true;
  clock.tick();
  clock.tick();
  assert.equal(calls, 1);
});

test('removing the last ticker stops the loop', () => {
  const clock = fakeClock();
  const loop = createFrameLoop(clock);
  const t = loop.add(() => MOVING);
  clock.tick();
  t.remove();
  assert.equal(loop.size, 0);
  assert.equal(clock.pending(), 0);
});

test('labels: higher priority wins an overlap', () => {
  const shown = chooseLabelsThatFit([
    { x: 0, y: 0, w: 100, h: 16, priority: 1 },
    { x: 50, y: 4, w: 100, h: 16, priority: 5 },
    { x: 400, y: 0, w: 100, h: 16, priority: 1 },
  ]);
  assert.deepEqual(shown, [false, true, true]);
});

test('labels: forced labels always show and block others', () => {
  const shown = chooseLabelsThatFit([
    { x: 0, y: 0, w: 100, h: 16, priority: 9 },
    { x: 20, y: 0, w: 100, h: 16, priority: 1, force: true },
  ]);
  assert.deepEqual(shown, [false, true]);
});

test('labels: boxes closer than the gap count as overlapping', () => {
  const boxes = [
    { x: 0, y: 0, w: 100, h: 16, priority: 2 },
    { x: 102, y: 0, w: 100, h: 16, priority: 1 },
  ];
  assert.deepEqual(chooseLabelsThatFit(boxes, 4), [true, false]);
  assert.deepEqual(chooseLabelsThatFit(boxes, 1), [true, true]);
});

test('labels: placement scales to thousands of boxes', () => {
  const boxes = Array.from({ length: 5000 }, (_, i) => ({ x: (i % 100) * 30, y: Math.floor(i / 100) * 10, w: 60, h: 14, priority: i % 7 }));
  const start = performance.now();
  const shown = chooseLabelsThatFit(boxes);
  assert.ok(performance.now() - start < 200, 'under 200 ms for 5,000 labels');
  // No two shown labels overlap.
  const kept = boxes.filter((_, i) => shown[i]);
  for (let i = 0; i < kept.length; i += 37) {
    for (const o of kept) {
      if (o === kept[i]) continue;
      const hit = kept[i].x < o.x + o.w && o.x < kept[i].x + kept[i].w && kept[i].y < o.y + o.h && o.y < kept[i].y + kept[i].h;
      assert.ok(!hit, 'shown labels never overlap');
    }
  }
});

// ---------- timeline (scripted demos) ----------


/** Let pending promise callbacks run. */
const flush = () => new Promise((r) => setTimeout(r, 0));
function timeline() {
  const clock = fakeClock();
  const tl = createTimeline(createFrameLoop(clock));
  const run = async (ms, step = 16) => {
    for (let t = 0; t < ms; t += step) clock.tick(step), await flush();
  };
  return { tl, run, clock };
}

test('a wait resolves after its time and reports progress up to 1', async () => {
  const { tl, run } = timeline();
  tl.start();
  const seen = [];
  let done = false;
  tl.wait(100, (k) => seen.push(k)).then(() => (done = true));
  await run(80);
  assert.equal(done, false);
  await run(40);
  assert.equal(done, true);
  assert.equal(seen.at(-1), 1);
  assert.ok(seen.every((k, i) => i === 0 || k >= seen[i - 1]), 'progress never goes back');
});

test('pause holds time; slow mode stretches it', async () => {
  const { tl, run } = timeline();
  tl.start();
  let done = false;
  tl.wait(100).then(() => (done = true));
  tl.pause();
  await run(300);
  assert.equal(done, false, 'nothing moves while paused');
  tl.resume();
  await run(120);
  assert.equal(done, true);

  tl.setMode('slow');
  done = false;
  tl.wait(100).then(() => (done = true));
  await run(120);
  assert.equal(done, false, `slow mode takes ${SLOW_MODE_STRETCH.toFixed(2)}× as long`);
  await run(60);
  assert.equal(done, true);
});

test('a paused timeline goes idle (no frames asked for) and carries on when resumed', async () => {
  const { tl, run, clock } = timeline();
  tl.start();
  let done = false;
  tl.wait(100).then(() => (done = true));
  await run(40);
  tl.pause();
  await run(100);
  assert.equal(clock.pending(), 0, 'no frame asked for while paused');
  tl.resume();
  assert.ok(clock.pending() > 0, 'resuming wakes the wait');
  await run(80);
  assert.equal(done, true, 'the wait finishes with the time it had left');
});

test('step mode holds reading pauses open until Next', async () => {
  const { tl, run } = timeline();
  tl.start();
  tl.setMode('step');
  let outcome = null;
  tl.wait(50, null, { hold: true }).then(() => (outcome = 'ok'), (e) => (outcome = e.reason));
  await run(500);
  assert.equal(outcome, null);
  tl.next();
  await flush();
  assert.equal(outcome, 'next');
});

test('cancel rejects every pending wait and every later one', async () => {
  const { tl, clock } = timeline();
  tl.start();
  const a = tl.wait(1000);
  const b = tl.wait(1000);
  tl.cancel();
  for (const p of [a, b, tl.wait(10)]) await assert.rejects(p, (e) => e instanceof Interrupted && e.reason === 'cancel');
  clock.tick();
  assert.equal(clock.pending(), 0, 'no frames left running');
});

test('play runs beats in order; Next and Previous jump and re-apply earlier beats', async () => {
  const { tl, run } = timeline();
  tl.start();
  const log = [];
  const beat = (n) => ({ run: async () => (log.push(`run ${n}`), await tl.wait(100)), setup: () => log.push(`setup ${n}`) });
  const jumps = [];
  const playing = tl.play([beat(1), beat(2), beat(3)], { onJump: (i) => jumps.push(i) });
  await run(150); // beat 1 done, beat 2 started
  tl.next(); // skip beat 2
  await flush();
  tl.prev(); // back from 3 to 2
  await run(400);
  await playing;
  assert.deepEqual(jumps, [2, 1]);
  assert.deepEqual(log, ['run 1', 'run 2', 'setup 1', 'setup 2', 'run 3', 'setup 1', 'run 2', 'run 3']);
});

test('a Next pressed between waits still moves on (it is not lost)', async () => {
  const { tl, run } = timeline();
  tl.start();
  const log = [];
  const playing = tl.play([
    { run: async () => { log.push('a'); tl.next(); await tl.wait(1000); log.push('a end'); } },
    { run: async () => log.push('b') },
  ]);
  await run(50);
  await playing;
  assert.deepEqual(log, ['a', 'b']);
});

test('a broken beat rejects play with the real error', async () => {
  const { tl } = timeline();
  tl.start();
  await assert.rejects(tl.play([{ run: async () => { throw new TypeError('boom'); } }]), TypeError);
});

// ---------- flights (a copy gliding from one place to another) ----------

test('a flight starts at the source, ends exactly on the target and arcs upwards', () => {
  const from = { x: 0, y: 100, scale: 0.5 };
  const to = { x: 200, y: 100 };
  assert.deepEqual(whereTheCopyIs(0, from, to), { x: 0, y: 100, scale: 0.5, opacity: 1 });
  const end = whereTheCopyIs(1, from, to);
  assert.ok(Math.abs(end.x - 200) < 1e-9 && Math.abs(end.y - 100) < 1e-9 && end.scale === 1);
  assert.ok(whereTheCopyIs(0.5, from, to).y < 100, 'it lifts in the middle');
  assert.ok(100 - whereTheCopyIs(0.5, from, { x: 5000, y: 100 }).y <= 40, 'the arc is capped');
  assert.ok(whereTheCopyIs(1, from, to, { leave: true }).opacity < 0.2, 'a leaving copy fades');
  assert.deepEqual(whereTheCopyIs(2, from, to), end, 'progress past 1 stays at the end');
});

test('a hold (pointer on the caption) pauses until released; Space-resume and Next win over it', async () => {
  const { tl, run } = timeline();
  tl.start();
  let done = false;
  tl.wait(100).then(() => (done = true), () => {});
  tl.hold('hover');
  await run(300);
  assert.equal(done, false, 'held while the pointer rests on it');
  tl.release('hover');
  await run(120);
  assert.equal(done, true, 'moving away continues');

  tl.pause();
  tl.hold('hover');
  tl.release('hover');
  assert.equal(tl.paused, true, 'leaving the caption does not undo the viewer’s own pause');
  tl.hold('hover');
  tl.resume();
  assert.equal(tl.paused, false, 'an explicit resume ends the hold too');
  tl.hold('hover');
  tl.next();
  assert.equal(tl.paused, false, 'Next ends the hold');
});

test('until waits for the viewer, cleans up after itself, and Next or cancel interrupt it', async () => {
  const { tl } = timeline();
  tl.start();
  let finish = null;
  let cleaned = 0;
  let done = false;
  tl.until((d) => ((finish = d), () => cleaned++)).then(() => (done = true));
  await flush();
  assert.equal(done, false, 'it waits as long as the viewer takes');
  finish();
  await flush();
  assert.equal(done, true);
  assert.equal(cleaned, 1, 'the listeners are removed once done');

  let why = null;
  tl.until(() => () => cleaned++).catch((e) => (why = e.reason));
  tl.next();
  await flush();
  assert.equal(why, 'next');
  assert.equal(cleaned, 2, 'an interrupted try-it still removes its listeners');

  tl.start();
  why = null;
  tl.until(() => () => cleaned++).catch((e) => (why = e.reason));
  tl.cancel();
  await flush();
  assert.equal(why, 'cancel');
  assert.equal(cleaned, 3);
});

// ---------- the film clock (app/shared/motion/film-clock.js): films jump to any moment, already posed ----------

test('a film clock passes real frames through to its tickers', async () => {
  const clock = fakeClock();
  const film = createFilmClock(createFrameLoop(clock));
  const tl = createTimeline(film);
  tl.start();
  let done = false;
  tl.wait(100).then(() => (done = true));
  for (let t = 0; t < 120; t += 16) clock.tick(16), await flush();
  assert.equal(done, true);
  assert.ok(film.now >= 100, 'film time moved with real time');
});

test('fastForwardUntil runs a chain of waits ahead to the asked moment, without real frames', async () => {
  const clock = fakeClock();
  const film = createFilmClock(createFrameLoop(clock));
  const tl = createTimeline(film);
  tl.start();
  let shot = 0;
  const poses = [];
  (async () => {
    for (let i = 1; i <= 5; i++) {
      await tl.wait(1000, (k) => poses.push([i, k]));
      shot = i;
    }
  })().catch(() => {}); // cancelled at the end of the test
  const met = await film.fastForwardUntil(() => shot >= 3);
  assert.equal(met, true);
  assert.equal(shot, 3, 'stopped right after shot 3 ended');
  assert.equal(film.fastForwarding, false);
  assert.ok(poses.some(([i, k]) => i === 3 && k === 1), 'every wait reached its end pose on the way');
  assert.ok(film.now >= 3000 && film.now < 3200, `film time is about 3 s (${film.now})`);
  tl.cancel();
});

test('fastForwardUntil gives up after max film time and says so', async () => {
  const clock = fakeClock();
  const film = createFilmClock(createFrameLoop(clock));
  const tl = createTimeline(film);
  tl.start();
  tl.wait(1e9).catch(() => {});
  const met = await film.fastForwardUntil(() => false, { max: 500 });
  assert.equal(met, false);
  tl.cancel();
});
