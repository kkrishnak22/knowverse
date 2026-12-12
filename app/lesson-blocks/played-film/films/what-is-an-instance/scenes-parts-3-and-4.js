// Parts 3 and 4 of "What is an instance": Priya's and Ravi's worlds side by side, in daylight under their
// domes (world-priya.js, world-ravi.js, world-two-worlds.js). Every cue fires on a spoken English word;
// Telugu follows through the `same` pairs in beats-telugish.js.
//   3 "Each world its own": from the small world in the rack, the camera is on Priya's world, where her
//     friends build a cricket ground and take their places; it moves next door, where Ravi's palace rises;
//     it pulls back to both under the game's name, and both domes glow on "stays in its own world".
//   4 "Nothing is shared": a dragon of Ravi's world burns his palace; in Priya's world the match carries
//     on (Meena yawns, Arjun hits, the ball stays inside her dome); an ember from Ravi's fire fizzles out
//     on his dome, so trouble in one world never reaches the other.

import { later, pop, show, hide, go, cam, whip, cut, shake, arc, bob, stagger, scene } from '../../film-cue-makers.js';
import { RAVI, PRIYA } from './game-world-kit.js';
import { RAVIS_GROUP } from './world-ravi.js';
import { BOTH_WORLDS } from './world-two-worlds.js';

const TOP = RAVI.y - 8;                                   // where the players stand
const WIDE = [BOTH_WORLDS.x, 250, .68];                   // both worlds in the picture
const AT_RAVI = [RAVI.x, 240, 1.15];
const AT_PRIYA = [PRIYA.x, 290, 1.4];
const PRIYAS_PLAYERS = ['bowler', 'batter', 'keeper', 'fielder'];

export const PART_3 = scene(1,
  cut(0, ...AT_PRIYA),
  show('cricket-0.3', 'cricket-ground', .4), stagger('cricket', ['stumps-far', 'stumps-near'], .15, (at, id) => pop(at, id, .4)),
  stagger('ground', PRIYAS_PLAYERS, .15, (at, id) => [show(at, id, .2), ...bob(at, id, TOP, 10)]), show('ground+0.8', 'ball', .2),
  cam('next-0.3', ...AT_RAVI, 1.3),
  pop('palace-0.3', 'palace', .8),
  stagger('palace+0.5', RAVIS_GROUP.map(([id]) => id), .15, (at, id) => [show(at, id, .2), ...bob(at, id, TOP, 10)]),
  cam('Both-0.3', ...WIDE, 1.3), pop('same', 'game-name', .5),
  show('stays', 'ravi-bubble', .4, .9), show('stays+0.1', 'priya-bubble', .4, .9),
  hide('stays+1.3', 'ravi-bubble', .4), hide('stays+1.3', 'priya-bubble', .4), hide('stays+1.3', 'game-name', .4),
);

/** The dragon's wing beats from `at` on, `beats` times. */
const flapping = (at, beats) => Array.from({ length: beats }, (_, i) => [later(at, i * .22), 'dragon-wing', { r: i % 2 ? 18 : -32 }, .22, 'inout']);

/** Ravi's friends see the fire: their faces change and they jump. */
const panicking = (at) => RAVIS_GROUP.flatMap(([id], i) => [
  hide(later(at, i * .08), id, .1), show(later(at, i * .08), `${id}-shock`, .1),
  ...[0, .5, 1].flatMap((d) => bob(later(at, i * .08 + d), `${id}-shock`, TOP, 12)),
]);

const FLAMES = ['flame-0', 'flame-1', 'flame-2', 'flame-3'];

export const PART_4 = scene(1,
  cut(0, ...WIDE), cam('Now', ...AT_RAVI, 1.4),
  show('dragon-0.2', 'dragon', .3), go('dragon-0.2', 'dragon', RAVI.x - 90, RAVI.y - 140, 1.0, 'out'), ...flapping('dragon-0.2', 24),
  go('attacks', 'dragon', RAVI.x - 80, RAVI.y - 130, .5), ['attacks+0.3', 'dragon-fire', { s: 1, o: 1, r: 22 }, .35, 'pop'],
  stagger('burns', FLAMES, .12, (at, id) => pop(at, id, .45)), shake('burns', 8), panicking('burns+0.2'),
  hide('down', 'dragon-fire', .3), hide('down', 'palace', .5), show('down', 'ruins', .5),
  stagger('down+0.3', FLAMES, .1, (at, id) => [at, id, { s: .55 }, .6, 'out']),
  show('down+0.2', 'smoke', .8, .9), go('down+0.2', 'smoke', RAVI.x + 10, RAVI.y - 160, 4, 'out'),
  go('down+0.5', 'dragon', RAVI.x + 60, RAVI.y - 170, 1.4, 'in'), hide('down+1.2', 'dragon', .5),
  whip('world#2-0.6', ...AT_PRIYA),
  hide('nothing', 'fielder', .15), show('nothing', 'fielder-yawn', .15), pop('nothing+0.2', 'yawn-z', .5),
  go('cricket-0.6', 'bowler', PRIYA.x - 100, TOP, .6, 'linear'), go('cricket-0.6', 'ball', PRIYA.x - 92, TOP - 40, .6, 'linear'),
  arc('cricket', 'ball', PRIYA.x + 106, TOP - 26, TOP - 60, .4),
  ['carries', 'bat', { r: -110 }, .18, 'out'], arc('carries+0.05', 'ball', PRIYA.x + 190, TOP - 30, TOP - 170, 1.1),
  show('carries+0.6', 'fielder', .2), hide('carries+0.6', 'fielder-yawn', .2), hide('carries+0.6', 'yawn-z', .3),
  cam('two-0.2', ...WIDE, 1.4),
  show('share', 'ravi-bubble', .5, .9), show('share+0.15', 'priya-bubble', .5, .9),
  show('trouble', 'ember', .1), arc('trouble', 'ember', RAVI.x + 230, RAVI.y - 122, RAVI.y - 200, .9),
  hide('never', 'ember', .1), pop('never', 'fizz', .3), hide('never+0.4', 'fizz', .3),
  ['never', 'ravi-bubble', { s: 1.04, o: 1 }, .15, 'out'], ['never+0.15', 'ravi-bubble', { s: 1, o: .9 }, .4, 'out'],
);
