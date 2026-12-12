// The people in the office of part 1, seen from behind so their screens face us. Each does something
// different and easy to read in a second, so the office looks lived in, not copied:
//   typing    elbows in, shoulders twitching as they type or click (a mouse hand seen from behind
//             looks like a wave, so clicks show as a cursor on the screen instead)
//   call      typing while talking on a headset (the IT agent)
//   tea       holding a cup of tea in the left hand, steam rising (the HR agent; the right side is
//             hidden behind Priya's desk plant)
//   phone     holding a phone up beside the head (the manager approving a request)
//   standing  up from the chair, pointing at something on the screen (the change manager)
// Pieces each scene can move: `${id}-head` (a nod), `${id}-arms` (taps, clicks, a sip),
// `${id}-steam-0..2`, `${id}-phone-tick`.

import { piece, TINY } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';

const sleeve = (side, shirt) => `<path d="M${52 * side} 104 Q${68 * side} 128 ${62 * side} 160" stroke="${shirt}" stroke-width="22" stroke-linecap="round" fill="none"/>`;
const reachingArm = (to, shirt) => `<path d="M${to.from} 104 Q${to.bend[0]} ${to.bend[1]} ${to.hand[0]} ${to.hand[1]}" stroke="${shirt}" stroke-width="20" stroke-linecap="round" fill="none"/>
  <circle cx="${to.hand[0]}" cy="${to.hand[1]}" r="9" fill="${C.skin}"/>`;

const POSES = {
  typing: (id, shirt) => piece(`${id}-arms`, 0, 0, sleeve(-1, shirt) + sleeve(1, shirt)),
  call: (id, shirt) => piece(`${id}-arms`, 0, 0, sleeve(-1, shirt) + sleeve(1, shirt)),
  tea: (id, shirt) => `${sleeve(1, shirt)}${piece(`${id}-arms`, 0, 0, `${reachingArm({ from: -52, bend: [-100, 80], hand: [-80, 20] }, shirt)}
    <rect x="-94" y="-14" width="28" height="32" rx="6" fill="#fff"/><path d="M-94 -6 q-11 0 -11 8 t11 8" stroke="#fff" stroke-width="4" fill="none"/>
    <rect x="-92" y="-13" width="24" height="5" rx="2.5" fill="#8a5a3c"/>`)}
    ${[0, 1, 2].map((i) => piece(`${id}-steam-${i}`, -88 + i * 8, -18, `<path d="M0 0 q-6 -9 0 -18 t0 -18" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>`, 'data-o="0"')).join('')}`,
  phone: (id, shirt) => `${sleeve(1, shirt)}${piece(`${id}-arms`, 0, 0, `${reachingArm({ from: -52, bend: [-100, 96], hand: [-92, 40] }, shirt)}
    <g transform="rotate(-8 -96 6)"><rect x="-112" y="-26" width="32" height="56" rx="6" fill="#1f2430"/>
      <rect x="-109" y="-21" width="26" height="46" rx="3" fill="#eef2f6"/><rect x="-109" y="-21" width="26" height="8" rx="3" fill="${C.appTeal}"/>
      <rect x="-106" y="-8" width="20" height="3" rx="1.5" fill="#94a3b8"/><rect x="-106" y="-2" width="14" height="3" rx="1.5" fill="#cbd5e1"/>
      <rect x="-106" y="12" width="20" height="8" rx="4" fill="#2f9e5e"/>
      ${piece(`${id}-phone-tick`, -96, 4, '<circle r="11" fill="#2f9e5e"/><path d="M-5 0 l3.6 3.6 l6.4 -7" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round"/>', TINY)}</g>`)}`,
  standing: (id, shirt) => piece(`${id}-arms`, 0, 0, `${sleeve(-1, shirt)}${reachingArm({ from: 52, bend: [92, 40], hand: [90, -6] }, shirt)}
    <path d="M90 -6 l10 -14" stroke="${C.skin}" stroke-width="5" stroke-linecap="round"/>`),
};

function head(id, hair, look, pose) {
  const tail = look === 'ponytail' ? `<path d="M-6 52 C-14 86 6 112 -4 140 C14 118 22 86 6 52z" fill="${hair}"/><circle cx="0" cy="54" r="5.5" fill="#e85d75"/>` : '';
  const bun = look === 'bun' ? `<circle cx="0" cy="2" r="16" fill="${hair}"/>` : '';
  const headset = pose === 'call' ? `<path d="M-37 40 a37 37 0 0 1 74 0" stroke="#e8ecf2" stroke-width="10" fill="none"/>
    <rect x="-50" y="28" width="18" height="30" rx="8" fill="#e8ecf2"/><rect x="32" y="28" width="18" height="30" rx="8" fill="#e8ecf2"/>
    <path d="M-44 56 q-6 26 22 30" stroke="#e8ecf2" stroke-width="5" fill="none"/><circle cx="-20" cy="86" r="6" fill="#e8ecf2"/>` : '';
  return piece(`${id}-head`, 0, 0, `<circle cx="-31" cy="44" r="6.5" fill="${C.skin}"/><circle cx="31" cy="44" r="6.5" fill="${C.skin}"/>
    ${bun}<circle cx="0" cy="38" r="34" fill="${hair}"/>
    <path d="M-24 18 A30 30 0 0 1 14 8" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".18"/>${tail}${headset}`);
}

const chair = (x = 0) => `<rect x="${x - 54}" y="54" width="108" height="150" rx="24" fill="${C.chair}"/><rect x="${x - 54}" y="54" width="108" height="12" rx="6" fill="${C.chairLight}"/>`;

/** One person at their desk, seen from behind; standing people have pushed their chair aside. */
export function personFromBehind(id, { hair, shirt, look = 'short', pose = 'typing' }) {
  const body = `${POSES[pose](id, shirt)}
    <path d="M-68 230 C-70 136 -52 100 -24 92 L24 92 C52 100 70 136 68 230z" fill="${shirt}"/>
    <path d="M6 92 L24 92 C52 100 70 136 68 230 L10 230z" fill="#000" opacity=".1"/>
    <rect x="-12" y="62" width="24" height="34" rx="8" fill="${C.skinShade}"/>${head(id, hair, look, pose)}`;
  return pose === 'standing' ? `${chair(80)}<g transform="translate(-74 -58)">${body}</g>` : `${chair()}${body}`;
}
