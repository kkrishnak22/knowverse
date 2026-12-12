// Ravi's world in the "What is an instance" film, next door to Priya's (the same neighbours as in the game
// company's rack in part 2), in daylight under its own dome: the palace his group builds (part 3), the
// dragon of his world that burns it down (part 4; it appears inside the dome, as part of his world's game),
// and the glow along his dome that keeps the trouble inside. Every piece with an id is moved by scenes.js.

import { COLOUR, RAVI, piece, HIDDEN, TINY, world, player } from './game-world-kit.js';
import { DOME, daytimeSign } from './world-her-own-world.js';
import { domeOutline } from './world-two-worlds.js';

const tower = (x, height, dome) => `<rect x="${x - 18}" y="${-height}" width="36" height="${height}" rx="4" fill="#fbcfe8"/>
    <rect x="${x - 22}" y="${-height - 6}" width="44" height="10" rx="4" fill="#f9a8d4"/>
    <path d="M${x - 20} ${-height - 6} Q${x} ${-height - 6 - dome * 2} ${x + 20} ${-height - 6}z" fill="#f59e0b"/>
    <rect x="${x - 1}" y="${-height - 6 - dome * 1.6}" width="2" height="18" fill="#78350f"/><path d="M${x + 1} ${-height - 6 - dome * 1.6} l14 5 l-14 5z" fill="${COLOUR.ravi}"/>
    <rect x="${x - 6}" y="${-height + 18}" width="12" height="18" rx="6" fill="#7c2d12"/>`;

/** The palace Ravi's group built: a big dome between two towers, our own drawing. */
function palace() {
  return `<ellipse cx="0" cy="2" rx="130" ry="7" fill="#000" opacity=".25"/>
    ${tower(-96, 120, 18)}${tower(96, 120, 18)}
    <rect x="-74" y="-104" width="148" height="104" rx="6" fill="#fce7f3"/>
    <rect x="-80" y="-112" width="160" height="12" rx="5" fill="#f9a8d4"/>
    <path d="M-62 -112 Q0 -210 62 -112z" fill="#fbbf24"/><circle cy="-176" r="6" fill="#f59e0b"/>
    <path d="M-22 0 v-44 a22 22 0 0 1 44 0 v44z" fill="#7c2d12"/>
    ${[-50, 50].map((x) => `<path d="M${x - 11} -54 v-22 a11 11 0 0 1 22 0 v22z" fill="#7c2d12"/>`).join('')}`;
}

/** The palace after the fire: dark, broken walls and a few stones. */
function ruins() {
  return `<path d="M-120 0 L-118 -64 L-100 -80 L-86 -40 L-60 -70 L-40 -30 L-10 -58 L14 -24 L40 -66 L62 -36 L86 -84 L104 -60 L120 -70 L122 0z" fill="#3f3f46"/>
    <path d="M-100 0 L-96 -40 L-70 -30 L-50 -50 L-20 -20 L20 -36 L50 -20 L80 -46 L100 -30 L104 0z" fill="#27272a"/>
    ${[[-130, -6], [-70, -4], [30, -5], [118, -6], [140, -3]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="9" rx="3" fill="#52525b"/>`).join('')}`;
}

const flame = (size) => `<path d="M0 0 C${-size * .6} ${-size * .3} ${-size * .5} ${-size * .9} 0 ${-size * 1.5} C${size * .5} ${-size * .9} ${size * .6} ${-size * .3} 0 0z" fill="${COLOUR.fire}"/>
    <path d="M0 0 C${-size * .3} ${-size * .2} ${-size * .25} ${-size * .6} 0 ${-size * .9} C${size * .25} ${-size * .6} ${size * .3} ${-size * .2} 0 0z" fill="${COLOUR.fireHot}"/>`;

/** Our dragon, side on and facing right: its wing is its own piece so it can flap, its fire too. */
function dragon() {
  const wing = `<path d="M0 0 C-20 -50 -70 -70 -110 -60 C-90 -46 -84 -30 -88 -14 C-66 -24 -50 -10 -46 4z" fill="#15803d"/>
      <path d="M0 0 C-30 -40 -70 -56 -104 -56 M-10 -6 C-40 -30 -64 -34 -84 -14" stroke="#14532d" stroke-width="2.5" fill="none"/>`;
  const fire = `<path d="M0 0 C40 -12 90 -6 130 20 C96 26 60 30 0 8z" fill="${COLOUR.fire}" opacity=".95"/><path d="M0 2 C36 -4 70 2 100 18 C70 20 40 20 0 7z" fill="${COLOUR.fireHot}"/>`;
  return `<path d="M-70 10 C-110 14 -140 0 -160 -20 C-138 -6 -112 -2 -84 -6z" fill="#16a34a"/><path d="M-160 -20 l-12 -4 l6 12z" fill="#dc2626"/>
    <ellipse cx="-30" cy="6" rx="58" ry="26" fill="#22c55e"/><ellipse cx="-24" cy="14" rx="40" ry="14" fill="#bbf7d0"/>
    ${[-56, -36, -16].map((x) => `<path d="M${x} -18 l8 -14 l8 14z" fill="#dc2626"/>`).join('')}
    <path d="M18 -8 C34 -24 44 -30 58 -30 C78 -30 88 -20 88 -8 C88 4 74 10 56 8 C40 6 30 4 18 6z" fill="#22c55e"/>
    <path d="M60 -30 l-4 -16 l10 12 M74 -28 l2 -16 l6 14" stroke="#facc15" stroke-width="4" stroke-linecap="round"/>
    <circle cx="70" cy="-16" r="5" fill="#fff"/><circle cx="72" cy="-16" r="2.5" fill="#111"/><circle cx="86" cy="-6" r="1.8" fill="#14532d"/>
    <path d="M-50 28 v12 M-14 30 v12" stroke="#15803d" stroke-width="7" stroke-linecap="round"/>
    ${piece('dragon-wing', -24, -10, wing)}${piece('dragon-fire', 88, -2, fire, TINY)}`;
}

/** Ravi's friends: [piece, how far from the middle of the world, shirt colour]. */
export const RAVIS_GROUP = [['ravi-p0', -150, COLOUR.ravi], ['ravi-p1', 160, '#f472b6'], ['ravi-p2', 190, '#fbbf24']];

/** Everything in Ravi's world. */
export function drawRavisWorld() {
  const { x, y } = RAVI;
  return piece('ravi-world', x, y, world(COLOUR.ravi))
    + piece('ravi-sign', x - 196, y - 8, daytimeSign('Ravi’s world', COLOUR.ravi, '#6d28d9'))
    + piece('palace', x + 10, y - 8, palace(), TINY)
    + piece('ruins', x + 10, y - 8, ruins(), HIDDEN)
    + [[-96, -120, 36], [-20, -150, 50], [44, -110, 40], [100, -112, 32]].map(([dx, dy, size], i) => piece(`flame-${i}`, x + 10 + dx, y - 8 + dy + size * 1.5, flame(size), TINY)).join('')
    + piece('smoke', x + 10, y - 150, [[-50, 0, 40], [10, -40, 54], [70, -10, 36]].map(([dx, dy, r]) => `<circle cx="${dx}" cy="${dy}" r="${r}" fill="${COLOUR.smoke}" opacity=".55"/>`).join(''), HIDDEN)
    + RAVIS_GROUP.map(([id, dx, shirt]) => piece(id, x + dx, y - 8, player(shirt), HIDDEN) + piece(`${id}-shock`, x + dx, y - 8, player(shirt, { face: 'shock' }), HIDDEN)).join('')
    + piece('dragon', x - 150, y - 100, `<g transform="scale(.7)">${dragon()}</g>`, HIDDEN)
    + piece('ravi-dome', x, y, DOME)
    + piece('ember', x + 40, y - 120, `<circle r="7" fill="${COLOUR.fireHot}"/><circle r="12" fill="${COLOUR.fire}" opacity=".4"/>`, HIDDEN)
    + piece('ravi-bubble', x, y, domeOutline(COLOUR.ravi), HIDDEN)
    + piece('fizz', x + 230, y - 122, Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<line x1="${(Math.cos(a) * 8).toFixed(1)}" y1="${(Math.sin(a) * 8).toFixed(1)}" x2="${(Math.cos(a) * 20).toFixed(1)}" y2="${(Math.sin(a) * 20).toFixed(1)}" stroke="${COLOUR.fireHot}" stroke-width="3" stroke-linecap="round"/>`; }).join(''), TINY);
}
