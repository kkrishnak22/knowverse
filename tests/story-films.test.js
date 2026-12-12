// The course map's stories (app/learn/story-films/film-scripts.js): the script and the camera's maths.
// The film itself (app/learn/story-films/play-a-film.js) needs WebGL; these are the parts that can be silently wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { STORIES, storyForTheLesson, voiceClipName, cameraBetweenShots, ease, isAGoodCut, heightOfTheFrame, whichWayTheShotFaces, SHOT_SIZES } from '../app/learn/story-films/film-scripts.js';
import { fingerprintOf } from '../app/notes/lesson-parts.js';


const story = storyForTheLesson('programming/what-is-programming/instructions');

test('lesson 1 (Instructions) has a story, and every beat has words in both languages', () => {
  assert.ok(story, 'mission 1 has a story');
  for (const s of Object.values(STORIES)) {
    assert.ok(existsSync(`notes/${Object.keys(STORIES).find((k) => STORIES[k] === s)}.md`), `${s.id} belongs to a real lesson`);
    for (const b of s.beats) {
      for (const lang of ['en', 'te']) {
        assert.ok(b.big?.[lang]?.trim(), `${s.id}/${b.id}: big caption in ${lang}`);
        assert.ok(b.say?.[lang]?.trim(), `${s.id}/${b.id}: subtitle in ${lang}`);
      }
    }
  }
});

test('the player acts out every shot of the list (no shot without its action)', () => {
  const shots = readFileSync('app/learn/story-films/shots.js', 'utf8');
  for (const sh of story.shots) assert.match(shots, new RegExp(`\\b(async ${sh.id}\\(|${sh.id}: \\()`), `app/learn/story-films/shots.js acts out shot "${sh.id}"`);
});

test('the commands the rover runs are the program the cards spell', () => {
  const run = story.beats.find((b) => b.flash);
  assert.deepEqual(run.flash, ['forward()', 'left()', 'forward()']);
});

test('every beat has a voice clip that says exactly its English subtitle', () => {
  const path = 'app/learn/story-films/voice/voice.json';
  assert.ok(existsSync(path), 'npm run voice -- --stories has been run');
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  story.beats.forEach((b, i) => {
    const clip = manifest.clips[voiceClipName(story, i)];
    assert.ok(clip, `clip for beat ${b.id}`);
    assert.equal(clip.key, fingerprintOf(b.say.en), `clip ${b.id} matches its subtitle (re-record after editing the words)`);
    assert.ok(clip.seconds > 1, `clip ${b.id} has a length`);
    assert.ok(existsSync(`app/learn/story-films/voice/${clip.file}`), `${clip.file} exists`);
  });
});

test('a shot blend starts and ends exactly on its two shots', () => {
  const a = { pos: [0, 10, 0], look: [0, 0, 0], fov: 16, offset: 1 };
  const b = { pos: [40, 2, 30], look: [5, 1, 5], fov: 28, offset: 0 };
  assert.deepEqual(cameraBetweenShots(a, b, 0), a);
  const end = cameraBetweenShots(a, b, 1);
  end.pos.forEach((v, i) => assert.ok(Math.abs(v - b.pos[i]) < 1e-9));
  assert.deepEqual(end.look, b.look);
  assert.equal(end.fov, 28);
  assert.equal(end.offset, 0);
});

test('a long camera move rises on the way (it never skims the ground), a short one barely does', () => {
  const low = { pos: [0, 1, 0], look: [0, 0, 0], fov: 20, offset: 0 };
  const far = cameraBetweenShots(low, { ...low, pos: [100, 1, 0] }, 0.5);
  assert.ok(far.pos[1] > 4, 'a long move arcs up');
  const near = cameraBetweenShots(low, { ...low, pos: [1, 1, 0] }, 0.5);
  assert.ok(near.pos[1] < 1.2, 'a short move stays level');
});

test('easing curves start at 0 and end at 1', () => {
  for (const [name, f] of Object.entries(ease)) {
    assert.ok(Math.abs(f(0)) < 1e-9, `${name}(0) = 0`);
    assert.ok(Math.abs(f(1) - 1) < 1e-9, `${name}(1) = 1`);
  }
  assert.ok(ease.outBack(0.8) > 1, 'outBack overshoots before it settles');
});

// ---------- the shot list: the rules a film editor would hold it to ----------
// Where the camera really is when a shot starts (follow and pan shots are framed from a character).
const absolute = (shot) => {
  if (!shot.follow && !shot.pan) return shot.cam;
  const add = (a) => a.map((v, i) => v + shot.at[i]);
  return { ...shot.cam, pos: shot.pan ? shot.cam.pos : add(shot.cam.pos), look: add(shot.cam.look) };
};

test('every beat has shots, in the order of the script, and shot names are unique', () => {
  for (const s of Object.values(STORIES)) {
    const order = s.beats.map((b) => b.id);
    assert.deepEqual([...new Set(s.shots.map((sh) => sh.beat))], order, `${s.id}: shots cover every beat, in order`);
    assert.equal(new Set(s.shots.map((sh) => sh.id)).size, s.shots.length, `${s.id}: unique shot ids`);
  }
});

test('the camera moves only with a reason; a follow or pan shot knows where it starts', () => {
  for (const s of Object.values(STORIES)) {
    for (const sh of s.shots) {
      if (sh.to || sh.follow || sh.pan) assert.ok(sh.why?.trim(), `${s.id}/${sh.id}: a moving shot says why it moves`);
      if (sh.follow || sh.pan) assert.equal(sh.at?.length, 3, `${s.id}/${sh.id}: follow or pan shot has its start`);
    }
  }
});

test('each shot is the size it says (wide, medium, close...)', () => {
  for (const s of Object.values(STORIES)) {
    for (const sh of s.shots) {
      const [lo, hi] = SHOT_SIZES[sh.size];
      const hs = [absolute(sh), sh.to].filter(Boolean).map(heightOfTheFrame);
      assert.ok(hs.some((hgt) => hgt >= lo && hgt <= hi), `${s.id}/${sh.id} is "${sh.size}" (${lo}–${hi}) but its frame is ${hs.map((x) => x.toFixed(2)).join(' → ')} tall`);
    }
  }
});

test('the camera stays on the audience side of the action (never crosses the line)', () => {
  for (const s of Object.values(STORIES)) {
    for (const sh of s.shots) {
      for (const c of [absolute(sh), sh.to].filter(Boolean)) {
        assert.ok(c.pos[2] - c.look[2] > 0.3, `${s.id}/${sh.id}: camera in front of what it looks at`);
        assert.ok(Math.abs(whichWayTheShotFaces(c)) < 80, `${s.id}/${sh.id}: looks into the scene, not along the line (${whichWayTheShotFaces(c).toFixed(0)}°)`);
      }
    }
  }
});

test('every cut changes the angle by 30° or the size clearly (no jump cuts)', () => {
  for (const s of Object.values(STORIES)) {
    s.shots.forEach((sh, i) => {
      if (!i || sh.cut === false) return;
      const prev = s.shots[i - 1];
      assert.ok(isAGoodCut(prev.to || absolute(prev), absolute(sh)), `${s.id}: the cut ${prev.id} → ${sh.id} is a jump cut`);
    });
  }
});

test('the cut rule itself: a small turn is a jump cut, a big turn or a cut-in is fine', () => {
  const a = { pos: [0, 1, 4], look: [0, 1, 0], fov: 26 };
  assert.equal(isAGoodCut(a, { ...a, pos: [0.8, 1, 4] }), false, 'about 11° and the same size');
  assert.equal(isAGoodCut(a, { ...a, pos: [4, 1, 0.5] }), true, 'a quarter turn');
  assert.equal(isAGoodCut(a, { ...a, pos: [0, 1, 2] }), true, 'twice as close');
});
