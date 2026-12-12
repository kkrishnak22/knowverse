// Priya's to-dos, written over the rows of her ServiceNow page (office-kit.js, 168 × 98, top-left at
// (0, 0)) for her look-closer moment (moments-scenes-priya.js). ServiceNow's Employee Center has a "My
// To-dos" page that puts a person's tasks and approvals in one place; these are the kind of things on
// it, the last one her own laptop ticket from the film. Each row is its own piece, so the rows can come
// in one by one, and the first can be ticked off.

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';

const TO_DOS = [['Complete security training', 'Due today', '#f08a3a'], ['Read the new leave policy', 'This week', '#94a3b8'],
  ['Fill in the team survey', 'This week', '#94a3b8'], ['Check my laptop ticket', 'INC0010042', '#5b8def']];

function toDo(id, i, [what, when, colour]) {
  const y = 35 + i * 15;
  return piece(`${id}-todo-${i}`, 0, 0, `<rect x="38" y="${y}" width="124" height="12" rx="3" fill="#fff"/>
    <circle cx="45" cy="${y + 6}" r="2.8" fill="none" stroke="#94a3b8" stroke-width=".8"/>
    <text x="52" y="${y + 7.6}" font-size="4.4" font-weight="700" fill="${C.ink}">${what}</text>
    <text x="158" y="${y + 7.4}" font-size="3.4" font-weight="700" fill="${colour}" text-anchor="end">${when}</text>`, HIDDEN);
}

/** Priya's four to-dos and the tick for the first one. */
export function priyasToDos(id) {
  return `${TO_DOS.map((item, i) => toDo(id, i, item)).join('')}
    ${piece(`${id}-todo-done`, 45, 41, `<circle r="2.8" fill="${C.appGreen}"/><path d="M-1.4 0 l1 1 l2 -2.2" stroke="#fff" stroke-width=".8" fill="none"/>`, 'data-s="0" data-o="0"')}`;
}
