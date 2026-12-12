// The look-closer things at the end of part 2 of "What is an instance", on the close-up of Priya's unit
// in the game company's rack (world-game-servers.js):
//   the glows   warm outlines on the dome over Priya's world and on her unit's light, the two things a
//               learner can open (moments-scenes-game.js)
//   invited     a ring round her four friends, an "Invited by Priya" tag, a stranger who bumps off the
//               dome, and a "Members only" group card, for "only invited people get in"
//   the unit    an outline round Priya's whole unit, and a round window on the room's wall whose sky
//               turns from day to night, for "switched on day and night"
// Everything starts hidden; the moments show it, and Back hides it again.

import { piece, HIDDEN, TINY, player } from './game-world-kit.js';
import { PRIYAS_SMALL_WORLD, PRIYAS_UNIT } from './world-game-servers.js';
import { THE_GAME_SERVERS } from './priyas-game-group.js';

const P = PRIYAS_SMALL_WORLD;
const WARM_GLOW = 'fill="none" stroke="#ffc94d" opacity=".95" filter="url(#glow-small)"';
export const ROOM_WINDOW = { x: THE_GAME_SERVERS.x - 390, y: THE_GAME_SERVERS.y - 60 };   // on the side wall, left of the racks

const smallTag = (width, inner) => `<rect x="${-width / 2}" y="-4.5" width="${width}" height="9" rx="4.5" fill="#fff" stroke="#38bdf8" stroke-width=".6"/>${inner}`;

const invitedTag = smallTag(34, '<text y="1.4" font-size="4" font-weight="800" fill="#0369a1" text-anchor="middle">Invited by Priya</text>');

const lockedCard = `<rect x="-22" y="-7" width="44" height="14" rx="3" fill="#fff" stroke="#cbd5e1" stroke-width=".5"/>
  <circle cx="-15.5" cy="0" r="4" fill="#e2e8f0"/><rect x="-17.4" y="-.6" width="3.8" height="3" rx=".6" fill="#64748b"/>
  <path d="M-16.6 -.6 v-1.2 a1.1 1.1 0 0 1 2.2 0 v1.2" stroke="#64748b" stroke-width=".6" fill="none"/>
  <text x="-9.5" y="-1" font-size="3.6" font-weight="800" fill="#0f172a">Kite Islands gang</text>
  <text x="-9.5" y="3.6" font-size="3" fill="#64748b">Members only</text>`;

const bumpMarks = '<g stroke="#f59e0b" stroke-width=".7" stroke-linecap="round"><path d="M0 -3 l-2 -2"/><path d="M-.5 0 h-3"/><path d="M0 3 l-2 2"/></g>';

const daySky = `<circle r="34" fill="#94a3b8"/><circle r="29" fill="#7dd3fc"/><circle cx="-8" cy="-6" r="9" fill="#fde047"/>
  <path d="M2 10 q6 -8 14 -2 q6 -4 9 3z" fill="#fff"/>`;
const nightSky = `<circle r="29" fill="#1e293b"/><path d="M8 -12 a11 11 0 1 0 6 18 a9 9 0 1 1 -6 -18z" fill="#fef3c7"/>
  <circle cx="-12" cy="-8" r="1.2" fill="#fff"/><circle cx="-4" cy="12" r="1" fill="#fff"/><circle cx="-16" cy="6" r=".9" fill="#fff"/>`;

/** The two glows, the "invited" pieces and the unit pieces, all hidden. */
export function drawTheGameServerCloseUps() {
  return piece('priya-dome-hint', P.x, P.y, `<path d="M-25.5 1.5 A25.5 22 0 0 1 25.5 1.5" stroke-width="1.6" ${WARM_GLOW}/>`, HIDDEN)
    + piece('game-unit-hint', PRIYAS_UNIT.x + 90, PRIYAS_UNIT.y + 33, `<circle r="7.5" stroke-width="1.6" ${WARM_GLOW}/>`, HIDDEN)
    + piece('friends-ring', P.x - 2.4, P.y - 3.5, '<ellipse rx="12.5" ry="6" fill="#38bdf8" fill-opacity=".3" stroke="#7dd3fc" stroke-width=".9" stroke-dasharray="2 1.2"/>', TINY)
    + piece('invited-tag', P.x + 9, P.y - 24.5, `<g transform="scale(.6)">${invitedTag}</g>`, TINY)
    + piece('small-stranger', P.x - 30, P.y - 30, `<g transform="scale(.07) rotate(-18)">${player('#94a3b8', { face: 'shock', skin: '#cbd5e1', hairColour: '#64748b' })}</g>`, HIDDEN)
    + piece('small-stranger-bump', P.x - 21, P.y - 12, bumpMarks, TINY)
    + piece('members-only-card', P.x + 9, P.y - 24.5, `<g transform="scale(.55)">${lockedCard}</g>`, TINY)
    + piece('unit-outline', PRIYAS_UNIT.x, PRIYAS_UNIT.y, `<rect x="-106" y="-4" width="212" height="74" rx="8" stroke-width="3" ${WARM_GLOW}/>`, HIDDEN)
    + piece('room-window', ROOM_WINDOW.x, ROOM_WINDOW.y, daySky, HIDDEN)
    + piece('room-window-night', ROOM_WINDOW.x, ROOM_WINDOW.y, nightSky, HIDDEN);
}
