// The HR person's screen in the office of part 1 (168 × 98, top-left at (0, 0)): an HR case about a
// leave balance, its fields on the left (a number starting HRC, as ServiceNow numbers HR cases) and the
// conversation with the employee as bubbles on the right. For its look-closer moment
// (moments-scenes-hr.js) the bubbles are their own pieces, a ring can mark the case number, and Priya's
// ticket from the film appears below as a small card, to show a case works just like a ticket.
// Our own drawing of a real ServiceNow page; only the product's name is written.

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';
import { frame, label } from './app-pages.js';

const IN_PROGRESS = '#5b8def';
const RING = '#ffc94d';
const CONVERSATION = [[true, 'How many leave days are left?'], [false, 'You have 12 days left.'], [true, 'Can I take 3 next week?'], [false, 'Yes, apply on the leave form.']];

const pill = (x, y, state) => `<rect x="${x}" y="${y}" width="26" height="5.6" rx="2.8" fill="${IN_PROGRESS}"/><text x="${x + 13}" y="${y + 4}" font-size="3.2" font-weight="800" fill="#fff" text-anchor="middle">${state}</text>`;

/** One message: the employee's on the left in grey, HR's on the right in blue. */
function bubble(id, i, [fromTheEmployee, words]) {
  const y = 43 + i * 12;
  const width = words.length * 1.62 + 6;
  const x = fromTheEmployee ? 99 : 159 - width;
  return piece(`${id}-bubble-${i}`, 0, 0, `<rect x="${x}" y="${y}" width="${width}" height="9" rx="4" fill="${fromTheEmployee ? '#e2e8f0' : IN_PROGRESS}"/>
    ${label(x + 3, y + 5.9, words, 3.2, fromTheEmployee ? C.ink : '#fff')}`);
}

/** Priya's ticket as a small card, the same shape of thing as this case. */
function likePriyasTicket(id) {
  return piece(`${id}-ticket-card`, 0, 0, `${label(37, 73, 'Like a ticket:', 3.2, '#64748b')}
    <rect x="36" y="75" width="56" height="18" rx="2.5" fill="#fff" stroke="#cbd5e1" stroke-width=".5"/>
    ${label(39, 80.5, 'INC0010042', 3.4, C.ink, 'font-weight="800"')}${label(39, 86, 'Laptop won’t turn on', 3.1, '#475569')}${pill(62, 86.5, 'In Progress')}`, HIDDEN);
}

/** The HR person's case. */
export function hrCase(id) {
  const field = (y, name, value) => `${label(37, y, name, 3.2, '#64748b')}<rect x="36" y="${y + 1.4}" width="56" height="7" rx="1.5" fill="#fff"/>${label(38.5, y + 6.4, value, 3.6, C.ink, 'font-weight="700"')}`;
  return frame('HR case · Leave balance', `${field(33, 'Number', 'HRC0010012')}${field(45, 'Employee', 'Ravi')}${field(57, 'State', '')}${pill(38, 60, 'In Progress')}
    <rect x="96" y="32" width="66" height="61" rx="3" fill="#fff"/>${label(100, 39, 'Activity', 4, C.ink, 'font-weight="800"')}
    ${CONVERSATION.map((message, i) => bubble(id, i, message)).join('')}
    ${piece(`${id}-number-hint`, 0, 0, `<rect x="34.5" y="31" width="59" height="12" rx="2.5" fill="none" stroke="${RING}" stroke-width="1.4"/>`, HIDDEN)}
    ${likePriyasTicket(id)}`);
}
