// Part 2 of "What is an instance": a game with many worlds. Every cue fires on a spoken English word
// (Telugu follows through the `same` pairs in beats-telugish.js).
//   1 "take Priya": from the whole office the camera settles behind Priya at her desk.
//   2 "lunch break… picks up her phone… friends": the tiffin opens, her screen says 1:00 PM, she lifts her
//     phone, it rises to fill the picture, and her three friends pop in online.
//   3 "Lakhs of people… not with all of them": the four turn out to stand in a huge crowd of players; her
//     group is ringed, and a grey wave runs across everyone else.
//   4 "a world of its own… only her friends… WhatsApp group": the four rise onto their own island, a dome
//     closes and a stranger bumps off, and a group page with the same four slides in.
//   5 "runs on the game company's computers, called servers, just like ServiceNow": her world is one small
//     world behind the glass of the game company's racks; ServiceNow's racks stand beside them.
//   6 "each group's world is kept separate": close on one unit, her kite bounces off her own dome; then the
//     dome and the unit's light glow and the film waits (moments-scenes-game.js).

import { pop, show, hide, go, cam, cut, arc, stagger, scene } from '../../film-cue-makers.js';
import { breathing } from './moments-scenes-kit.js';
import { GAME_HINTS } from './moments-scenes-game.js';
import { THE_WHOLE_OFFICE } from './scenes-office-life.js';
import { PRIYAS_DESK, LID_PUT_ASIDE } from './world-lunch.js';
import { THE_CROWD, HER_WORLD } from './priyas-game-group.js';
import { CROWD_ROWS } from './world-crowd.js';
import { WORLD_AND_CHAT, GROUP_PAGE_IN_PLACE, STRANGER_HITS, STRANGER_FALLS_TO } from './world-her-own-world.js';
import { PRIYAS_SMALL_WORLD, BOTH_KINDS_OF_COMPUTERS } from './world-game-servers.js';

const ON_PRIYA = [PRIYAS_DESK.x, PRIYAS_DESK.y, 1.45];
const CROWD_TOP = THE_CROWD.y - 270;

const TAKE_PRIYA = [
  cut('To', ...THE_WHOLE_OFFICE),
  show('To', 'tiffin', .3), show('To', 'tiffin-lid', .3),
  hide('To', 'c7-arms', .4), show('To', 'manager-resting-arm', .4),
  cam('instance-0.3', ...ON_PRIYA, 1.6),
];

const LUNCH_AND_HER_PHONE = [
  pop('lunch', 'priyas-screen-clock', .4),
  ['break-0.1', 'tiffin-lid', { x: LID_PUT_ASIDE.x, y: LID_PUT_ASIDE.y, r: 6 }, .5, 'out'], show('break+0.2', 'tiffin-steam', .5),
  hide('picks', 'p-arms', .15), ['picks', 'priyas-phone-arm', { y: PRIYAS_DESK.y, o: 1 }, .35, 'out'],
  ['phone', 'game-phone', { x: PRIYAS_DESK.x, y: PRIYAS_DESK.y, s: 1 / 1.45, o: 1 }, .7, 'out'], show('phone', 'office-dim', .5, .5),
  stagger('phone+0.5', ['game-friend-0', 'game-friend-1', 'game-friend-2'], .18, (at, id) => pop(at, id, .4)),
  stagger('phone+0.8', ['game-online-0', 'game-online-1', 'game-online-2'], .15, (at, id) => pop(at, id, .35)),
];

const ROWS_FRONT_TO_BACK = Array.from({ length: CROWD_ROWS }, (_, r) => `crowd-row-${CROWD_ROWS - 1 - r}`);

const LAKHS_OF_PLAYERS = [
  cut('Lakhs', THE_CROWD.x, CROWD_TOP + 320, 3.2),
  cam('Lakhs+0.1', THE_CROWD.x, THE_CROWD.y, 1, 1.8),
  pop('Lakhs+1.4', 'playing-now', .5),
  show('group', 'crowd-ring', .4), show('group+0.2', 'crowd-names', .4),
  stagger('all-0.4', ROWS_FRONT_TO_BACK, .05, (at, id) => hide(at, id, .35)),
];

const A_WORLD_OF_ITS_OWN = [
  cam('Her#4-0.1', HER_WORLD.x, HER_WORLD.y, 1, 1.3),
  hide('Her#4', 'crowd-ring', .3), hide('Her#4', 'crowd-names', .3),
  go('Her#4', 'crowd-four', THE_CROWD.x - 480, CROWD_TOP - 520, 1), hide('Her#4+0.7', 'crowd-four', .3),
  ['Her#4+0.2', 'her-world', { y: HER_WORLD.y, o: 1 }, 1, 'out'],
  show('only', 'her-world-dome', .5),
  show('get-0.4', 'stranger', .15), arc('get-0.4', 'stranger', STRANGER_HITS.x, STRANGER_HITS.y, STRANGER_HITS.y - 80, .55),
  pop('get+0.15', 'stranger-bump', .3), hide('get+0.6', 'stranger-bump', .3),
  arc('get+0.2', 'stranger', STRANGER_FALLS_TO.x, STRANGER_FALLS_TO.y, STRANGER_HITS.y - 40, .9), hide('get+0.9', 'stranger', .2),
  cam('way', ...WORLD_AND_CHAT, 1),
  show('way+0.2', 'group-page', .3), go('way+0.2', 'group-page', GROUP_PAGE_IN_PLACE.x, GROUP_PAGE_IN_PLACE.y, .8, 'out'),
  pop('messages', 'group-message', .45),
];

const KITE = { x: PRIYAS_SMALL_WORLD.x + 4, y: PRIYAS_SMALL_WORLD.y - 14 };

const ON_THE_GAME_COMPANYS_COMPUTERS = [
  cut('world#2-0.3', PRIYAS_SMALL_WORLD.x, PRIYAS_SMALL_WORLD.y - 8, 13),
  cam('world#2-0.2', 1500, 1500, 1, 2),
  pop('computers', 'game-servers-sign', .5), show('computers', 'priya-glow', .4),
  pop('servers', 'servers-tag', .45),
  cam('ServiceNow-0.3', ...BOTH_KINDS_OF_COMPUTERS, 1.1),
  pop('ServiceNow+0.5', 'servicenow-racks-sign', .5),
];

const KEPT_SEPARATE = [
  hide('each-0.7', 'servers-tag', .3),
  cam('each-0.7', PRIYAS_SMALL_WORLD.x + 8, PRIYAS_SMALL_WORLD.y - 14, 5, 1.4),
  show('separate-0.3', 'priyas-kite', .2), go('separate-0.3', 'priyas-kite', KITE.x + 9, KITE.y, .6),
  pop('separate+0.3', 'kite-bump', .25), go('separate+0.3', 'priyas-kite', KITE.x - 2, KITE.y + 2, .7, 'out'), hide('separate+0.9', 'kite-bump', .3),
];

// The two things a learner can open glow after the voice ends, breathe and go steady before the film waits.
const LOOK_CLOSER_AT_THE_END = [
  cam('world#4-0.4', PRIYAS_SMALL_WORLD.x + 36, PRIYAS_SMALL_WORLD.y - 12, 5, 1.1),   // bring her unit's light into the picture
  GAME_HINTS.map((id, i) => breathing(`world#4+${(.1 + i * .08).toFixed(2)}`, id)),
  ['world#4+2.8', 'wait', { spots: 'game-servers', hint: { en: 'Tap the glowing dome or light to look closer', te: 'Daggaraga chudadaniki, velugutunna dome leda light meeda tap cheyyandi' } }],
  GAME_HINTS.map((id) => hide('world#4+2.9', id, .3)),
];

export const PART_2 = scene(2.6, TAKE_PRIYA, LUNCH_AND_HER_PHONE, LAKHS_OF_PLAYERS, A_WORLD_OF_ITS_OWN, ON_THE_GAME_COMPANYS_COMPUTERS, KEPT_SEPARATE, LOOK_CLOSER_AT_THE_END);
