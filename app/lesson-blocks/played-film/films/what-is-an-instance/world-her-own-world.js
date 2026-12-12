// Shot 4 of part 2 of "What is an instance": Priya's group plays in a world of its own. Their floating
// island (the same island shape as parts 3 and 4, in daylight to match the game on her phone) rises out of
// the crowd; a clear dome closes over it and a stranger who tries to jump in bumps off; then a group page
// in a chat app (WhatsApp's green, no logo) slides in beside it with the same four members, and a message
// arrives that only they can read. Drawn in the sky above the crowd (world-crowd.js).

import { piece, HIDDEN, TINY, world, player } from './game-world-kit.js';
import { PRIYAS_GROUP, PRIYAS_COLOUR, HER_WORLD, playerOf, roundPictureOf } from './priyas-game-group.js';

export const WORLD_SIZE = 1.25;
/** Where the camera stands to show the island on the left and the group page on the right. */
export const WORLD_AND_CHAT = [HER_WORLD.x + 200, HER_WORLD.y, .95];
const CHAT = { x: HER_WORLD.x + 284, y: HER_WORLD.y - 211, size: 1 / .95 };

/** A light wooden sign for a daytime world, its words in the group's colour. */
export function daytimeSign(text, colour, wordsColour) {
  const width = text.length * 9 + 30;
  return `<rect x="-3" y="-96" width="6" height="96" fill="#78350f"/>
    <rect x="${-width / 2}" y="-126" width="${width}" height="32" rx="8" fill="#fff8eb" stroke="${colour}" stroke-width="2.5"/>
    <text y="-104" font-size="15" font-weight="800" fill="${wordsColour}" text-anchor="middle">${text}</text>`;
}

/** A clear dome over a world, open at the bottom, with a shine on its left. */
export const DOME = `<defs><radialGradient id="dome-glass" cx=".5" cy=".7" r=".6"><stop offset=".75" stop-color="#fff" stop-opacity="0"/>
  <stop offset="1" stop-color="#bae6fd" stop-opacity=".55"/></radialGradient></defs>
  <path d="M-280 14 A280 240 0 0 1 280 14" fill="url(#dome-glass)" stroke="#7dd3fc" stroke-width="3" opacity=".9"/>
  <path d="M-220 -120 A240 210 0 0 1 -60 -210" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`;

/** Priya's island with her sign and her group standing on it. */
export const priyasIsland = () => `${world(PRIYAS_COLOUR)}<g transform="translate(-150 -6)">${daytimeSign('Priya’s world', PRIYAS_COLOUR, '#0369a1')}</g>
  ${PRIYAS_GROUP.map((person, i) => `<g transform="translate(${-70 + i * 60} 0)">${playerOf(person)}</g>`).join('')}`;

const otherGroupsFarAway = [[-390, -20, .2], [380, -70, .18], [-300, 230, .16]]
  .map(([x, y, size]) => `<g transform="translate(${HER_WORLD.x + x} ${HER_WORLD.y + y}) scale(${size})" opacity=".5">${world('#fff')}</g>`).join('');

const bumpMarks = '<g stroke="#f59e0b" stroke-width="4" stroke-linecap="round"><path d="M-8 -20 l14 -10"/><path d="M-4 -2 l16 0"/><path d="M-12 -38 l8 -12"/></g>';

/** The group page: the group's name, its four members with their pictures, then a message for them. */
function theGroupPage() {
  const members = PRIYAS_GROUP.map((person, i) => `<g transform="translate(40 ${168 + i * 52})">${roundPictureOf(person)}</g>
    <text x="70" y="${174 + i * 52}" font-size="17" font-weight="700" fill="#111b21">${person.name}</text>
    ${i === 0 ? `<text x="308" y="${174 + i * 52}" font-size="12" fill="#008069" text-anchor="end">Group admin</text>` : ''}`).join('');
  return `<rect width="340" height="420" rx="22" fill="#fff"/><rect width="340" height="96" rx="22" fill="#008069"/><rect y="70" width="340" height="26" fill="#008069"/>
    <text x="170" y="42" font-size="21" font-weight="800" fill="#fff" text-anchor="middle">Kite Islands gang</text>
    <text x="170" y="68" font-size="14" fill="#d1fae5" text-anchor="middle">Group · 4 members</text>
    <text x="24" y="126" font-size="13" font-weight="700" fill="#008069">4 members</text>${members}`;
}

const aMessageForTheGroup = `<rect width="250" height="40" rx="12" fill="#d9fdd3"/>
  <text x="14" y="25" font-size="15" fill="#111b21">Meena: Lunch match? Join now!</text>`;

/** Everything in shot 4. The island starts lower and hidden, and rises on the cue. */
export function drawHerOwnWorld() {
  const { x, y } = HER_WORLD;
  return otherGroupsFarAway
    + piece('her-world', x, y + 140, `<g transform="scale(${WORLD_SIZE})">${priyasIsland()}</g>`, HIDDEN)
    + piece('her-world-dome', x, y, `<g transform="scale(${WORLD_SIZE})">${DOME}</g>`, HIDDEN)
    + piece('stranger', x - 470, y + 260, `<g transform="rotate(-22)">${player('#94a3b8', { face: 'shock', skin: '#cbd5e1', hairColour: '#64748b' })}</g>`, HIDDEN)
    + piece('stranger-bump', x - 312, y - 40, bumpMarks, TINY)
    + piece('group-page', CHAT.x + 420, CHAT.y, `<g transform="scale(${CHAT.size})">${theGroupPage()}</g>`, HIDDEN)
    + piece('group-message', CHAT.x + 24 * CHAT.size, CHAT.y + 362 * CHAT.size, `<g transform="scale(${CHAT.size})">${aMessageForTheGroup}</g>`, TINY);
}

export const GROUP_PAGE_IN_PLACE = { x: CHAT.x, y: CHAT.y };
/** Where the stranger hits the dome, and where they fall to. */
export const STRANGER_HITS = { x: HER_WORLD.x - 348, y: HER_WORLD.y - 12 };
export const STRANGER_FALLS_TO = { x: HER_WORLD.x - 470, y: HER_WORLD.y + 330 };
