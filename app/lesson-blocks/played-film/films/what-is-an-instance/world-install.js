// "Nobody here installed anything" (shot 8 of part 1): a boxed "INSTALL" software pack drops onto the
// office's front desks while everyone keeps working, bursts into pieces and leaves a green tick; it is
// drawn in the office's world space so it lands there. Also the place the camera goes next (shot 9,
// amazon-computers.js): a laptop with a browser, which shows amazon.in, beside Amazon's computers.

import { piece, HIDDEN, words } from '../../film-drawing-basics.js';
import { theAppOnTheScreen } from './office-kit.js';
import { OFFICE } from './world-office.js';
import { amazonOnTheLaptop, amazonsComputers, pageCards } from './amazon-computers.js';

export const INSTALL_DESK = { x: -7300, y: 300 };
const X = INSTALL_DESK.x;
const Y = INSTALL_DESK.y;
export const BOX_RESTS_AT = { x: OFFICE.x + 190, y: OFFICE.y + 100 };   // on the office's front desks, between Priya's and the manager's screens
const BOX_SIZE = 0.8;
const BIT_COLOURS = ['#e46a6a', '#f5b544', '#5b8def', '#9b7bd8', '#e46a6a', '#f5b544'];

function room() {
  return `<rect x="${X - 700}" y="${Y - 400}" width="1400" height="800" fill="#e6eef6"/>
    <rect x="${X - 700}" y="${Y + 110}" width="1400" height="300" fill="#b9c6d6"/>
    <rect x="${X - 700}" y="${Y + 110}" width="1400" height="10" fill="#cdd8e5"/>`;
}

function laptopWithBrowser() {
  const left = X - 380;
  const top = Y - 180;
  return `<path d="M${left - 40} ${Y + 112} h400 l-30 -36 h-340z" fill="#b8c0cc"/>
    <rect x="${left - 14}" y="${top - 14}" width="348" height="242" rx="12" fill="#2b3140"/>
    <rect x="${left}" y="${top}" width="320" height="214" fill="#cfd8e4"/>
    <rect x="${left}" y="${top + 16}" width="320" height="18" fill="#fff"/>
    <rect x="${left + 30}" y="${top + 19}" width="200" height="12" rx="6" fill="#eef2f6"/>
    <text x="${left + 40}" y="${top + 28.5}" font-size="8.5" fill="#334155">acme.service-now.com</text>
    <g transform="translate(${left} ${top + 34}) scale(${(320 / 168).toFixed(3)} ${(180 / 98).toFixed(3)})">${theAppOnTheScreen('install')}</g>
    ${amazonOnTheLaptop(left, top)}
    ${piece('install-tick', left + 300, top + 190, `<circle r="30" fill="#2f9e5e"/><path d="M-13 1 l9 9 l17 -19" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, 'data-s="0" data-o="0"')}`;
}

/** The software box: a tall carton with "INSTALL" on it and a disc, waiting above the office. */
function box() {
  return piece('install-box', BOX_RESTS_AT.x, BOX_RESTS_AT.y - 700, `<g transform="scale(${BOX_SIZE})"><ellipse cx="0" cy="80" rx="90" ry="12" fill="#000" opacity=".15"/>
    <path d="M-80 -110 l30 -24 h140 l-30 24z" fill="#ffb23f"/>
    <path d="M60 -110 l30 -24 v190 l-30 24z" fill="#d9871f"/>
    <rect x="-80" y="-110" width="140" height="190" fill="#f59e0b"/>
    ${words(-10, -62, 'INSTALL', 25, '#ffffff', 'font-weight="900"')}
    <circle cx="-10" cy="10" r="38" fill="#e5e7eb"/><circle cx="-10" cy="10" r="38" fill="url(#install-disc)"/><circle cx="-10" cy="10" r="9" fill="#f59e0b"/>
    <rect x="-66" y="58" width="112" height="10" rx="5" fill="#fff" opacity=".5"/>
    </g><defs><linearGradient id="install-disc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c7d2fe"/><stop offset=".5" stop-color="#fbcfe8"/><stop offset="1" stop-color="#a7f3d0"/></linearGradient></defs>`);
}

/** The green tick where the box was: nothing needed installing. */
function officeTick() {
  return piece('office-install-tick', BOX_RESTS_AT.x, BOX_RESTS_AT.y - 40, `<circle r="34" fill="#2f9e5e"/><path d="M-15 1 l10 10 l20 -22" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, 'data-s="0" data-o="0"');
}

/** Pieces of the box that fly out when it bursts; each starts hidden where the box lands. */
function burstBits() {
  return BIT_COLOURS.map((colour, i) => piece(`install-bit-${i}`, BOX_RESTS_AT.x, BOX_RESTS_AT.y - 20,
    `<rect x="-22" y="-16" width="44" height="32" rx="4" fill="${colour}" transform="rotate(${i * 37})"/>`, HIDDEN)).join('');
}

export const BURST_TO = [[-260, -230], [-120, -330], [60, -360], [210, -300], [320, -150], [-330, -80]];

export function drawTheInstallDesk() {
  return piece('install-desk', 0, 0, `${room()}${laptopWithBrowser()}${amazonsComputers(X, Y)}${pageCards(X, Y)}${box()}${burstBits()}${officeTick()}`);
}
