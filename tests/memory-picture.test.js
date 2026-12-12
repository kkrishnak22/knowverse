// The memory picture's plan (app/lesson-blocks/memory-picture/plan.js): which values get a block, where name tags and
// values stand, and how the platforms fit around them. Mistakes here would not crash; the picture
// would just quietly show the wrong thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { valuesToShow, placeTheNameTags, spotForSlot, firstFreeSlot, fingerprintOf, platformsAround } from '../app/lesson-blocks/memory-picture/plan.js';
import { hoverTextForAValue } from '../app/lesson-blocks/memory-picture/looks.js';

// x = [1, [2]]; y = 1   (the list's first item is the same 1 that y names; its second is a list)
const step = {
  frames: [{ name: 'global', vars: [['x', 'L'], ['y', 'one']] }],
  heap: {
    L: { kind: 'list', repr: '[1, [2]]', items: ['one', 'inner'] },
    inner: { kind: 'list', repr: '[2]', items: ['two'] },
    one: { kind: 'int', repr: '1' },
    two: { kind: 'int', repr: '2' },
  },
};

test('named values get a block; a value inside a list gets one only if it is named or holds values itself', () => {
  const { shown, insideLinks } = valuesToShow(step);
  assert.deepEqual([...shown].sort(), ['L', 'inner', 'one']);
  assert.deepEqual(insideLinks, [{ from: 'L', slot: 0, to: 'one' }, { from: 'L', slot: 1, to: 'inner' }]);
});

test('name tags: one row per name, a title over each frame only when a function is running', () => {
  const alone = placeTheNameTags(step.frames);
  assert.equal(alone.titles.length, 0);
  assert.deepEqual(alone.tags.map((tag) => tag.key), ['0:global:x', '0:global:y']);
  assert.ok(alone.tags[1].z > alone.tags[0].z, 'each tag stands in front of the one before');

  const inACall = placeTheNameTags([...step.frames, { name: 'double', vars: [['n', 'one']] }]);
  assert.deepEqual(inACall.titles.map((title) => title.words), ['global', 'double()  call']);
  assert.ok(inACall.titles[1].z > inACall.tags[1].z && inACall.titles[1].z < inACall.tags[2].z, "the call's title sits between the two rows");
});

test('values fill the first free slot, five to a column', () => {
  assert.equal(firstFreeSlot([]), 0);
  assert.equal(firstFreeSlot([0, 1, 3]), 2);
  assert.equal(spotForSlot(4).x, spotForSlot(0).x);
  assert.ok(spotForSlot(5).x > spotForSlot(4).x, 'the sixth value starts a new column');
});

test("a block's fingerprint changes when a value inside it changes", () => {
  const grown = { ...step.heap, inner: { ...step.heap.inner, repr: '[2, 3]' } };
  assert.notEqual(fingerprintOf(step.heap.L, step.heap), fingerprintOf(step.heap.L, grown));
});

test('the platforms fit around their pieces, share one back edge, and the camera sees both', () => {
  const names = [{ x: -3.55, z: -2.45, width: 1.7 }];
  const values = [{ x: 0.9, z: -2.4, width: 1.3, depth: 0.9 }, { x: 0.9, z: 2.8, width: 2.6, depth: 1 }];
  const plan = platformsAround(names, values);
  assert.equal(plan.names.z - plan.names.depth / 2, plan.values.z - plan.values.depth / 2);
  assert.ok(plan.values.x + plan.values.width / 2 >= 0.9 + 1.3, 'the values platform reaches past its widest piece');
  assert.ok(plan.values.depth > 2.8 + 2.4, 'and is deep enough for both rows');
  assert.ok(plan.aim.x > plan.names.x && plan.aim.x < plan.values.x);
  const empty = platformsAround([], []);
  assert.ok(empty.names.width >= 2.9 && empty.values.width >= 3.2, 'empty platforms keep a sensible size');
});

test('hover words say what a value is, and which names point to it', () => {
  assert.equal(hoverTextForAValue({ kind: 'int', repr: '1' }, ['y']), '1 is an int: a whole number. Named: y.');
  assert.equal(hoverTextForAValue({ kind: 'none', repr: 'None' }, []), 'None means "no value".');
});
