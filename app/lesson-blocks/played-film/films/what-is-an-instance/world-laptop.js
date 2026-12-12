// Shot 5 of part 1: Priya's laptop stops working. Her laptop up close on her desk: its screen flickers,
// then shows one problem at a time (priyas-laptop-problems.js). Then her phone rises into the picture
// with ServiceNow open; the problem types itself into a form, Submit is pressed and a ticket pops out
// (the ticket itself is in world-ticket.js).

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { theAppOnTheScreen } from './office-kit.js';
import { theLaptopProblems, chargeLight } from './priyas-laptop-problems.js';

export const LAPTOP = { x: -4700, y: 300 };
const L = LAPTOP.x - 150;                                    // the laptop's middle
const SCREEN = { left: L - 230, top: LAPTOP.y - 210, width: 460, height: 268 };
export const PHONE = { x: LAPTOP.x + 300, y: LAPTOP.y + 20 }; // where the phone ends up
export const PROBLEM_TEXT = "Laptop won't turn on";

function desk() {
  return `<rect x="${LAPTOP.x - 700}" y="${LAPTOP.y - 400}" width="1400" height="800" fill="#e9dccb"/>
    <rect x="${LAPTOP.x - 700}" y="${LAPTOP.y + 110}" width="1400" height="300" fill="#c9a77f"/>
    <rect x="${LAPTOP.x - 700}" y="${LAPTOP.y + 110}" width="1400" height="10" fill="#dcbf9b"/>
    <circle cx="${LAPTOP.x + 470}" cy="${LAPTOP.y - 220}" r="210" fill="#fff4dc" opacity=".55"/>
    <path d="M${LAPTOP.x + 360} ${LAPTOP.y + 110} l30 -110 h80 l30 110z" fill="#e7d3bd"/>
    <path d="M${LAPTOP.x + 430} ${LAPTOP.y} c-30 -60 -50 -90 -60 -140 c30 20 50 60 60 140 M${LAPTOP.x + 430} ${LAPTOP.y} c10 -70 30 -110 60 -140 c0 40 -20 90 -60 140" fill="#5fa868"/>`;
}

function laptop() {
  const { left, top, width, height } = SCREEN;
  return `<path d="M${left - 60} ${LAPTOP.y + 112} h${width + 120} l-34 -40 h${-width - 52}z" fill="#b8c0cc"/>
    <path d="M${left - 60} ${LAPTOP.y + 112} h${width + 120} v8 h${-width - 120}z" fill="#8a94a3"/>
    <rect x="${L - 50}" y="${LAPTOP.y + 84}" width="100" height="16" rx="6" fill="#a3acb9"/>
    <rect x="${left - 16}" y="${top - 16}" width="${width + 32}" height="${height + 40}" rx="14" fill="#2b3140"/>
    <rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#0c0f16"/>`;
}

/** What the laptop shows: the app (working), a flicker of coloured bars, then the three problems. */
function laptopScreens() {
  const { left, top, width, height } = SCREEN;
  const working = `<g transform="translate(${left} ${top}) scale(${(width / 168).toFixed(3)} ${(height / 98).toFixed(3)})">${theAppOnTheScreen('laptop')}</g>`;
  const glitch = ['#e46a6a', '#5ad18a', '#5b8def', '#f5b544', '#ffffff', '#9b7bd8'].map((colour, i) => `<rect x="${left}" y="${top + i * (height / 6)}" width="${width}" height="${height / 6}" fill="${colour}" opacity=".85"/>`).join('');
  return `${piece('laptop-working', 0, 0, working)}${piece('laptop-glitch', 0, 0, glitch, HIDDEN)}${theLaptopProblems(SCREEN, L)}${chargeLight(L + 210, LAPTOP.y + 98)}`;
}

/** Priya's phone with ServiceNow open: a small incident form she fills in. It starts below the picture. */
function phone() {
  const field = (y, label) => `<text x="-88" y="${y}" font-size="13" fill="#64748b">${label}</text><rect x="-88" y="${y + 6}" width="176" height="30" rx="7" fill="#fff" stroke="#d6dde5"/>`;
  return piece('phone', PHONE.x, PHONE.y + 520, `<rect x="-118" y="-230" width="236" height="460" rx="34" fill="#1f2430"/>
    <rect x="-104" y="-214" width="208" height="428" rx="24" fill="#eef2f6"/>
    <rect x="-104" y="-214" width="208" height="64" rx="24" fill="#1d4a43"/><rect x="-104" y="-170" width="208" height="20" fill="#1d4a43"/>
    <text x="-86" y="-176" font-size="17" font-weight="800" fill="#fff">servicenow</text>
    <text x="-88" y="-122" font-size="18" font-weight="800" fill="#1f2937">Report a problem</text>
    ${field(-96, 'What is wrong?')}
    <text id="phone-problem" x="-80" y="-69" font-size="13.5" font-weight="600" fill="#1f2937"></text>
    ${field(-36, 'Urgency')}<text x="-80" y="-9" font-size="13.5" fill="#1f2937">High</text>
    ${piece('phone-submit', 0, 120, `<rect x="-88" y="-22" width="176" height="44" rx="22" fill="#2f9e5e"/><text y="7" font-size="17" font-weight="800" fill="#fff" text-anchor="middle">Submit</text>`)}
    ${[0, 1].map((i) => `<rect x="-88" y="${168 + i * 16}" width="${150 - i * 50}" height="8" rx="4" fill="#cbd5e1"/>`).join('')}`);
}

export function drawTheLaptopDesk() {
  return piece('laptop-desk', 0, 0, `${desk()}${laptop()}${laptopScreens()}${phone()}`);
}
