// Part 5 of "What is an instance", "Its own address":
//   the invite   beside Priya's world, Meena's phone: a chat with Priya and the link card she sent, "Join
//                Priya's world"; a tap on it, and a dotted path from the card into Priya's world only
//   the address  in part 1's browser (world-browser.js), a glow round the address bar while the voice says
//                "address", and after acme.service-now.com opens, a line under "acme" with a tag saying
//                it is Acme's own address (the name before .service-now.com says whose ServiceNow it is)
// Everything starts hidden.

import { piece, HIDDEN, TINY, PRIYA } from './game-world-kit.js';
import { PRIYAS_GROUP, roundPictureOf } from './priyas-game-group.js';
import { BROWSER } from './world-browser.js';

export const MEENAS_PHONE = { x: PRIYA.x + 470, y: PRIYA.y - 40 };
/** The camera on Priya's world and Meena's phone side by side. */
export const HER_WORLD_AND_THE_PHONE = [PRIYA.x + 220, 300, .95];
const BUTTON = { x: 0, y: 92 };   // the link card's Join button, from the middle of the phone

const linkCard = `<rect x="-70" y="10" width="140" height="104" rx="10" fill="#fff"/>
  <rect x="-70" y="10" width="140" height="44" rx="10" fill="#cdeefc"/><rect x="-70" y="40" width="140" height="14" fill="#cdeefc"/>
  <path d="M-46 20 L-36 30 L-46 40 L-56 30z" fill="#ff7a59"/><path d="M-46 40 q4 6 -1 10" stroke="#ff7a59" stroke-width="1.6" fill="none"/>
  <text x="-28" y="35" font-size="12" font-weight="800" fill="#0c4a6e">Kite Islands</text>
  <text x="-60" y="70" font-size="10" fill="#334155">Lunch match in my world!</text>
  <rect x="-54" y="${BUTTON.y - 12}" width="108" height="24" rx="12" fill="#ff7a59"/>
  <text y="${BUTTON.y + 4}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">Join Priya’s world</text>`;

function meenasPhone() {
  return `<rect x="-94" y="-168" width="188" height="336" rx="28" fill="#111827"/>
    <rect x="-84" y="-156" width="168" height="312" rx="20" fill="#efeae2"/>
    <path d="M-84 -136 a20 20 0 0 1 20 -20 h128 a20 20 0 0 1 20 20 v38 h-168z" fill="#008069"/>
    <g transform="translate(-52 -118) scale(.75)">${roundPictureOf(PRIYAS_GROUP[0], '#fff')}</g>
    <text x="-30" y="-120" font-size="14" font-weight="800" fill="#fff">Priya</text>
    <text x="-30" y="-105" font-size="10" fill="#d1fae5">online</text>
    <rect x="-76" y="-82" width="96" height="26" rx="8" fill="#fff"/><text x="-68" y="-65" font-size="11" fill="#111b21">Free at 1?</text>
    <rect x="-6" y="-46" width="82" height="26" rx="8" fill="#d9fdd3"/><text x="2" y="-29" font-size="11" fill="#111b21">Yes! Send it</text>
    <g transform="translate(-4 -24)">${linkCard}</g>`;
}

const tagSaying = (text, width) => `<rect x="${-width / 2}" y="-16" width="${width}" height="32" rx="16" fill="#fff8eb" stroke="#ff7a59" stroke-width="2.5"/>
  <text y="6" font-size="15" font-weight="800" fill="#9a3412" text-anchor="middle">${text}</text>`;

/** Meena's phone, its tap, the path into Priya's world, and the address bar's glow, line and tag. */
export function drawItsOwnAddress() {
  const { x, y } = MEENAS_PHONE;
  const button = { x: x - 4 + BUTTON.x, y: y - 24 + BUTTON.y };
  const left = BROWSER.x - 440;
  const top = BROWSER.y - 260;
  return piece('meenas-phone', x, y, meenasPhone(), HIDDEN)
    + piece('meenas-phone-tag', x, y - 196, tagSaying('Meena’s phone', 170), TINY)
    + piece('join-tap', button.x, button.y, '<circle r="16" fill="#fff" opacity=".55"/><circle r="26" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>', TINY)
    + piece('join-path', 0, 0, `<path d="M${button.x - 56} ${button.y} C${button.x - 180} ${button.y - 40} ${PRIYA.x + 260} ${PRIYA.y - 230} ${PRIYA.x + 120} ${PRIYA.y - 190}"
      fill="none" stroke="#ff7a59" stroke-width="5" stroke-dasharray="4 12" stroke-linecap="round"/>
      <path d="M${PRIYA.x + 120} ${PRIYA.y - 190} l18 -12 l-2 18z" fill="#ff7a59"/>`, HIDDEN)
    + piece('address-bar-glow', 0, 0, `<rect x="${left + 74}" y="${top + 39}" width="782" height="36" rx="18" fill="none" stroke="#ffc94d" stroke-width="5" filter="url(#glow-small)"/>`, HIDDEN)
    + piece('address-name-line', left + 116, top + 66, '<rect width="38" height="4" rx="2" fill="#ff7a59"/>', TINY)
    + piece('address-name-tag', left + 420, top + 57, tagSaying('← Acme’s own address', 220), TINY);
}
