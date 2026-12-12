// Asha's desk on her first day (shot 4 of part 1), drawn in her workplace's own space (0, 0 is the middle
// of the desk top; office-kit.js): a "Welcome, Asha!" card, a yellow company lanyard hanging off her
// monitor, and a dashed outline where her laptop should be. When the company has it ready, the laptop
// drops into the outline and a green tick shows. Each is its own piece, so the scene can bring them in
// on the spoken words (scenes-part-1.js).

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';

export const LAPTOP_SPOT = { x: -135, y: -31 };
export const LAPTOP_STARTS_AT = { x: LAPTOP_SPOT.x, y: -260 };
const YELLOW = '#ffc94d';
const LANYARD_SHIFT = -20;                      // pulled in from the monitor's corner, so the ID card stays in Asha's close-up (?film-check)

/** The back of an open laptop standing on the desk, centred on (0, 0). */
const laptopLid = (fill, more = '') => `<rect x="-37" y="-25" width="74" height="50" rx="5" fill="${fill}" ${more}/>`;

function welcomeCard() {
  return piece('asha-welcome', 56, -6, `<path d="M-40 0 L-36 -32 H36 L40 0z" fill="#fff"/><path d="M-36 -32 H36 L34 -28 H-34z" fill="${C.appTeal}"/>
    <text x="0" y="-15" font-size="8.4" font-weight="800" fill="${C.appTeal}" text-anchor="middle">Welcome, Asha!</text>
    <text x="0" y="-5.5" font-size="6.5" font-weight="700" fill="#64748b" text-anchor="middle">Day 1</text>`, 'data-s="0" data-o="0"');
}

/** The lanyard hangs over the monitor's top right corner, its card down the side. */
function lanyard() {
  return piece('asha-lanyard', LANYARD_SHIFT, 0, `<path d="M72 -163 Q86 -168 92 -158 L104 -118" stroke="${YELLOW}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M80 -163 Q92 -150 100 -118" stroke="${YELLOW}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>
    <rect x="91" y="-120" width="24" height="32" rx="3" fill="#fff"/><rect x="91" y="-120" width="24" height="8" rx="3" fill="#2e3550"/>
    <text x="103" y="-114" font-size="4.6" font-weight="900" fill="${YELLOW}" text-anchor="middle">ACME</text>
    <circle cx="103" cy="-104" r="4.5" fill="#e8a33d"/><rect x="96" y="-96" width="14" height="2.4" rx="1.2" fill="#94a3b8"/>`, HIDDEN);
}

function laptopSpot() {
  return piece('asha-laptop-spot', LAPTOP_SPOT.x, LAPTOP_SPOT.y, `${laptopLid('#eef2f6', 'stroke="#7c8aa3" stroke-width="2.4" stroke-dasharray="7 5"')}
    <text x="0" y="3" font-size="8" font-weight="700" fill="#64748b" text-anchor="middle">laptop</text>`, HIDDEN);
}

function laptop() {
  return `${piece('asha-laptop', LAPTOP_STARTS_AT.x, LAPTOP_STARTS_AT.y, `${laptopLid('#c9d1dc')}<rect x="-37" y="-25" width="74" height="6" rx="3" fill="#dfe5ec"/>
      <rect x="-8" y="-6" width="16" height="10" rx="2" fill="#2e3550"/><text x="0" y="1.4" font-size="4.4" font-weight="900" fill="${YELLOW}" text-anchor="middle">ACME</text>`, HIDDEN)}
    ${piece('asha-laptop-tick', LAPTOP_SPOT.x + 34, LAPTOP_SPOT.y - 28, `<circle r="12" fill="#2f9e5e"/><path d="M-5.5 0.5 l3.8 3.8 l7 -7.6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, 'data-s="0" data-o="0"')}`;
}

/** Everything of Asha's first day, to draw inside her workplace. */
export const ashasFirstDay = () => `${welcomeCard()}${lanyard()}${laptopSpot()}${laptop()}`;
