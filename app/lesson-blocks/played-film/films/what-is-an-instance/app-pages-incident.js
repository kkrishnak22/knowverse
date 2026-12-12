// The IT agent's screen in the office of part 1 (168 × 98, top-left at (0, 0)): the incident list, a
// dense table with a coloured state on every row. Its top row is Priya's ticket from the film
// (INC0010042, "Laptop won't turn on"). For the look-closer moments of this screen
// (moments-scenes-it.js) it also has:
//   - the incident form of Priya's ticket, which opens over the list (Caller, Assignment group, State,
//     Short description: fields of ServiceNow's real incident form), with her state New, then In Progress
//   - words for the other rows, which take the place of their grey lines one by one ("What can go wrong?")
//   - three small things the IT team looks after, beside the Assignment group ("Who is the IT team?")
// Our own drawing of real ServiceNow pages; only the product's name is written.

import { piece, HIDDEN, TINY } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';
import { frame, line, label } from './app-pages.js';

const NEW = '#f5b544';
const IN_PROGRESS = '#5b8def';
const RING = '#ffc94d';
export const OTHER_PROBLEMS = ['Screen stays black', 'Wi-Fi keeps dropping', 'Password not working', 'Laptop too slow'];

const statePill = (x, y, state, colour, width = 30) => `<rect x="${x}" y="${y}" width="${width}" height="6" rx="3" fill="${colour}"/>
  <text x="${x + width / 2}" y="${y + 4.3}" font-size="3.4" font-weight="800" fill="#fff" text-anchor="middle">${state}</text>`;

/** One row of the list: number, a grey line (or, as a hidden piece, words) for what is wrong, the state. */
function row(id, i, number, state, colour) {
  const y = 41 + i * 10.5;
  const words = i ? piece(`${id}-row-words-${i}`, 0, 0, label(70, y + 6.4, OTHER_PROBLEMS[i - 1], 3.6, C.ink), HIDDEN) : '';
  const grey = i ? piece(`${id}-row-line-${i}`, 0, 0, line(70, y + 3, [30, 36, 26, 34][i - 1], '#cbd5e1', 2.6)) : label(70, y + 6.4, "Laptop won't turn on", 3.6, C.ink, 'font-weight="700"');
  return `<rect x="38" y="${y}" width="124" height="9" fill="${i % 2 ? '#f8fafc' : '#fff'}"/>${label(41, y + 6.4, number, 3.6)}${grey}${words}
    ${i ? statePill(128, y + 1.6, state, colour) : `${piece(`${id}-row-new`, 0, 0, statePill(128, y + 1.6, 'New', NEW), HIDDEN)}${piece(`${id}-row-progress`, 0, 0, statePill(128, y + 1.6, 'In Progress', IN_PROGRESS))}`}`;
}

/** The incident form of Priya's ticket, drawn over the list. */
function incidentForm(id) {
  const field = (x, y, name, value, width) => `${label(x, y, name, 3.4, '#64748b')}<rect x="${x}" y="${y + 1.6}" width="${width}" height="7" rx="1.5" fill="#fff" stroke="#d6dde5" stroke-width=".4"/>
    ${label(x + 2, y + 6.6, value, 3.8, C.ink, 'font-weight="600"')}`;
  const teamThing = (i, inner) => piece(`${id}-team-${i}`, 101 + i * 12, 49, `<circle r="5" fill="#e6f2ef"/>${inner}`, TINY);
  return `<rect x="30" y="14" width="138" height="84" fill="${C.appBack}"/>
    ${label(36, 24, 'INC0010042', 6, C.ink, 'font-weight="800"')}
    ${piece(`${id}-form-new`, 0, 0, statePill(132, 19, 'New', NEW))}${piece(`${id}-form-progress`, 0, 0, statePill(132, 19, 'In Progress', IN_PROGRESS), HIDDEN)}
    ${field(36, 32, 'Caller', 'Priya', 56)}${field(100, 32, 'Category', 'Hardware', 60)}
    ${piece(`${id}-group-field`, 0, 0, field(36, 44, 'Assignment group', 'Service Desk', 56))}
    ${piece(`${id}-problem-field`, 0, 0, `${label(36, 60, 'Short description', 3.4, '#64748b')}<rect x="36" y="61.6" width="124" height="8" rx="1.5" fill="#fff" stroke="#d6dde5" stroke-width=".4"/>
      ${label(38, 67.2, "Laptop won't turn on", 4.2, C.ink, 'font-weight="700"')}`)}
    ${label(36, 78, 'Activity', 3.4, '#64748b')}<rect x="36" y="80" width="92" height="12" rx="4" fill="#e2e8f0"/>
    ${label(39, 87.4, 'Priya: It won’t switch on since this morning.', 3.4, '#334155')}
    ${piece(`${id}-group-hint`, 0, 0, `<rect x="34.5" y="42" width="59" height="12" rx="3" fill="none" stroke="${RING}" stroke-width="1.6"/>`, HIDDEN)}
    ${piece(`${id}-problem-hint`, 0, 0, `<rect x="34.5" y="57.6" width="127" height="13.6" rx="3" fill="none" stroke="${RING}" stroke-width="1.6"/>`, HIDDEN)}
    ${teamThing(0, '<rect x="-3.4" y="-2.4" width="6.8" height="4.4" rx=".6" fill="#334155"/><rect x="-4.2" y="2" width="8.4" height="1" fill="#94a3b8"/>')}
    ${teamThing(1, '<rect x="-2" y="-3.4" width="4" height="6.8" rx=".8" fill="#334155"/>')}
    ${teamThing(2, '<rect x="-3.4" y="-3" width="6.8" height="6" rx=".8" fill="#9b7bd8"/><path d="M-1.6 0 l1.2 1.2 l2.2 -2.4" stroke="#fff" stroke-width=".7" fill="none"/>')}`;
}

/** The IT agent's incident list, with the form of Priya's ticket ready to open over it. */
export function incidentList(id) {
  const others = [['INC0010039', 'On Hold', '#94a3b8'], ['INC0010037', 'In Progress', IN_PROGRESS], ['INC0010035', 'New', NEW], ['INC0010031', 'Resolved', '#5ad18a']];
  return frame('Incidents', `<rect x="38" y="33" width="124" height="8" fill="#e2e8f0"/>
    ${label(41, 38.6, 'Number', 3.6, '#64748b')}${label(70, 38.6, 'Short description', 3.6, '#64748b')}${label(130, 38.6, 'State', 3.6, '#64748b')}
    ${row(id, 0, 'INC0010042')}${others.map(([number, state, colour], i) => row(id, i + 1, number, state, colour)).join('')}
    ${piece(`${id}-row-hint`, 0, 0, `<rect x="37" y="40" width="126" height="11" rx="2" fill="none" stroke="${RING}" stroke-width="1.4"/>`, HIDDEN)}
    ${piece(`${id}-form`, 0, 0, incidentForm(id), HIDDEN)}
    ${piece(`${id}-pointer`, 120, 80, '<path d="M0 0 v12 l3.2 -3 l2.4 5.4 l2.2 -1 l-2.4 -5.2 h4.4z" fill="#1f2937" stroke="#fff" stroke-width=".8"/>', HIDDEN)}`);
}
