// Shots 1 and 2 of part 2 of "What is an instance": lunch break at Priya's desk in the office. A steel
// tiffin whose lid comes off, the clock in the corner of her screen turning 1:00 PM, Priya's arm lifting
// her phone, and the manager's arm resting (her own phone put away, so only Priya holds one). Everything
// is drawn where Priya sits (her desk is at OFFICE.x, OFFICE.y + 170) and starts hidden.

import { piece, HIDDEN, TINY } from '../../film-drawing-basics.js';
import { OFFICE } from './world-office.js';

const PRIYA = { x: OFFICE.x, y: OFFICE.y + 170 };
const TIFFIN = { x: PRIYA.x - 112, y: PRIYA.y - 10 };
const STEEL = ['#d7dde4', '#c6ced7', '#b6bfc9'];

/** Three steel tiers with clips at the sides and lunch (dal and a green chilli) in the top one. */
function tiffinTiers() {
  const tiers = STEEL.map((steel, i) => `<rect x="-22" y="${4 + i * 13}" width="44" height="13" rx="5" fill="${steel}"/>
    <rect x="-22" y="${4 + i * 13}" width="44" height="2.5" rx="1.2" fill="#f2f5f8"/>`).join('');
  return `<g transform="scale(1.5)"><ellipse cx="0" cy="46" rx="34" ry="6" fill="#000" opacity=".12"/>${tiers}
    <path d="M-24 8 v32 M24 8 v32" stroke="#8d98a5" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="0" cy="5" rx="21" ry="5" fill="#f2a93b"/><ellipse cx="-7" cy="4" rx="7" ry="2.2" fill="#fde7a6"/><circle cx="8" cy="5" r="2" fill="#5a9e3a"/></g>`;
}

const tiffinLid = `<g transform="scale(1.5)"><rect x="-23" y="-5" width="46" height="10" rx="5" fill="#dde3ea"/>
  <path d="M-10 -5 q10 -12 20 0" stroke="#8d98a5" stroke-width="3" fill="none"/></g>`;

const steam = [0, 1, 2].map((i) => `<path d="M${-13 + i * 13} -2 q-7 -12 0 -24 t0 -24" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".9"/>`).join('');

const screenClock = `<rect x="-4" y="-9" width="34" height="12" rx="3" fill="#1f2430"/>
  <text x="13" y="0" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">1:00 PM</text>`;

/** Priya's right arm holding her phone up beside her head; seen from behind, its screen faces us. */
const priyaHoldingHerPhone = `<path d="M52 104 Q104 92 96 40" stroke="#5b8def" stroke-width="20" stroke-linecap="round" fill="none"/>
  <circle cx="96" cy="40" r="9" fill="#e9b48f"/><g transform="rotate(8 98 6)"><rect x="80" y="-30" width="38" height="66" rx="7" fill="#1f2430"/>
  <rect x="83.5" y="-25" width="31" height="56" rx="4" fill="#bfe3f7"/><ellipse cx="99" cy="14" rx="12" ry="4.5" fill="#8a6040"/>
  <ellipse cx="99" cy="11" rx="12.5" ry="3" fill="#6cc26b"/><path d="M93 -16 l5 6 l-5 6 l-5 -6z" fill="#ff7a59"/>
  <rect x="89" y="22" width="20" height="6" rx="3" fill="#ff7a59"/></g>`;

/** Everything for lunch at Priya's desk. */
export function drawLunchAtPriyasDesk() {
  return piece('tiffin', TIFFIN.x, TIFFIN.y, tiffinTiers(), HIDDEN)
    + piece('tiffin-lid', TIFFIN.x, TIFFIN.y + 1, tiffinLid, HIDDEN)
    + piece('tiffin-steam', TIFFIN.x, TIFFIN.y + 4, steam, HIDDEN)
    + piece('priyas-screen-clock', PRIYA.x + 52, PRIYA.y - 66, screenClock, TINY)
    + piece('priyas-phone-arm', PRIYA.x, PRIYA.y + 40, priyaHoldingHerPhone, HIDDEN)
    + piece('manager-resting-arm', OFFICE.x + 380, PRIYA.y, '<path d="M-52 104 Q-68 128 -62 160" stroke="#6cc0a8" stroke-width="22" stroke-linecap="round" fill="none"/>', HIDDEN)
    + piece('office-dim', PRIYA.x, PRIYA.y, '<rect x="-420" y="-240" width="840" height="480" fill="#0f172a"/>', HIDDEN);
}

/** Where the tiffin's lid lands when Priya opens it, beside the tiffin. */
export const LID_PUT_ASIDE = { x: TIFFIN.x - 40, y: TIFFIN.y + 58 };
export const PRIYAS_DESK = PRIYA;
