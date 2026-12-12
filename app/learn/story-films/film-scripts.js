// The course map's stories: short films that act out a lesson's idea on its scene, with a camera
// that moves like a film's, big captions and a recorded voice (./play-a-film.js plays them).
//
// This file is the script only: words, and the maths the camera uses. No three.js and no page pieces, so
// the voice script (tools/record-voices.mjs --stories) and the tests can read it.
//
// A beat is one shot of the film: `big` is the shout on screen, `say` the sentence the narrator
// reads (shown as the subtitle, so listening and reading match). `flash` lists words the film
// shouts while the beat plays (the commands, as the rover does them).
// Words are drafted by Claude and reviewed by the owner, like every lesson.

import { slowInSlowOut, fastThenGentle } from '../../shared/motion/change-over-time.js';

export const STORIES = {
  'programming/what-is-programming/instructions': {
    id: 'instructions',
    scene: 0, // the first lesson scene on the map
    beats: [
      {
        id: 'sleep',
        big: { en: 'It does nothing on its own.', te: 'Thanantha thaanu emi cheyyadu.' },
        say: {
          en: 'This rover is a computer on wheels. On its own, it does nothing at all.',
          te: 'Ee rover wheels meeda unna oka computer. Thanantha thaanu adi emi cheyyadu.',
        },
      },
      {
        id: 'poke',
        big: { en: "It can't guess. It waits.", te: 'Guess cheyyadu. Wait chesthundi.' },
        say: {
          en: "Poking it won't help. It can't guess what you want. It waits to be told.",
          te: 'Poke chesina use ledu. Meeku emi kavalo adi guess cheyyadu. Cheppe varaku wait chesthundi.',
        },
      },
      {
        id: 'instruction',
        big: { en: 'INSTRUCTION!', te: 'INSTRUCTION!' },
        say: {
          en: 'So we give it instructions. Each one is a single, exact action, like forward.',
          te: 'Anduke rover ki instructions istham. Prathi okati oka chinna, exact action, forward laaga.',
        },
      },
      {
        id: 'program',
        big: { en: 'Instructions in a list = PROGRAM', te: 'Instructions list = PROGRAM' },
        say: {
          en: 'Put instructions in a list, in order, and you have a program.',
          te: 'Instructions ni order lo oka list ga pedithe, adi program.',
        },
      },
      {
        id: 'run',
        big: { en: 'RUN!', te: 'RUN!' },
        flash: ['forward()', 'left()', 'forward()'],
        say: {
          en: 'Press Run. The rover does each instruction, one at a time, in order.',
          te: 'Run press cheyyi. Rover prathi instruction ni, okkokkati, order lo chesthundi.',
        },
      },
      {
        id: 'end',
        big: { en: 'Programming = writing instructions!', te: 'Programming = instructions raayadam!' },
        say: {
          en: 'It reached the flag only because every step was written down. Programming is writing instructions.',
          te: 'Prathi step raasi undatam valle adi flag ki cherindi. Programming ante instructions raayadam.',
        },
      },
    ],
    // The shot list, in order. Each shot belongs to a beat; the beat's voice line starts on the
    // shot marked `voice` (its first shot otherwise) and plays across the shots after it.
    // cam/to are { pos, look, fov } in plot units (+z towards the audience, 1 unit ≈ 1.7 m; the set
    // is in ./film-set/set.js). A shot starts with a cut to `cam`; with `to` the camera moves there while
    // the shot plays, for the reason in `why` (a move needs one). `follow` shots ride with a
    // character (`at` is where it starts): pos and look are offsets from it. `pan` shots stand
    // still and turn to keep a character in frame: pos is where the camera stands, look an offset
    // from the character (`at` again its start). `cut: false` carries straight on from the shot
    // before. `key` is the moment that sums the shot up (0–1 of the way in): the contact sheet's
    // still. `fit` in a cam says how far it backs off on a phone (1: keep the whole width in; 0.62 when unset).
    // Framed by eye with ?director.
    shots: [
      { id: 'space', beat: 'sleep', size: 'establishing', key: 0.5, why: 'Where are we? Mars, from space at dusk, as we drift towards it: the world before the story.',
        cam: { pos: [0, 505, 0], look: [7, 478, -100], fov: 30 }, to: { pos: [1, 499, -24], look: [8, 474, -112], fov: 28 } },
      { id: 'descend', beat: 'sleep', size: 'establishing', key: 0.85, why: 'Down through the clouds to the base: the hangar small in a big red land, the sun low over the crater.',
        cam: { pos: [2, 44, 26], look: [-6, 0, -3], fov: 34 }, to: { pos: [7, 8, 24], look: [-5, 1, -6], fov: 36 } },
      { id: 'hangar', beat: 'sleep', size: 'wide', key: 0.5, voice: true, why: '',
        cam: { pos: [-4.9, 1.45, 2.75], look: [-8.0, 1.0, -2.0], fov: 38 } },
      { id: 'snooze', beat: 'sleep', size: 'close', key: 0.6, why: 'A slow push in on "does nothing at all": the stillness is the point.',
        cam: { pos: [-4.3, 1.6, 2.4], look: [-6.2, 1.4, -0.1], fov: 26 }, to: { pos: [-4.6, 1.56, 2.0], look: [-6.2, 1.4, -0.1], fov: 26 } },
      { id: 'door', beat: 'poke', size: 'medium', key: 0.75, voice: true, why: '',
        cam: { pos: [-9.0, 1.1, 2.6], look: [-10.8, 1.0, -2.5], fov: 30 } },
      { id: 'knock', beat: 'poke', size: 'close', key: 0.55, why: '',
        cam: { pos: [-7.5, 1.4, 2.5], look: [-5.6, 1.2, 0.2], fov: 28 } },
      { id: 'kick', beat: 'poke', size: 'medium', key: 0.45, why: '',
        cam: { pos: [-7.6, 0.6, 4.4], look: [-5.85, 0.85, 0.6], fov: 36 } },
      { id: 'shrug', beat: 'poke', size: 'close', key: 0.55, why: '',
        cam: { pos: [-5.0, 1.25, 3.1], look: [-5.7, 1.05, 0.95], fov: 26 } },
      { id: 'printer', beat: 'instruction', size: 'medium', key: 0.85, voice: true, why: '',
        cam: { pos: [-7.0, 1.3, 2.6], look: [-8.9, 1.0, -2.4], fov: 30 } },
      { id: 'print', beat: 'instruction', size: 'insert', key: 0.95, why: '',
        cam: { pos: [-9.85, 1.1, -1.05], look: [-9.3, 0.95, -2.55], fov: 30, fit: 1 } },
      { id: 'cardhold', beat: 'instruction', size: 'close', key: 0.6, why: '',
        cam: { pos: [-7.45, 1.2, -0.35], look: [-8.45, 1.02, -2.1], fov: 28 } },
      { id: 'slot', beat: 'program', size: 'insert', key: 0.4, voice: true, why: '',
        cam: { pos: [-6.9, 1.7, 1.2], look: [-7.5, 0.7, 0.2], fov: 30 } },
      { id: 'wake', beat: 'program', size: 'medium', key: 0.7, why: 'The hero moment: from low down, the camera creeps in and tilts up as the rover wakes (it plays slowed down).',
        cam: { pos: [-3.9, 0.3, 2.6], look: [-6.3, 1.25, -0.2], fov: 30 }, to: { pos: [-4.2, 0.4, 2.2], look: [-6.25, 1.55, -0.1], fov: 22 } },
      { id: 'dooropen', beat: 'program', size: 'wide', key: 0.8, why: '',
        cam: { pos: [-10.2, 0.9, 3.2], look: [-5.0, 1.4, -0.3], fov: 38 } },
      { id: 'out', beat: 'run', size: 'wide', key: 0.75, voice: true, pan: 'rover', at: [-6.6, 0, 0], why: 'The camera waits outside the door and turns to follow the rover as it drives past: forward().',
        cam: { pos: [1.2, 1.0, 5.2], look: [0.6, 1.0, 0], fov: 32 } },
      { id: 'arch', beat: 'run', size: 'wide', key: 0.6, why: 'A drone sinks slowly over the turn, the arch waiting beyond: left().',
        cam: { pos: [3.6, 6.5, 6.0], look: [5.0, 0.6, -1.2], fov: 30 }, to: { pos: [3.9, 5.6, 5.4], look: [5.0, 0.6, -1.4], fov: 30 } },
      { id: 'climb', beat: 'run', size: 'wide', key: 0.8, why: '',
        cam: { pos: [4.3, 0.9, 3.4], look: [5.2, 1.5, -8.0], fov: 26 } },
      { id: 'cheer', beat: 'end', size: 'medium', key: 0.6, voice: true, why: '',
        cam: { pos: [3.9, 2.6, -5.6], look: [5.7, 2.05, -10.8], fov: 32 } },
      { id: 'rise', beat: 'end', size: 'establishing', key: 0.95, cut: false, why: 'The story is told: the camera cranes up and back over the whole route, three straight legs like the three cards.',
        cam: { pos: [3.9, 2.6, -5.6], look: [5.7, 2.05, -10.8], fov: 32 }, to: { pos: [-6, 24, 20], look: [-1, 0, -5], fov: 34 } },
    ],
  },
};

/** The story for a lesson, or null. */
export const storyForTheLesson = (lessonId) => STORIES[lessonId] || null;

/** The voice clip of beat `i` (0-based): app/learn/story-films/voice/<id>.mp3. */
export const voiceClipName = (story, i) => `${story.id}-${i + 1}`;

// ---------- the camera's maths ----------

export const ease = {
  /** Slow in, slow out: camera moves. */
  inOut: slowInSlowOut,
  /** Fast start, gentle stop: things landing. */
  out: fastThenGentle,
  /** Overshoots a little and settles: things popping in. */
  outBack: (share) => {
    const overshoot = 1.70158;
    return 1 + (overshoot + 1) * (share - 1) ** 3 + overshoot * (share - 1) ** 2;
  },
};

const partWay = (from, to, share) => from + (to - from) * share;
const partWayBetweenPoints = (from, to, share) => from.map((value, axis) => partWay(value, to[axis], share));

/**
 * A shot between two shots ({ pos: [x,y,z], look: [x,y,z], fov, offset }) at `share` of the way (0 → 1,
 * already eased). The camera travels in a straight line, and when the two shots are far apart it
 * rises on the way (an arc, like a crane), so a long move never skims the ground.
 */
export function cameraBetweenShots(from, to, share) {
  const pos = partWayBetweenPoints(from.pos, to.pos, share);
  const howFar = Math.hypot(to.pos[0] - from.pos[0], to.pos[1] - from.pos[1], to.pos[2] - from.pos[2]);
  pos[1] += Math.sin(Math.PI * share) * Math.min(howFar * 0.12, 6);
  return { pos, look: partWayBetweenPoints(from.look, to.look, share), fov: partWay(from.fov, to.fov, share), offset: partWay(from.offset, to.offset, share) };
}

// ---------- the film's rules (tests/story-films.test.js holds every shot list to them) ----------

const inDegrees = (turn) => (turn * 180) / Math.PI;
/** Which way the camera looks across the ground, in degrees (0 = looking along -z). */
export const whichWayTheShotFaces = ({ pos, look }) => inDegrees(Math.atan2(look[0] - pos[0], -(look[2] - pos[2])));
/** How tall the picture is at what the camera looks at, in plot units: what "shot size" means. */
export const heightOfTheFrame = ({ pos, look, fov }) => 2 * Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]) * Math.tan((fov * Math.PI) / 360);
/**
 * Frame heights (plot units) each shot size may have. The cast stands about 1.5–1.7 tall, and the
 * film's bars and captions take about a fifth of the picture's height, so a medium shot (the cast
 * from head to toe, with room) is about twice their height.
 */
export const SHOT_SIZES = { insert: [0, 1.4], close: [0.9, 2.1], medium: [1.8, 3.8], wide: [3.2, 7], establishing: [6, 1e4] }; // establishing: anything from a whole place to a planet

/**
 * Is the cut from shot a to shot b a good one? Either the camera's direction changes by 30° or more
 * (round the subject, or from above), or the shot size clearly changes (a cut-in or cut-out, 1.6×
 * or more). Anything less reads as a jump cut.
 */
export function isAGoodCut(from, to) {
  const whichWayItLooks = ({ pos, look }) => {
    const across = look.map((value, axis) => value - pos[axis]);
    const length = Math.hypot(...across);
    return across.map((value) => value / length);
  };
  const [lookBefore, lookAfter] = [whichWayItLooks(from), whichWayItLooks(to)];
  const sameness = lookBefore.reduce((sum, value, axis) => sum + value * lookAfter[axis], 0);
  const turn = inDegrees(Math.acos(Math.min(1, sameness))); // in any direction: round, up or down
  const [heightBefore, heightAfter] = [heightOfTheFrame(from), heightOfTheFrame(to)];
  return turn >= 30 || Math.max(heightBefore, heightAfter) / Math.min(heightBefore, heightAfter) >= 1.6;
}
