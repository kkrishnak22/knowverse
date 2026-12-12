// What parts 3 and 4 of "What is an instance" share around Ravi's and Priya's worlds: the same daytime
// sky as the game on Priya's phone and her island in part 2 (no night, no servers under the worlds:
// part 2 showed that many worlds live together on the game company's computers), a few other groups'
// islands far away, the game's name over both worlds for "the same game", and the glowing outline a
// world's dome gets when the voice says what stays inside it.

import { piece, TINY, world } from './game-world-kit.js';
import { RAVI, PRIYA } from './game-world-kit.js';

/** The middle between the two worlds, where the camera stands to show both. */
export const BOTH_WORLDS = { x: (RAVI.x + PRIYA.x) / 2, y: RAVI.y };

const farIslands = [[-860, -170, .2], [-620, 210, .14], [-120, -250, .16], [420, 230, .13], [760, -190, .18], [980, 120, .15]]
  .map(([x, y, size]) => `<g transform="translate(${BOTH_WORLDS.x + x} ${BOTH_WORLDS.y + y}) scale(${size})" opacity=".45">${world('#fff')}</g>`).join('');

const gameName = `<rect x="-118" y="-26" width="236" height="52" rx="26" fill="#fff8eb" stroke="#ff7a59" stroke-width="3"/>
  <path d="M-88 -12 L-76 0 L-88 12 L-100 0z" fill="#ff7a59"/><path d="M-88 12 q5 8 -2 14" stroke="#ff7a59" stroke-width="2" fill="none"/>
  <text x="10" y="8" font-size="22" font-weight="800" fill="#9a3412" text-anchor="middle">Kite Islands</text>`;

/** The sky behind both worlds, the far islands, and the game's name (hidden until "same game"). */
export function drawTheSkyOfBothWorlds() {
  return `<rect x="${BOTH_WORLDS.x - 1300}" y="${BOTH_WORLDS.y - 760}" width="2600" height="1500" fill="url(#daytime-sky)"/>${farIslands}`
    + piece('game-name', BOTH_WORLDS.x, BOTH_WORLDS.y - 330, gameName, TINY);
}

/** A bright outline along a world's dome (DOME in world-her-own-world.js), drawn around the world's middle. */
export const domeOutline = (colour) => `<path d="M-284 14 A284 244 0 0 1 284 14" fill="${colour}" fill-opacity=".08" stroke="${colour}" stroke-width="6" stroke-linecap="round"/>`;
