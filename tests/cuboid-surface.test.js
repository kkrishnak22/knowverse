// The cuboid lesson block's box: the shape must match the textbook, or every picture is wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FACES, EDGES, CUT_GROUPS, FORMULA_MODES, FORMULA_STAGES,
  cornersOfTheBox, facesWhileOpening, whichWayItPoints, twinOf,
  areaOfFace, derivationFor, unrolledFourWalls, predictChoicesFor,
} from '../app/lesson-blocks/cuboid-surface/box-shape.js';
import { drawTheBox } from '../app/lesson-blocks/cuboid-surface/box-drawing.js';
import { CUBOID_WORDS } from '../app/lesson-blocks/cuboid-surface/cuboid-words.js';

const BOOK_BOX = { l: 5, b: 3, h: 2 };
const near = (a, b) => Math.abs(a - b) < 1e-9;

test('a cuboid has 6 faces, 12 edges and 8 corners', () => {
  assert.equal(FACES.length, 6);
  assert.equal(EDGES.length, 12);
  assert.equal(Object.keys(cornersOfTheBox(BOOK_BOX)).length, 8);
  for (const edge of EDGES) assert.equal(edge.faces.length, 2, `${edge.name} joins two faces`);
});

test('every face of the closed box points outwards', () => {
  const middle = [2.5, 1, 1.5];
  for (const face of facesWhileOpening(BOOK_BOX, 0)) {
    const pointing = whichWayItPoints(face.points);
    const centre = [0, 1, 2].map((axis) => face.points.reduce((sum, point) => sum + point[axis], 0) / 4);
    const outwards = [0, 1, 2].reduce((sum, axis) => sum + pointing[axis] * (centre[axis] - middle[axis]), 0);
    assert.ok(outwards > 0, `${face.name} points out of the box`);
  }
});

test('each face has a twin of the same size opposite it', () => {
  for (const face of FACES) {
    const twin = twinOf(face);
    assert.notEqual(twin, face);
    assert.deepEqual([...twin.sides].sort(), [...face.sides].sort(), `${face.name} and ${twin.name} are the same size`);
  }
});

test('the book cuts 7 edges and keeps 5 folds', () => {
  assert.deepEqual(CUT_GROUPS.flatMap((group) => group.edges).length, 7);
  assert.deepEqual(EDGES.filter((edge) => !edge.isACut).map((edge) => edge.name).sort(), ['AB', 'EF', 'EH', 'FG', 'GH']);
});

test('the open box lies flat in the plane of EFGH, laid out like the book', () => {
  const net = facesWhileOpening(BOOK_BOX, 1);
  for (const face of net) for (const point of face.points) assert.ok(near(point[2], 0), `${face.name} lies flat`);
  const lowest = (face, axis) => Math.min(...face.points.map((point) => point[axis]));
  const highest = (face, axis) => Math.max(...face.points.map((point) => point[axis]));
  const byName = Object.fromEntries(net.map((face) => [face.id, face]));
  assert.ok(near(lowest(byName.top, 1), 2) && near(highest(byName.top, 1), 5), 'HGCD sits above EFGH');
  assert.ok(near(highest(byName.left, 0), 0) && near(lowest(byName.left, 0), -3), 'AEHD sits to the left');
  assert.ok(near(lowest(byName.right, 0), 5) && near(highest(byName.right, 0), 8), 'FBCG sits to the right');
  assert.ok(near(highest(byName.bottom, 1), 0) && near(lowest(byName.bottom, 1), -3), 'ABFE sits below');
  assert.ok(near(highest(byName.front, 1), -3) && near(lowest(byName.front, 1), -5), 'DCBA sits below ABFE');
});

test('TSA, LSA, and Open-Top derivations compute exact Class 9 formulas and 4-stage progressions', () => {
  const sizes = [BOOK_BOX, { l: 8, b: 1, h: 4 }, { l: 4, b: 4, h: 4 }];
  for (const size of sizes) {
    const { l, b, h } = size;
    const expected = {
      tsa: 2 * (l * b + b * h + h * l),
      lsa: 2 * h * (l + b),
      'open-top': l * b + 2 * h * (l + b),
    };
    const expectedFaceCount = { tsa: 6, lsa: 4, 'open-top': 5 };
    for (const mode of FORMULA_MODES) {
      const result = derivationFor(mode, size);
      assert.equal(result.totalValue, expected[mode], `${mode} total for ${l}x${b}x${h}`);
      assert.equal(result.includedFaces.length, expectedFaceCount[mode]);
      assert.deepEqual(result.steps.map((s) => s.id), FORMULA_STAGES);
      for (const step of result.steps) {
        assert.equal(step.value, expected[mode]);
        assert.equal(step.unit, 'cm²');
        assert.ok(step.formulaTemplate.length > 0 && step.substituted.includes(String(expected[mode])));
      }
      const termSum = result.terms.reduce((sum, term) => sum + term.total, 0);
      assert.equal(termSum, expected[mode]);
    }
  }
});

test('unrolledFourWalls forms a continuous 2(l + b) by h rectangle matching LSA', () => {
  for (const size of [BOOK_BOX, { l: 8, b: 1, h: 4 }]) {
    const strip = unrolledFourWalls(size);
    const expectedLsa = 2 * size.h * (size.l + size.b);
    assert.equal(strip.totalWidth, 2 * (size.l + size.b));
    assert.equal(strip.height, size.h);
    assert.equal(strip.area, expectedLsa);
    assert.equal(strip.walls.length, 4);
    assert.equal(strip.walls.reduce((sum, w) => sum + w.area, 0), expectedLsa);
    let cursor = 0;
    for (const wall of strip.walls) {
      assert.equal(wall.x0, cursor);
      assert.equal(wall.x1 - wall.x0, wall.width);
      assert.equal(wall.y1 - wall.y0, size.h);
      cursor = wall.x1;
    }
    assert.equal(cursor, strip.totalWidth);
  }
});

test('predictChoicesFor produces 4 distinct sorted choices with one exact answer', () => {
  for (const size of [BOOK_BOX, { l: 1, b: 1, h: 1 }, { l: 2, b: 2, h: 2 }, { l: 7, b: 3, h: 5 }]) {
    for (const mode of FORMULA_MODES) {
      const { answer, choices } = predictChoicesFor(mode, size);
      assert.equal(choices.length, 4);
      const values = choices.map((c) => c.value);
      assert.equal(new Set(values).size, 4, 'all 4 choices are unique');
      assert.deepEqual([...values].sort((a, b) => a - b), values, 'choices are sorted');
      const correct = choices.filter((c) => c.reasonKey === 'correct');
      assert.equal(correct.length, 1);
      assert.equal(correct[0].value, answer);
    }
  }
});

function assertSameShape(a, b, path = '') {
  for (const [k, v] of Object.entries(a)) {
    const p = `${path}${k}`;
    assert.ok(k in b, `Telugish is missing "${p}"`);
    assert.equal(typeof b[k], typeof v, `"${p}" has the same type`);
    if (v && typeof v === 'object') assertSameShape(v, b[k], `${p}.`);
  }
}

test('CUBOID_WORDS has full English and Telugish parity', () => {
  assertSameShape(CUBOID_WORDS.en, CUBOID_WORDS.te);
  assertSameShape(CUBOID_WORDS.te, CUBOID_WORDS.en);
});

test('areaOfFace and drawTheBox handle unrolled 4 walls without throwing', () => {
  const strip = unrolledFourWalls(BOOK_BOX);
  for (const wall of strip.walls) {
    assert.equal(areaOfFace(wall, BOOK_BOX), wall.area, `${wall.id} areaOfFace matches wall.area`);
  }
  assert.equal(areaOfFace({ area: 42 }, BOOK_BOX), 42);
  assert.equal(areaOfFace({}, BOOK_BOX), 0);

  const makeMockNode = (tag) => {
    const node = { tag, nodeType: 1, attrs: {}, children: [] };
    node.setAttribute = (k, v) => { node.attrs[k] = v; };
    node.append = (...items) => { node.children.push(...items); };
    node.replaceChildren = (...items) => { node.children = items; };
    return node;
  };
  const prevDocument = globalThis.document;
  globalThis.document = {
    createElementNS: (_ns, tag) => makeMockNode(tag),
    createTextNode: (text) => ({ nodeType: 3, text }),
  };
  try {
    const area = makeMockNode('svg');
    const drawn = drawTheBox(
      area,
      { size: BOOK_BOX, view: { turn: 0, tilt: 0 }, opened: 0, unrollWalls: true },
      { face: (face) => ({ look: 'is-coloured', label: String(areaOfFace(face, BOOK_BOX)), tappable: true }) },
    );
    assert.equal(drawn.faces.length, 4);
    const rects = area.children.filter((child) => child.tag === 'rect');
    assert.equal(rects.length, 4);
    assert.deepEqual(rects.map((r) => r.attrs['data-piece']), ['face:front', 'face:right', 'face:back', 'face:left']);
  } finally {
    if (prevDocument === undefined) delete globalThis.document;
    else globalThis.document = prevDocument;
  }
});

// ---------- the newer parts: paint, compare boxes, squares, hints ----------
import { paintUsed, PAINTS } from '../app/lesson-blocks/cuboid-surface/paint-the-box.js';
import { BOXES_TO_COMPARE, QUESTIONS, REAL_BOXES, surfaceAreaOf, spaceInsideOf } from '../app/lesson-blocks/cuboid-surface/compare-the-boxes.js';
import { squaresOn } from '../app/lesson-blocks/cuboid-surface/face-squares.js';

test('painting every face uses exactly the total surface area, and the 3 front faces use half', () => {
  for (const size of [BOOK_BOX, { l: 7, b: 2, h: 4 }]) {
    const all = Object.fromEntries(FACES.map((face) => [face.id, PAINTS[0]]));
    const { used, needed } = paintUsed(all, size);
    assert.equal(used, 2 * (size.l * size.b + size.b * size.h + size.h * size.l));
    assert.equal(used, needed);
    assert.equal(paintUsed({ top: 'sky', front: 'sky', right: 'sky' }, size).used * 2, needed, 'one face of each twin pair is half');
  }
});

test('each face is covered by l × b style 1 cm squares, adding up to the surface area', () => {
  const total = FACES.reduce((sum, face) => sum + squaresOn(face, BOOK_BOX), 0);
  assert.equal(total, 62);
  assert.equal(squaresOn(FACES.find((face) => face.id === 'top'), BOOK_BOX), 15);
});

test('the compare questions are true: same paper different space, then same space different paper', () => {
  const { A, B, C } = BOXES_TO_COMPARE;
  assert.equal(surfaceAreaOf(A), 52);
  assert.equal(surfaceAreaOf(B), 52);
  assert.notEqual(spaceInsideOf(A), spaceInsideOf(B));
  assert.equal(spaceInsideOf(A), 24);
  assert.equal(spaceInsideOf(C), 24);
  assert.equal(surfaceAreaOf(C), 68);
  assert.deepEqual(QUESTIONS.map((question) => question.answer), ['same', 'C']);
  assert.equal(surfaceAreaOf(REAL_BOXES.brick), 846, 'a 19 × 9 × 9 cm brick (IS 1077)');
  assert.equal(surfaceAreaOf(REAL_BOXES.cube), 96, 'a 4 cm cube is 6 × 16');
});

test('every hint list has three hints, in both languages', () => {
  const lists = (words) => [
    ...Object.values(words.countHints.guess), words.countHints.tap, words.countHints.hidden, words.countHints.done,
    ...Object.values(words.twinsHints), ...Object.values(words.cutHints), ...Object.values(words.paintHints),
    ...Object.values(words.formulaHints), words.compareHints,
  ];
  for (const language of ['en', 'te']) {
    for (const list of lists(CUBOID_WORDS[language])) {
      assert.equal(list.length, 3, `${language}: ${list[0]}`);
      for (const hint of list) assert.ok(typeof hint === 'string' && hint.length > 10);
    }
  }
});

test('every Box Lab option starts as one of its own choices, and has its name and line in both languages', async () => {
  const { SETTINGS, startingSettings } = await import('../app/lesson-blocks/cuboid-surface/game-settings.js');
  const starting = startingSettings();
  for (const option of SETTINGS.flatMap((group) => group.options)) {
    if (option.kind === 'pick') assert.ok(option.choices.includes(starting[option.name]), option.name);
    else assert.equal(typeof starting[option.name], 'boolean', option.name);
    for (const language of ['en', 'te']) {
      const words = CUBOID_WORDS[language];
      assert.ok(words.optionNames[option.name] && words.optionSays[option.name], `${language}: ${option.name}`);
      for (const choice of option.choices || []) assert.ok(words.optionChoices[choice], `${language}: ${choice}`);
    }
  }
  assert.equal(starting.sound, false, 'sound stays off until a teacher or student turns it on');
});

test('every Box Lab task has a name, a goal and a finding, and the end card has one line per task', () => {
  const tasks = ['count', 'twins', 'cut', 'paint', 'formula', 'compare'];
  for (const language of ['en', 'te']) {
    const words = CUBOID_WORDS[language];
    for (const task of tasks) for (const part of ['name', 'goal', 'found']) assert.ok(words.tasks[task][part], `${language}: ${task}.${part}`);
    assert.equal(words.endFindings.length, tasks.length, language);
    assert.equal(words.labHowTo.length, 3, language);
  }
});

test('the floor under the box has lines a whole number of cm apart, and covers more than the box', async () => {
  const { floorStep, floorLines } = await import('../app/lesson-blocks/cuboid-surface/floor-grid.js');
  assert.equal(floorStep(12), 1, 'the book box: a line every cm');
  assert.equal(floorStep(60), 5, 'a 30 cm shoebox: every 5 cm');
  const lines = floorLines({ l: 5, b: 3, h: 2 });
  const xs = lines.flatMap(([from, to]) => [from[0], to[0]]);
  assert.ok(Math.min(...xs) < 0 && Math.max(...xs) > 5, 'reaches past both ends of the box');
  assert.ok(lines.every(([from, to]) => from[1] === 0 && to[1] === 0), 'every line lies on the ground');
});

test('box lab: every colour set has its swatch words in both languages', async () => {
  const { COLOUR_SETS } = await import('../app/lesson-blocks/cuboid-surface/game-settings.js');
  assert.ok(COLOUR_SETS.length >= 9);
  for (const language of ['en', 'te']) {
    for (const set of COLOUR_SETS) {
      assert.ok(CUBOID_WORDS[language].colourSetHints[set], `${language}: ${set} hint`);
      assert.ok(CUBOID_WORDS[language].optionChoices[set], `${language}: ${set} name`);
    }
  }
});

test('box lab: every part of the lab has a guide with a title, what it does and one thing to try', () => {
  for (const language of ['en', 'te']) {
    for (const name of ['topBar', 'steps', 'views', 'look', 'colours', 'apart', 'task', 'size', 'space']) {
      const guide = CUBOID_WORDS[language].guides[name];
      assert.ok(guide.title && guide.says && guide.tryThis, `${language}: ${name}`);
    }
  }
});

test('box lab: the paper meter works out TSA, the four walls and the open-top box', async () => {
  const { paperFor } = await import('../app/lesson-blocks/cuboid-surface/box-size-panel.js');
  assert.deepEqual(paperFor({ l: 5, b: 3, h: 2 }), { tsa: 62, lsa: 32, open: 47 });
  assert.deepEqual(paperFor({ l: 1, b: 1, h: 1 }), { tsa: 6, lsa: 4, open: 5 });
});

test('box lab: the turn it suggests is the shortest one, and it really brings a hidden part into sight', async () => {
  const { shortestTurnToSee, turnNeededThisWay, partsInSight, WAYS_TO_TURN } = await import('../app/lesson-blocks/cuboid-surface/which-way-to-turn.js');
  const { facesTurnedAway } = await import('../app/lesson-blocks/cuboid-surface/box-camera.js');
  const size = { l: 5, b: 3, h: 2 };
  let checked = 0;
  for (let turn = -3; turn <= 3; turn += 0.5) {
    for (let tilt = -1.2; tilt <= 1.2; tilt += 0.4) {
      const box = { size, view: { turn, tilt }, opened: 0 };
      for (const kind of ['faces', 'edges', 'corners']) {
        const hidden = (() => {
          const inSight = partsInSight(facesTurnedAway(box))[kind];
          const every = partsInSight(new Set())[kind];
          return every.filter((name) => !inSight.includes(name));
        })();
        if (!hidden.length) continue;
        const plan = shortestTurnToSee(box, kind, hidden);
        assert.ok(plan, `a way to turn from ${turn}, ${tilt}`);
        const nowInSight = partsInSight(facesTurnedAway({ ...box, view: plan.view }))[kind];
        assert.ok(hidden.some((name) => nowInSight.includes(name)), `turning ${plan.way} shows a hidden ${kind} (from ${turn}, ${tilt})`);
        // a finer search in every way finds nothing clearly shorter
        for (const way of WAYS_TO_TURN) {
          const fine = turnNeededThisWay(box, kind, hidden, way, 0.01);
          if (fine !== null) assert.ok(plan.by <= fine + 0.051, `${way.way} needs ${fine}, suggested ${plan.way} needs ${plan.by}`);
        }
        checked += 1;
      }
    }
  }
  assert.ok(checked > 50);
});

test('after a task, "Next task" goes forward in order, and round to the start only after the last', async () => {
  const { nextTaskAfter } = await import('../app/lesson-blocks/cuboid-surface/parts-to-show.js');
  const names = ['count', 'twins', 'cut', 'paint', 'formula', 'compare'];
  assert.equal(nextTaskAfter(names, new Set(['cut']), 'cut'), 'paint'); // jumped straight to task 3: on to 4, not back to 1
  assert.equal(nextTaskAfter(names, new Set(['cut', 'paint', 'formula', 'compare']), 'compare'), 'count');
  assert.equal(nextTaskAfter(names, new Set(['count', 'twins', 'paint']), 'twins'), 'cut');
  assert.equal(nextTaskAfter(names, new Set(names), 'compare'), undefined);
});

test('the prediction asks about a different box than the one drawn, so its answer is not already on screen', async () => {
  const { boxToPredict } = await import('../app/lesson-blocks/cuboid-surface/derive-the-formula.js');
  const drawn = { l: 5, b: 3, h: 2 };
  for (let sample = 0; sample < 8; sample += 1) {
    const asked = boxToPredict(sample, drawn);
    assert.notDeepEqual({ l: asked.l, b: asked.b, h: asked.h }, drawn);
  }
});

test('filling a face of the net with squares: one square, then its row, then row by row, ending at l × b', async () => {
  const { squaresOfAFace, whenEachSquareAppears } = await import('../app/lesson-blocks/cuboid-surface/explain-the-area.js');
  for (const face of FACES) {
    const squares = squaresOfAFace(face, BOOK_BOX);
    assert.equal(squares.along * squares.rows, areaOfFace(face, BOOK_BOX), `${face.id}: the squares cover its area`);
    const times = whenEachSquareAppears(squares);
    assert.equal(times.length, squares.along * squares.rows);
    assert.ok(times.every((time, place) => place === 0 || time >= times[place - 1]), `${face.id}: squares never appear out of order`);
    assert.ok(times[1] === undefined || times[1] > 0, `${face.id}: the first square appears alone`);
    if (squares.rows > 1) assert.equal(times[squares.along], times[2 * squares.along - 1], `${face.id}: the second row appears all at once`);
  }
  const top = squaresOfAFace(FACES.find((face) => face.id === 'top'), BOOK_BOX);
  assert.deepEqual([top.along, top.alongLetter, top.rows, top.rowsLetter], [5, 'l', 3, 'b'], 'the top is 5 along l, in 3 rows along b');
  const book = { top: 'l × b', bottom: 'l × b', front: 'l × h', back: 'l × h', left: 'b × h', right: 'b × h' };
  for (const face of FACES) {
    const { alongLetter, rowsLetter } = squaresOfAFace(face, BOOK_BOX);
    assert.equal(`${alongLetter} × ${rowsLetter}`, book[face.id], `${face.id}: rows follow the book's order`);
  }
});
