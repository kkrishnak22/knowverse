// Shot 6 of part 1, "one of them picks it up and fixes it": the IT help desk up close. Kiran, the IT
// person with the headset (the same person as desk c1 in the office, so learners know him again at the
// waiting point), sits at a big screen showing the queue of problems people reported. Priya's ticket
// lands at the top as "New", turns amber "In Progress" with his name when he picks it up, and green
// "Resolved" when it is fixed: ServiceNow's own words for those states.

import { piece, HIDDEN, words } from '../../film-drawing-basics.js';
import { workplace, OFFICE_COLOUR as C } from './office-kit.js';

export const IT_DESK = { x: -6000, y: 300 };
const SIZE = 2.3;                                             // the workplace drawn big, up close
const DESK_TOP = IT_DESK.y + 120;
// Where the top row of the queue is in the world (the ticket flies there): the screen's top-left is
// (-84, -154) on a workplace, the first row 30 units below it.
export const FIRST_ROW = { x: IT_DESK.x + (-84 + 98) * SIZE, y: DESK_TOP + (-154 + 36) * SIZE };

const OLDER = [['INC0010039', 'Printer jam'], ['INC0010037', 'New mouse'], ['INC0010031', 'VPN slow']];

/** The help-desk queue on the screen (168 × 98 screen units), with the new row and its state as pieces. */
function queue() {
  const row = (y, number, what, state, colour) => `<rect x="34" y="${y}" width="128" height="13" rx="3" fill="#fff"/>
    <text x="38" y="${y + 8.6}" font-size="4.8" font-weight="700" fill="#475569">${number}</text>
    <text x="70" y="${y + 8.6}" font-size="4.8" fill="#334155">${what}</text>
    <rect x="128" y="${y + 3}" width="30" height="7" rx="3.5" fill="${colour}" opacity=".3"/><text x="143" y="${y + 8.3}" font-size="4" font-weight="700" fill="#334155" text-anchor="middle">${state}</text>`;
  return `<rect width="168" height="98" fill="${C.appBack}"/>
    <rect width="168" height="14" fill="${C.appTeal}"/><text x="7" y="10" font-size="7.5" font-weight="800" fill="#fff">servicenow</text>
    <text x="34" y="26" font-size="7" font-weight="800" fill="${C.ink}">Help desk queue</text>
    <rect y="14" width="28" height="84" fill="${C.appNav}"/>
    ${OLDER.map(([number, what], i) => row(52 + i * 15, number, what, 'In Progress', '#5b8def')).join('')}
    ${piece('it-new-row', 0, 0, row(31, 'INC0010042', "Laptop won't turn on", 'New', '#f5b544'), HIDDEN)}
    ${piece('it-picked-row', 0, 0, row(31, 'INC0010042', "Laptop won't turn on", 'In Progress', '#f5a524')
      + '<text x="38" y="48.5" font-size="4" fill="#b45309" font-weight="700">Assigned to Kiran</text>', HIDDEN)}
    ${piece('it-fixed-row', 0, 0, row(31, 'INC0010042', "Laptop won't turn on", 'Resolved', '#5ad18a')
      + '<text x="38" y="48.5" font-size="4" fill="#16a34a" font-weight="700">Fixed by Kiran ✓</text>', HIDDEN)}`;
}

export function drawTheItDesk() {
  return piece('it-desk', 0, 0, `<rect x="${IT_DESK.x - 700}" y="${IT_DESK.y - 400}" width="1400" height="800" fill="#dfe7f2"/>
    <rect x="${IT_DESK.x - 700}" y="${IT_DESK.y + 190}" width="1400" height="300" fill="#a9b6c8"/>
    <rect x="${IT_DESK.x - 520}" y="${IT_DESK.y - 262}" width="196" height="64" rx="12" fill="#1d4a43"/>
    ${words(IT_DESK.x - 422, IT_DESK.y - 222, 'IT Help Desk', 24, '#ffffff')}
    <circle cx="${IT_DESK.x + 400}" cy="${IT_DESK.y - 200}" r="52" fill="#fff" stroke="#94a3b8" stroke-width="8"/>
    <path d="M${IT_DESK.x + 400} ${IT_DESK.y - 200} v-32 M${IT_DESK.x + 400} ${IT_DESK.y - 200} h22" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(${IT_DESK.x} ${DESK_TOP}) scale(${SIZE})">
      ${workplace('it', { hair: '#6b4128', shirt: '#f2a65a', look: 'short', pose: 'call' }, { page: queue() })}
    </g>`);
}
