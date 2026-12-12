// The office of part 1 of "What is an instance", drawn in the film's world to the left of the game
// worlds: a sunny morning office high up in a city, a wall of windows, two rows of people at their desks
// seen from behind, every screen able to light up with the ServiceNow app. Priya sits in the middle of
// the front row; the shot starts on her screen and pulls back to show everyone (scenes.js).

import { piece } from '../../film-drawing-basics.js';
import { makeRandom } from './game-world-kit.js';
import { workplace, SCREEN } from './office-kit.js';
import { REQUEST_PAGES } from './app-pages-request.js';
import { OTHER_WORK_APPS } from './other-work-apps.js';
import { incidentList } from './app-pages-incident.js';
import { article } from './app-pages-article.js';
import { hrCase } from './app-pages-hr.js';
import { changeSchedule } from './app-pages-changes.js';
import { ashasFirstDay } from './asha-first-day.js';

const PAGES = { ...REQUEST_PAGES, incidents: incidentList, article, hrCase, changes: changeSchedule };

export const OFFICE = { x: -1400, y: 300 };
const FRONT_ROW_Y = OFFICE.y + 170;
const BACK_ROW_Y = OFFICE.y + 108;
const BACK_ROW_SIZE = 0.6;

// Who sits where: [id, x, row, hair, shirt, look, pose, page, other app]. Priya ('p') is in the middle of the front
// row; the back row sits in the gaps between the front desks so every screen can be seen. Everyone has a
// different real ServiceNow page open and does something different (office-people.js):
//   c1 the IT agent, on a call, working the incident list     c2 the HR agent, tea in hand, on an HR case
//   c3 reading a help article, scrolling                      c4 the change manager, standing, pointing at the Change Schedule
//   c6 Asha, ordering a new laptop from the Service Catalog   c7 her manager, approving it on the phone
// Three people start in another work app and open ServiceNow when they need it: c3 is in a spreadsheet,
// Asha in chat, her manager in mail (other-work-apps.js). The IT and HR agents and the change manager
// work in ServiceNow all day: their job is the requests that come in there.
// Asha's desk has no plant, which would hide the IT agent sitting behind her.
export const DESKS = [
  ['c1', -540, 'back', '#6b4128', '#f2a65a', 'short', 'call', 'incidents'], ['c2', -190, 'back', '#1d1a24', '#4fb3a5', 'bun', 'tea', 'hrCase'],
  ['c3', 190, 'back', '#3a2a1f', '#9b7bd8', 'short', 'typing', 'article', 'spreadsheet'], ['c4', 545, 'back', '#1d1a24', '#e46a6a', 'ponytail', 'standing', 'changes'],
  ['c6', -380, 'front', '#3a2a1f', '#e8a33d', 'bun', 'typing', 'catalogItem', 'chat'], ['p', 0, 'front', '#1b1726', '#5b8def', 'ponytail', 'typing'],
  ['c7', 380, 'front', '#2b2b33', '#6cc0a8', 'short', 'phone', 'approvals', 'mail'],
];

/** Where a person's screen is in the world (its middle), and how tall it is drawn there. */
export function screenOf(id) {
  const [, x, row] = DESKS.find((desk) => desk[0] === id);
  const size = row === 'back' ? BACK_ROW_SIZE : 1;
  const y = row === 'back' ? BACK_ROW_Y : FRONT_ROW_Y;
  return { x: OFFICE.x + x, y: y + (SCREEN.top + SCREEN.height / 2) * size, height: SCREEN.height * size };
}
export const PRIYAS_SCREEN = screenOf('p');
export const IN_ANOTHER_APP = DESKS.filter((desk) => desk[8]).map((desk) => desk[0]);

function gradients() {
  return `<defs>
    <linearGradient id="office-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e3cf"/><stop offset="1" stop-color="#eed6bd"/></linearGradient>
    <linearGradient id="office-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb7f0"/><stop offset=".65" stop-color="#bfe2fb"/><stop offset="1" stop-color="#ffe7c4"/></linearGradient>
    <linearGradient id="office-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb393"/><stop offset="1" stop-color="#b99b78"/></linearGradient>
    <linearGradient id="office-desk-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e6ee"/><stop offset="1" stop-color="#c7cede"/></linearGradient>
    <radialGradient id="office-sun"><stop offset="0" stop-color="#fffbea"/><stop offset=".35" stop-color="#fff1c9" stop-opacity=".8"/><stop offset="1" stop-color="#ffe7b0" stop-opacity="0"/></radialGradient>
    <clipPath id="office-window-glass"><rect x="${OFFICE.x - 640}" y="${OFFICE.y - 250}" width="1280" height="300"/></clipPath>
  </defs>`;
}

/** The city through the window: far towers pale with haze, nearer ones deeper blue with lit windows. */
function city() {
  const random = makeRandom(23);
  const row = (count, base, low, high, colour, lit) => Array.from({ length: count }, (_, i) => {
    const width = 40 + random() * 50;
    const x = OFFICE.x - 660 + (i / count) * 1320 + random() * 20;
    const height = low + random() * (high - low);
    const windows = lit ? Array.from({ length: Math.floor(height / 18) }, (_, k) => `<rect x="${(x + 8).toFixed(0)}" y="${(base - height + 10 + k * 18).toFixed(0)}" width="${(width - 16).toFixed(0)}" height="4" rx="2" fill="#fff" opacity=".22"/>`).join('') : '';
    return `<rect x="${x.toFixed(0)}" y="${(base - height).toFixed(0)}" width="${width.toFixed(0)}" height="${height.toFixed(0)}" fill="${colour}"/>${windows}`;
  }).join('');
  const base = OFFICE.y + 52;
  return `<g clip-path="url(#office-window-glass)">
    <rect x="${OFFICE.x - 640}" y="${OFFICE.y - 250}" width="1280" height="300" fill="url(#office-sky)"/>
    <circle cx="${OFFICE.x - 420}" cy="${OFFICE.y - 170}" r="230" fill="url(#office-sun)"/>
    <path d="M${OFFICE.x + 120} ${OFFICE.y - 200} q40 -26 80 -6 q30 -18 60 4 q26 2 20 16 h-170 q-14 -10 10 -14z" fill="#fff" opacity=".85"/>
    <path d="M${OFFICE.x - 160} ${OFFICE.y - 140} q30 -18 60 -4 q22 -12 44 4 h-110z" fill="#fff" opacity=".7"/>
    ${row(22, base, 120, 200, '#b7d0ea', false)}${row(16, base, 60, 150, '#88a9d4', true)}
  </g>`;
}

function room() {
  const frames = Array.from({ length: 6 }, (_, i) => `<rect x="${OFFICE.x - 646 + i * 256}" y="${OFFICE.y - 256}" width="12" height="312" rx="4" fill="#2e3550"/>`).join('');
  return `<rect x="${OFFICE.x - 900}" y="${OFFICE.y - 560}" width="1800" height="660" fill="url(#office-wall)"/>
    <rect x="${OFFICE.x - 900}" y="${OFFICE.y + 100}" width="1800" height="700" fill="url(#office-floor)"/>
    <rect x="${OFFICE.x - 900}" y="${OFFICE.y + 92}" width="1800" height="10" fill="#cbb69b"/>
    ${city()}${frames}
    <rect x="${OFFICE.x - 646}" y="${OFFICE.y - 256}" width="1292" height="12" rx="4" fill="#2e3550"/>
    <rect x="${OFFICE.x - 660}" y="${OFFICE.y + 48}" width="1320" height="14" rx="5" fill="#e8d8c3"/>
    <path d="M${OFFICE.x - 560} ${OFFICE.y + 102} L${OFFICE.x - 300} ${OFFICE.y + 102} L${OFFICE.x - 60} ${OFFICE.y + 420} L${OFFICE.x - 420} ${OFFICE.y + 420}z" fill="#fff6dc" opacity=".22"/>
    <path d="M${OFFICE.x - 50} ${OFFICE.y + 102} L${OFFICE.x + 210} ${OFFICE.y + 102} L${OFFICE.x + 470} ${OFFICE.y + 420} L${OFFICE.x + 110} ${OFFICE.y + 420}z" fill="#fff6dc" opacity=".18"/>`;
}

/** The company's name over the windows, so "acme" in the ServiceNow address later is this company. */
function companySign() {
  return `<rect x="${OFFICE.x - 92}" y="${OFFICE.y - 302}" width="184" height="42" rx="10" fill="#2e3550"/>
    <text x="${OFFICE.x}" y="${OFFICE.y - 271}" font-size="26" font-weight="900" fill="#ffd86b" text-anchor="middle" letter-spacing="6">ACME</text>`;
}

function plant(x, y, size) {
  return `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-30 0 l8 -60 h44 l8 60z" fill="#e7d3bd"/>
    ${[-50, -25, 0, 25, 50].map((lean, i) => `<path d="M0 -60 C${lean * .6} -120 ${lean * 1.6} -150 ${lean * 2} -${190 + (i % 2) * 40} C${lean * 1.2} -150 ${lean * .2} -110 0 -60z" fill="${i % 2 ? '#4f9a5b' : '#67b46f'}"/>`).join('')}</g>`;
}

export function drawTheOffice() {
  const rows = ['back', 'front'].map((row) => DESKS.filter((desk) => desk[2] === row).map(([id, x, , hair, shirt, look, pose, page, other]) => {
    const size = row === 'back' ? BACK_ROW_SIZE : 1;
    const y = row === 'back' ? BACK_ROW_Y : FRONT_ROW_Y;
    return `<g id="${id}-place" transform="translate(${OFFICE.x + x} ${y}) scale(${size})">${workplace(id, { hair, shirt, look, pose }, { inPieces: id === 'p', page: page ? PAGES[page](id) : '', otherApp: other ? OTHER_WORK_APPS[other]() : '', plant: id !== 'c6' })}${id === 'c6' ? ashasFirstDay() : ''}</g>`;
  }).join('')).join('');
  return piece('office', 0, 0, `${gradients()}${room()}${companySign()}${plant(OFFICE.x - 760, OFFICE.y + 300, 1.3)}${plant(OFFICE.x + 770, OFFICE.y + 290, 1.15)}${rows}`);
}
