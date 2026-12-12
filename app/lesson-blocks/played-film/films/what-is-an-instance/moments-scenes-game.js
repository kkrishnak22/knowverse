// The pictures of part 2's look-closer moments (moments-english.js says what they say), on the close-up
// of Priya's unit where part 2 waits (scenes-part-2.js). Their pieces are in world-game-servers-closer.js.
//   invited     the camera moves in on Priya's world; her friends get a ring and an "Invited by Priya"
//               tag; a stranger flies at the dome and bumps off; a "Members only" group card shows
//   game-unit   her whole unit lights up; the camera pulls back to the whole room, where the window on
//               the wall turns from day to night and back; then it ends on ServiceNow's computers

import { pop, show, hide, cam, arc, scene } from '../../film-cue-makers.js';
import { THE_GAME_SERVERS } from './priyas-game-group.js';
import { PRIYAS_SMALL_WORLD, PRIYAS_UNIT, BOTH_KINDS_OF_COMPUTERS } from './world-game-servers.js';

const P = PRIYAS_SMALL_WORLD;
export const GAME_HINTS = ['priya-dome-hint', 'game-unit-hint'];
const hideTheGameHints = () => GAME_HINTS.map((id) => hide(0, id, .3));

export const GAME_SPOTS = {
  'game-servers': [
    { piece: 'priya-dome-hint', moment: 'invited', label: { en: "The dome over Priya's world", te: 'Priya world meeda dome' } },
    { piece: 'game-unit-hint', moment: 'game-unit', label: { en: "The light on Priya's computer", te: 'Priya computer meeda light' } },
  ],
};

export const GAME_SCENES = {
  invited: scene(.8,
    hideTheGameHints(), cam(0, P.x - 2, P.y - 8, 12, 1.0, 'inout'),
    pop('invited-0.2', 'friends-ring', .4), pop('invited', 'invited-tag', .4),
    hide('Anyone+0.5', 'invited-tag', .25),
    show('Anyone', 'small-stranger', .15), arc('Anyone', 'small-stranger', P.x - 19, P.y - 13, P.y - 32, .6),
    pop('Anyone+0.6', 'small-stranger-bump', .25), hide('Anyone+1.1', 'small-stranger-bump', .3),
    arc('Anyone+0.6', 'small-stranger', P.x - 31, P.y - 6, P.y - 22, .8), hide('Anyone+1.3', 'small-stranger', .3),
    pop('WhatsApp', 'members-only-card', .45)),
  'game-unit': scene(.8,
    hideTheGameHints(), cam(0, PRIYAS_UNIT.x, PRIYAS_UNIT.y + 50, 3.4, 1.0, 'inout'),
    show('lives', 'unit-outline', .4),
    cam('building-0.2', THE_GAME_SERVERS.x - 40, THE_GAME_SERVERS.y, 1, 1.2, 'inout'), show('building+0.6', 'room-window', .4),
    show('night', 'room-window-night', .5), hide('night+1.0', 'room-window-night', .5),
    hide('ServiceNow-0.4', 'room-window', .3), cam('ServiceNow-0.3', ...BOTH_KINDS_OF_COMPUTERS, 1.1, 'inout'),
    ['ServiceNow+0.6', 'servicenow-racks-sign', { s: 1.1 }, .2, 'out'], ['ServiceNow+0.8', 'servicenow-racks-sign', { s: 1 }, .3, 'out']),
};
