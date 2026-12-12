// Priya's world in the "What is an instance" film, in daylight under its own dome as in part 2, with the
// same four friends (priyas-game-group.js): the cricket ground they build (part 3), where the match carries
// on while Ravi's palace burns (part 4). Priya bowls, Arjun bats, Sana keeps wicket, and Meena, fielding,
// is so bored she yawns. Every piece with an id is moved by scenes.js.

import { COLOUR, PRIYA, piece, HIDDEN, TINY, words, world } from './game-world-kit.js';
import { DOME, daytimeSign } from './world-her-own-world.js';
import { domeOutline } from './world-two-worlds.js';
import { PRIYAS_GROUP, PRIYAS_COLOUR, playerOf } from './priyas-game-group.js';

const [PRIYA_HERSELF, MEENA, ARJUN, SANA] = PRIYAS_GROUP;

const stumps = `<path d="M-6 0 v-30 M0 0 v-30 M6 0 v-30" stroke="#fef3c7" stroke-width="3"/><path d="M-8 -31 h16" stroke="#fde68a" stroke-width="2.5"/>`;
const bat = `<rect x="-3" y="-34" width="6" height="14" rx="2" fill="#78350f"/><rect x="-5" y="-22" width="10" height="30" rx="3" fill="#fde68a"/>`;

/** The ground: a light pitch down the middle, stumps at both ends, a boundary rope and a score board. */
function ground() {
  return `<rect x="-120" y="-14" width="240" height="10" rx="4" fill="#d6b77a"/>
    <path d="M-200 -12 q200 -10 400 0" stroke="#fff" stroke-width="2" stroke-dasharray="6 6" fill="none" opacity=".7"/>
    <rect x="-29" y="-110" width="58" height="40" rx="6" fill="#0f172a" stroke="#334155" stroke-width="2"/><rect x="-3" y="-70" width="6" height="56" fill="#334155"/>
    ${words(0, -95, 'RUNS', 9, COLOUR.dim)}${words(0, -78, '42', 15, '#fde047')}`;
}

/** Everything in Priya's world. */
export function drawPriyasWorld() {
  const { x, y } = PRIYA;
  const top = y - 8;
  return piece('priya-world', x, y, world(PRIYAS_COLOUR))
    + piece('priya-sign', x - 208, top, daytimeSign('Priya’s world', PRIYAS_COLOUR, '#0369a1'))
    + piece('cricket-ground', x, top, ground(), HIDDEN)
    + piece('stumps-far', x - 110, top - 4, stumps, TINY) + piece('stumps-near', x + 110, top - 4, stumps, TINY)
    + piece('bowler', x - 150, top, playerOf(PRIYA_HERSELF), HIDDEN)
    + piece('batter', x + 118, top, playerOf(ARJUN) + piece('bat', -12, -22, bat, 'data-r="30"'), HIDDEN)
    + piece('keeper', x + 156, top, playerOf(SANA), HIDDEN)
    + piece('fielder', x + 198, top, playerOf(MEENA), HIDDEN)
    + piece('fielder-yawn', x + 198, top, playerOf(MEENA, 'shock') + `<rect x="-24" y="-40" width="12" height="9" rx="4" fill="${MEENA.skin}"/>`, HIDDEN)
    + piece('priya-dome', x, y, DOME)
    + piece('yawn-z', x + 222, top - 74, words(0, 0, 'z', 16, '#475569') + words(12, -14, 'z', 12, '#475569'), TINY)
    + piece('ball', x - 140, top - 34, '<circle r="5" fill="#dc2626"/><path d="M-3 -3 q3 3 0 6" stroke="#fff" stroke-width="1" fill="none"/>', HIDDEN)
    + piece('priya-bubble', x, y, domeOutline(PRIYAS_COLOUR), HIDDEN);
}
