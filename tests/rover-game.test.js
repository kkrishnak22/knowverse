import test from 'node:test';
import assert from 'node:assert/strict';
import { blocked, simulate, route, parseProgram, shortestRoute, groups, lineCount, toPython, report } from '../app/lesson-blocks/rover-game/game-rules.js';
import { MISSIONS, DEFINITION } from '../app/lesson-blocks/rover-game/missions.js';
import { TEACH } from '../app/lesson-blocks/rover-game/explain-walkthrough.js';

test('every mission can be solved, collecting the sample on the way', () => {
  for (const m of MISSIONS) {
    const route = shortestRoute(m);
    assert.ok(route.length, `${m.title} has a solution`);
    const r = simulate(m, route);
    assert.ok(r.reached && r.gotSample && !r.crashed, `${m.title}: the shortest route works`);
  }
});

test('mission 2 can be solved with exactly the commands it hands out', () => {
  const m = MISSIONS[1];
  const route = shortestRoute(m);
  assert.deepEqual([...route].sort(), [...m.pool].sort());
});

test('the definition has one slot per mission, in order', () => {
  assert.deepEqual(DEFINITION.filter((p) => typeof p === 'number'), [0, 1, 2, 3]);
  assert.equal(MISSIONS.length, 4);
  MISSIONS.forEach((m) => assert.ok(m.part && m.check.options[m.check.answer]));
});

test('blocked: map edges and rocks', () => {
  const m = MISSIONS[0];
  assert.equal(blocked(m, -1, 0), true);
  assert.equal(blocked(m, 5, 0), true);
  assert.equal(blocked(m, 2, 3), true);
  assert.equal(blocked(m, 2, 2), false);
});

test('simulate: turning changes direction only', () => {
  const r = simulate(MISSIONS[0], ['right', 'right', 'right', 'right']);
  assert.deepEqual(r.end, { x: 0, y: 4, d: 0 });
  assert.equal(r.steps.length, 4);
  assert.ok(r.steps.every((s) => s.event === 'turn'));
});

test('simulate: stops at the first crash and reports what was hit', () => {
  const r = simulate(MISSIONS[0], ['right', 'forward', 'forward', 'forward']);
  // From (0,4) facing east: (1,4) is clear, (2,4) clear… check against the real rocks instead.
  const m = MISSIONS[0];
  const crash = simulate(m, ['forward', 'right', 'forward']); // up to (0,3), then east into the rock at (1,3)
  assert.equal(crash.crashed, true);
  assert.equal(crash.steps.at(-1).event, 'crash');
  assert.deepEqual(crash.steps.at(-1).hit, [1, 3]);
  assert.deepEqual(crash.end, { x: 0, y: 3, d: 1 });
  assert.equal(r.crashed, false);
});

test('simulate: driving off the map is its own event', () => {
  const r = simulate(MISSIONS[0], ['left', 'forward']);
  assert.equal(r.steps.at(-1).event, 'offmap');
});

test('simulate: the sample counts once', () => {
  const r = simulate(MISSIONS[0], ['forward', 'forward']);
  assert.equal(r.gotSample, true);
  assert.equal(r.steps[1].sample, true);
});

test('parse: commands, forward(n), comments and blank lines', () => {
  const p = parseProgram('# plan\nforward(3)\n\nright()\nforward()');
  assert.equal(p.ok, true);
  assert.deepEqual(p.cmds.map((c) => c.cmd), ['forward', 'forward', 'forward', 'right', 'forward']);
  assert.deepEqual(p.cmds.map((c) => c.line), [1, 1, 1, 3, 4]);
  assert.equal(p.lines, 3);
});

test('parse: plain English is rejected and flagged as English', () => {
  const p = parseProgram('go to the flag');
  assert.equal(p.ok, false);
  assert.equal(p.error.line, 0);
  assert.equal(p.error.plainEnglish, true);
});

test('parse: helpful hints for near misses', () => {
  assert.match(parseProgram('Forward()').error.hint, /capital letters/);
  assert.match(parseProgram('forward').error.hint, /brackets: forward\(\)/);
  assert.match(parseProgram('left(2)').error.hint, /does not take a number/);
  assert.match(parseProgram('forward(0)').error.hint, /1 to 20/);
});

test('groups, lineCount and toPython', () => {
  const cmds = ['forward', 'forward', 'forward', 'right', 'right', 'forward'];
  assert.deepEqual(groups(cmds), [['forward', 3], ['right', 2], ['forward', 1]]);
  assert.equal(lineCount(cmds), 4);
  assert.equal(toPython(cmds).split('\n').slice(3).join('|'), 'forward(3)|right()|right()|forward()');
});

test('report: plain checks, no points', () => {
  const m = MISSIONS[0];
  const route = shortestRoute(m);
  const items = report(m, simulate(m, route), { cmds: route, runs: 1, lines: 0 });
  assert.equal(items.length, 3);
  assert.ok(items.every((i) => i.ok));
  assert.ok(items.every((i) => !/star|point|xp/i.test(i.text)));
});

test('the route preview follows the program: legs, where it stops, which way it faces', () => {
  const m = MISSIONS[0];
  const cmds = shortestRoute(m);
  const r = route(m, cmds);
  assert.equal(r.legs.length, cmds.filter((c) => c === 'forward').length, 'one leg per forward');
  assert.deepEqual(r.legs[0].from, [m.start[0], m.start[1]], 'it starts at the rover');
  for (let i = 1; i < r.legs.length; i++) assert.deepEqual(r.legs[i].from, r.legs[i - 1].to, 'legs join up');
  assert.deepEqual([r.end.x, r.end.y], m.goal);
  assert.equal(r.blocked, null);
  assert.ok(r.reached);
});

test('the route preview shows turning on the spot and where a move would fail', () => {
  const m = MISSIONS[0];
  const turned = route(m, ['right']);
  assert.equal(turned.legs.length, 0, 'a turn draws no leg');
  assert.equal(turned.end.d, (m.start[2] + 1) % 4, 'but the end shows the new heading');
  // Mission 1 has a rock: right, forward, left, forward runs into it (the sweep uses the same program).
  const crash = route(m, ['right', 'forward', 'left', 'forward', 'forward']);
  assert.ok(crash.blocked && !crash.blocked.offMap, 'it shows where it would hit the rock');
  assert.deepEqual(crash.blocked.from, [crash.end.x, crash.end.y], 'it stops in front of the rock');
  const off = route(m, ['left', ...Array(m.n).fill('forward')]);
  assert.ok(off.blocked?.offMap, 'driving off the edge is marked as off the map');
});

test('the background-built terrain matches the scene’s height function', async () => {
  const { terrainData, makeHeight, TERRAIN_SIZE, TERRAIN_SEGS } = await import('../app/lesson-blocks/rover-game/mars-landscape-heights.js');
  const n = MISSIONS[0].n;
  const t = terrainData(n);
  const side = TERRAIN_SEGS + 1;
  assert.equal(t.heights.length, side * side);
  assert.equal(t.normals.length, side * side * 3);
  assert.equal(t.colors.length, side * side * 3);
  const h = makeHeight(n);
  const cell = TERRAIN_SIZE / TERRAIN_SEGS;
  for (const [ix, iz] of [[0, 0], [TERRAIN_SEGS / 2, TERRAIN_SEGS / 2], [100, 250], [TERRAIN_SEGS, TERRAIN_SEGS]]) {
    const x = ix * cell - TERRAIN_SIZE / 2;
    const z = iz * cell - TERRAIN_SIZE / 2;
    assert.ok(Math.abs(t.heights[iz * side + ix] - h(x, z)) < 1e-4, `height at (${ix}, ${iz}) is where objects are stood`);
  }
  for (let i = 0; i < side * side; i += 997) assert.ok(t.normals[i * 3 + 1] > 0, 'normals point up');
  assert.ok(Math.abs(h(0, 0)) < 0.1, 'the mission grid is nearly flat');
});

test('automatic quality steps down when slow, tries better after a smooth while, and stops retrying what failed', async () => {
  const { nextQuality, QUALITY } = await import('../app/lesson-blocks/rover-game/automatic-picture-quality.js');
  const st = { level: 0, best: 0, smoothWindows: 0, probing: false };
  const feed = (ms) => (st.level = nextQuality(st, ms));
  feed(40);
  assert.equal(st.level, 1, 'slow frames: one step cheaper');
  feed(40);
  feed(16);
  assert.equal(st.level, 2, 'stays once smooth');
  for (let i = 0; i < 9; i++) feed(16); // with the window above: 10 smooth windows in a row
  assert.equal(st.level, 1, 'after a smooth while it tries one level better');
  feed(30);
  assert.equal(st.level, 2, 'that try was slow: back down');
  for (let i = 0; i < 40; i++) feed(16);
  assert.equal(st.level, 2, 'and it never retries the level that failed');
  for (let i = 0; i < 20; i++) feed(60);
  assert.equal(st.level, QUALITY.length - 1, 'never below the cheapest level');
  const fast = { level: 0, best: 0, smoothWindows: 0, probing: false };
  for (let i = 0; i < 30; i++) fast.level = nextQuality(fast, 16.7);
  assert.equal(fast.level, 0, 'a fast machine keeps full quality');
});

test('every Explain step has captions in both languages and a Telugu-script line for the Telugu voice', () => {
  assert.equal(TEACH.length, MISSIONS.length);
  for (const [mi, steps] of TEACH.entries()) {
    for (const [si, s] of steps.entries()) {
      const where = `mission ${mi + 1} step ${si + 1}`;
      assert.ok(s.en && s.te && s.say, `${where} is missing en, te or say`);
      assert.match(s.say, /[ఀ-౿]/, `${where}: say must be Telugu script`);
      assert.ok(!/[A-Za-z]{3,}/.test(s.say), `${where}: say has English letters; the Telugu voice reads Telugu script only`);
    }
  }
});

test('Explain teaches each mission\'s idea first: hook, guess, key word, the real rover, a prediction; every line in three forms', async () => {
  const { IDEA } = await import('../app/lesson-blocks/rover-game/explain-walkthrough.js');
  const { SCENE_NAMES } = await import('../app/lesson-blocks/rover-game/idea-explainer.js');
  const telugu = /[ఀ-౿]/;
  assert.equal(IDEA.length, MISSIONS.length);
  for (const [mi, beats] of IDEA.entries()) {
    assert.ok(beats[0].headline, `mission ${mi + 1} opens with a hook (a problem in big words)`);
    assert.ok(beats.some((b) => b.try?.kind === 'guess'), `mission ${mi + 1} lets the player guess before any answer`);
    assert.ok(beats.some((b) => b.key), `mission ${mi + 1} names its one key word`);
    for (const [bi, b] of beats.entries()) {
      const where = `idea ${mi + 1}.${bi + 1}`;
      assert.ok(SCENE_NAMES.includes(b.scene), `${where}: scene "${b.scene}" does not exist`);
      assert.ok(b.title?.en && b.title?.te, `${where}: needs a chapter title in both languages`);
      assert.ok(b.en && b.te && b.say, `${where} is missing en, te or say`);
      assert.match(b.say, telugu, `${where}: say must be Telugu script`);
      assert.ok(!/[A-Za-z]{3,}/.test(b.say), `${where}: say has English letters; the Telugu voice reads Telugu script only`);
      if (b.headline) assert.ok(b.headline.en?.length === 2 && b.headline.te?.length === 2, `${where}: a hook has two lines in each language`);
      if (b.key) {
        // The key word lands when the voice says it, so it must be in the caption.
        assert.ok(b.en.toLowerCase().includes(b.key.en.toLowerCase()), `${where}: "${b.key.en}" is not in the English line`);
        assert.ok(b.te.toLowerCase().includes(b.key.te.toLowerCase()), `${where}: "${b.key.te}" is not in the Telugish line`);
      }
      if (b.cmds) assert.ok(!simulate(MISSIONS[mi], b.cmds).reached, `${where}: an idea scene must not solve the mission`);
      if (!b.try) continue;
      const { kind, options = [] } = b.try;
      assert.ok(options.every((o) => o.id && o.en && o.te), `${where}: every option needs an id, en and te`);
      if (kind === 'guess') {
        assert.equal(options.filter((o) => o.ok).length, 1, `${where}: one best guess`);
        assert.ok(options.every((o) => o.why?.en && o.why?.te), `${where}: every guess gets its own reply in both languages`);
        continue;
      }
      assert.ok(b.try.right?.en && b.try.right?.te && b.try.wrong?.en && b.try.wrong?.te, `${where}: right and wrong feedback in both languages`);
      if (kind === 'pick') assert.equal(options.filter((o) => o.ok).length, 1, `${where}: exactly one right option`);
      else {
        assert.equal(kind, 'map', `${where}: unknown try kind`);
        const sim = simulate(MISSIONS[mi], [...b.try.setup, ...b.try.cmds]);
        assert.deepEqual([sim.end.x, sim.end.y], b.try.answer, `${where}: the answer must be where the rover really stops`);
        assert.ok(!sim.crashed && !sim.reached, `${where}: the prediction neither crashes nor solves the mission`);
      }
    }
  }
});
