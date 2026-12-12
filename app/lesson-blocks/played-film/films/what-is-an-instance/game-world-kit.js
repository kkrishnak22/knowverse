// The drawing kit of the "What is an instance" film: a game where every friend group plays in its own
// floating world (many worlds run together on the game company's computers, world-game-servers.js). Our
// own rounded game look (no real game's art). The things every world is drawn from: a world and a
// player. Each is drawn around its own (0, 0), where it stands.

export { piece, HIDDEN, TINY, words, makeRandom } from '../../film-drawing-basics.js';

export const COLOUR = {
  ink: '#0b1022', text: '#e8eaf6', dim: '#8a93b8', grass: '#4ade80', grassDark: '#16a34a', grassEdge: '#86efac',
  earth: '#92400e', earthDark: '#78350f', rock: '#57534e', skin: '#f2c9a0',
  skinDark: '#c68a5a', fire: '#f97316', fireHot: '#fde047', smoke: '#475569', ravi: '#a78bfa', priya: '#38bdf8',
};

/** Where the worlds float: the middle of each world's grass top. */
export const RAVI = { x: 700, y: 360 };
export const PRIYA = { x: 1500, y: 360 };
export const WORLD_WIDTH = 440;

/** A floating world: a grass top made of tiles, earth and rock hanging under it like a tooth. */
export function world(colourOfItsGroup) {
  const half = WORLD_WIDTH / 2;
  const tiles = Array.from({ length: 10 }, (_, i) => `<rect x="${-half + 6 + i * 43}" y="-2" width="39" height="12" rx="4" fill="${i % 2 ? COLOUR.grass : COLOUR.grassEdge}" opacity=".55"/>`).join('');
  return `<path d="M${-half} 18 Q${-half + 30} 70 ${-half + 90} 90 L-40 150 Q0 172 40 150 L${half - 90} 90 Q${half - 30} 70 ${half} 18z" fill="${COLOUR.earth}"/>
    <path d="M${-half + 60} 60 L-30 130 L0 150 L-60 70z M${half - 70} 50 L40 120 L70 60z" fill="${COLOUR.earthDark}"/>
    <path d="M-60 100 L-20 128 L-44 136z M90 84 L50 112 L70 74z" fill="${COLOUR.rock}"/>
    <rect x="${-half}" y="-6" width="${WORLD_WIDTH}" height="28" rx="12" fill="${COLOUR.grassDark}"/>
    <rect x="${-half}" y="-10" width="${WORLD_WIDTH}" height="20" rx="10" fill="${COLOUR.grass}"/>${tiles}
    <rect x="${-half}" y="-10" width="${WORLD_WIDTH}" height="20" rx="10" fill="none" stroke="${colourOfItsGroup}" stroke-width="2" opacity=".6"/>`;
}

/** Hair a player can have, drawn around the head at (0, -42): short (the default), long, or a ponytail. */
const HAIR = {
  short: (colour) => `<path d="M-15 -46 a15 14 0 0 1 30 0 q-15 -6 -30 0z" fill="${colour}"/>`,
  long: (colour) => `<path d="M-16 -30 q-4 -28 16 -28 q20 0 16 28 l-4 -12 q-12 -8 -24 0z" fill="${colour}"/>`,
  ponytail: (colour) => `${HAIR.short(colour)}<path d="M13 -50 q12 6 8 22 q-4 -8 -10 -12z" fill="${colour}"/>`,
};

/** A game player: big round head, short body; `colour` is their shirt. Stands on (0, 0), about 54 tall. */
export function player(colour, { cap = '', face = 'smile', hair = 'short', hairColour = '#3f2a1d', skin = COLOUR.skin } = {}) {
  const mouth = face === 'smile' ? '<path d="M-5 -36 q5 4 10 0" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round"/>'
    : '<ellipse cx="0" cy="-35" rx="4" ry="5" fill="#111"/>';
  return `<ellipse cx="0" cy="1" rx="15" ry="4" fill="#000" opacity=".3"/>
    <rect x="-9" y="-14" width="7" height="14" rx="3" fill="#334155"/><rect x="2" y="-14" width="7" height="14" rx="3" fill="#334155"/>
    <rect x="-13" y="-32" width="26" height="22" rx="9" fill="${colour}"/>
    <circle cy="-42" r="15" fill="${skin}"/><circle cx="-5" cy="-44" r="2.2" fill="#111"/><circle cx="5" cy="-44" r="2.2" fill="#111"/>${mouth}
    ${cap ? `<path d="M-15 -48 a15 13 0 0 1 30 0z" fill="${cap}"/><rect x="0" y="-50" width="20" height="5" rx="2.5" fill="${cap}"/>` : HAIR[hair](hairColour)}`;
}
