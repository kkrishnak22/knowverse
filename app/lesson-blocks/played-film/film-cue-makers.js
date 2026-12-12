// Short ways to write a film's cues (scenes.js in each film). A cue is [when, piece, change, seconds, ease]
// (film-timeline.js says what `when` can be). These make the common ones: pop a piece in, show or hide it,
// move it, point the camera ('cam'), shake it, flash the picture white (a piece called 'flash'), throw
// a piece in an arc, type text, bob, and a scene: a beat's cues, lists of cues nested any depth flattened.

export const later = (at, d) => (typeof at === 'number' ? at + d : `${at}${d >= 0 ? '+' : ''}${d}`);
export const pop = (at, id, dur = .55, s = 1) => [at, id, { s, o: 1 }, dur, 'pop'];
export const show = (at, id, dur = .4, o = 1) => [at, id, { o }, dur, 'out'];
export const hide = (at, id, dur = .3) => [at, id, { o: 0 }, dur, 'out'];
export const go = (at, id, x, y, dur = .8, ease = 'inout') => [at, id, { x, y }, dur, ease];
export const cam = (at, x, y, z, dur = 1.2, ease = 'inout') => [at, 'cam', { x, y, z }, dur, ease];
export const whip = (at, x, y, z, dur = .7) => cam(at, x, y, z, dur, 'whip');
export const cut = (at, x, y, z) => cam(at, x, y, z, 0, 'linear');
export const shake = (at, amount = 7) => [[at, 'cam', { shake: amount }, .04, 'linear'], [later(at, .06), 'cam', { shake: 0 }, .55, 'out']];
export const flash = at => [[at, 'flash', { o: .8 }, .04, 'linear'], [later(at, .06), 'flash', { o: 0 }, .5, 'out']];
export const arc = (at, id, x, y, peakY, dur = 1) => [[at, id, { x }, dur, 'linear'], [at, id, { y: peakY }, dur / 2, 'out'], [later(at, dur / 2), id, { y }, dur / 2, 'in']];
export const type = (at, id, text, dur) => [at, id, { type: text }, dur, 'linear'];
export const bob = (at, id, y, up = 6) => [[at, id, { y: y - up }, .18, 'out'], [later(at, .18), id, { y }, .4, 'drop']];
export const stagger = (at, ids, gap, make) => ids.map((id, i) => make(later(at, i * gap), id, i));
const isACue = (thing) => typeof thing[1] === 'string' && !Array.isArray(thing[0]);
const everyCueIn = (thing) => (isACue(thing) ? [thing] : thing.flatMap(everyCueIn));
export const scene = (extra, ...cues) => ({ extra, cues: cues.flatMap(everyCueIn) });
