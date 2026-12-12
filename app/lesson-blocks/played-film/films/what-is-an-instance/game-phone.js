// Shot 2 of part 2 of "What is an instance": Priya's phone rises from her hand until it fills the picture,
// showing the game's "Play with friends" screen. The game, Kite Islands, is our own made-up game (no real
// game's name or art). Her three friends pop in one by one with green "online" dots. Drawn at the size it
// has in the picture (the camera is at 1.45 on Priya's desk); the piece grows from small in her hand.

import { piece, TINY } from '../../film-drawing-basics.js';
import { PRIYAS_GROUP, roundPictureOf } from './priyas-game-group.js';

const SHIRT_OF_THE_ROW = ['#dbe8ff', '#ffe4e6', '#e0f2fe', '#fef3c7'];

const floatingIsland = (x, y, size) => `<g opacity=".75"><ellipse cx="${x}" cy="${y}" rx="${size}" ry="${size / 3}" fill="#a9774f"/>
  <ellipse cx="${x}" cy="${y - 5}" rx="${size + 1}" ry="${size / 6}" fill="#7cc36a"/></g>`;

/** One row of the friends list: the person's round picture, their name, and (friends only) "online". */
function friendRow(person, i) {
  const name = i === 0 ? `${person.name} <tspan fill="#ff7a59" font-size="12">(you)</tspan>` : person.name;
  const online = i === 0 ? '' : piece(`game-online-${i - 1}`, 176, 0, `<text x="-10" y="5" font-size="11" fill="#16a34a" text-anchor="end">online</text>
    <circle r="7" fill="#22c55e" stroke="#fff" stroke-width="2.5"/>`, TINY);
  return `<circle r="21" fill="${SHIRT_OF_THE_ROW[i]}"/>${roundPictureOf(person, i === 0 ? '#ff7a59' : '#fff')}
    <text x="34" y="5" font-size="15" font-weight="700" fill="#16324f">${name}</text>${online}`;
}

/** The phone and its screen, drawn around the middle of the picture. */
function thePhoneScreen() {
  const rows = PRIYAS_GROUP.map((person, i) => (i === 0
    ? `<g transform="translate(-86 -8)">${friendRow(person, 0)}</g>`
    : piece(`game-friend-${i - 1}`, -86, -8 + i * 47, friendRow(person, i), TINY))).join('');
  return `<rect x="-154" y="-260" width="308" height="524" rx="36" fill="#1f2430"/>
    <rect x="-142" y="-248" width="284" height="500" rx="26" fill="#bfe3f7"/>
    ${floatingIsland(-88, -120, 34)}${floatingIsland(104, -142, 26)}
    <path d="M-112 -212 l12 14 l-12 14 l-12 -14z" fill="#ff7a59"/><path d="M-112 -184 q6 14 -2 26" stroke="#ff7a59" stroke-width="2" fill="none"/>
    <text x="-92" y="-190" font-size="22" font-weight="800" fill="#16324f">Kite Islands</text>
    <circle cx="86" cy="-197" r="10" fill="#ffc93c"/><text x="102" y="-190" font-size="16" font-weight="700" fill="#16324f">250</text>
    <rect x="-124" y="-96" width="248" height="270" rx="18" fill="#fff"/>
    <text x="-104" y="-66" font-size="17" font-weight="800" fill="#16324f">Play with friends</text>
    <text x="-104" y="-46" font-size="12.5" fill="#64748b">Your group · 4 players</text>${rows}
    <rect x="-96" y="188" width="192" height="46" rx="23" fill="#ff7a59"/>
    <text x="0" y="217" font-size="17" font-weight="800" fill="#fff" text-anchor="middle">Play together</text>
    <rect x="-28" y="-244" width="56" height="8" rx="4" fill="#1f2430"/>`;
}

/** The phone, small and hidden in Priya's hand until it rises. `hand`: where her phone is. */
export function drawTheGamePhone(hand) {
  return piece('game-phone', hand.x, hand.y, thePhoneScreen(), 'data-s="0.1" data-o="0"');
}
