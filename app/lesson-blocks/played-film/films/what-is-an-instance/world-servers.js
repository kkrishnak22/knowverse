// Shot 7 of part 1, "because ServiceNow keeps the software running on its own computers": a data
// centre, the room of computers (servers) that ServiceNow runs the app on. Rows of tall racks, each
// server with a small screen showing the address of one company's ServiceNow, and status lights that
// blink while it runs. The addresses are made-up companies (Acme, the film's company, in the middle of
// the close-up), so no real company's address is shown as if we knew it. The camera starts close on one
// rack and pulls back to the whole room and its sign, which names a few companies confirmed to use
// ServiceNow (fact-checked; see the learnings in docs/making-played-lessons.md §6). A ServiceNow
// technician (servicenow-technician.js) walks in to check a server: ServiceNow's people look after them.

import { piece, HIDDEN, words } from '../../film-drawing-basics.js';
import { serviceNowTechnician } from './servicenow-technician.js';

export const SERVERS = { x: -8900, y: 300 };
const RACK_GAP = 210;
const RACKS = 7;
const ACME = { rack: 3, unit: 5 };                            // in the middle of the first, close picture
const MADE_UP_COMPANIES = ['bluepeak', 'riverway', 'suncrest', 'northfield', 'greenleaf', 'tealbank', 'orbitcab', 'lotusmed', 'kitefoods', 'starlane', 'hillcrest', 'brightpay', 'palmtree'];
const CONFIRMED_CUSTOMERS = 'Wipro, Tech Mahindra, Siemens and Adobe';
export const TECHNICIAN_STANDS_AT = { x: SERVERS.x + 215, y: SERVERS.y + 252 };   // in front of the rack right of Acme's
export const LIGHT_GROUPS = 3;                               // lights blink in three groups, out of step

function room() {
  const X = SERVERS.x;
  const Y = SERVERS.y;
  return `<defs><linearGradient id="servers-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2540"/><stop offset="1" stop-color="#0d1326"/></linearGradient>
      <radialGradient id="servers-glow"><stop offset="0" stop-color="#4ade80" stop-opacity=".35"/><stop offset="1" stop-color="#4ade80" stop-opacity="0"/></radialGradient></defs>
    <rect x="${X - 1100}" y="${Y - 700}" width="2200" height="1400" fill="#0f1730"/>
    <rect x="${X - 1100}" y="${Y + 250}" width="2200" height="500" fill="url(#servers-floor)"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${X - 1100 + i * 190}" y="${Y - 560}" width="120" height="14" rx="7" fill="#c7d7ff" opacity=".35"/>`).join('')}`;
}

/** Which company's ServiceNow a server runs: Acme's in the middle, made-up others around it. */
function companyOn(rackIndex, unitIndex) {
  if (rackIndex === ACME.rack && unitIndex === ACME.unit) return 'acme';
  const stepDownTheRack = [3, 5, 2, 7, 4, 6, 8][rackIndex];      // each rack its own order, so neighbours never repeat in step
  return MADE_UP_COMPANIES[(rackIndex * 4 + unitIndex * stepDownTheRack) % MADE_UP_COMPANIES.length];
}

/** One server unit in a rack: a dark slab, a small screen with one company's address, status lights. */
function serverUnit(x, y, rackIndex, unitIndex) {
  const group = (rackIndex + unitIndex) % LIGHT_GROUPS;
  const company = companyOn(rackIndex, unitIndex);
  return `<rect x="${x - 78}" y="${y}" width="156" height="34" rx="4" fill="#232d48"/>
    <rect x="${x - 72}" y="${y + 7}" width="112" height="20" rx="3" fill="#0b1220"/>
    <text x="${x - 67}" y="${y + 20.5}" font-size="7.4" font-weight="700" fill="${company === 'acme' ? '#ffd86b' : '#62e39a'}">${company}.service-now.com</text>
    <circle cx="${x + 52}" cy="${y + 17}" r="4" fill="#1f6f43"/>
    <use href="#servers-light-${group}" x="${x + 52}" y="${y + 17}"/>
    <circle cx="${x + 66}" cy="${y + 17}" r="4" fill="#5b8def" opacity=".8"/>`;
}

function rack(index) {
  const x = SERVERS.x + (index - (RACKS - 1) / 2) * RACK_GAP;
  const top = SERVERS.y - 230;
  const units = Array.from({ length: 11 }, (_, unit) => serverUnit(x, top + 18 + unit * 40, index, unit)).join('');
  return `<rect x="${x - 92}" y="${top}" width="184" height="474" rx="8" fill="#141b30"/>
    <rect x="${x - 92}" y="${top}" width="184" height="474" rx="8" fill="none" stroke="#2c3961" stroke-width="3"/>${units}
    <ellipse cx="${x}" cy="${top + 490}" rx="120" ry="14" fill="#000" opacity=".35"/>`;
}

/** Each light group is one shared drawing, so one cue blinks a third of all the lights at once. */
function lights() {
  return Array.from({ length: LIGHT_GROUPS }, (_, group) => `<defs>${piece(`servers-light-${group}`, 0, 0, '<circle r="4.5" fill="#4ade80"/><circle r="11" fill="url(#servers-glow)"/>', HIDDEN)}</defs>`).join('');
}

export function drawTheServerRoom() {
  return piece('server-room', 0, 0, `${room()}${lights()}${Array.from({ length: RACKS }, (_, i) => rack(i)).join('')}
    ${serviceNowTechnician(TECHNICIAN_STANDS_AT.x + 700, TECHNICIAN_STANDS_AT.y)}
    ${piece('servers-sign', SERVERS.x, SERVERS.y - 420, `<rect x="-460" y="-58" width="920" height="116" rx="16" fill="#1d4a43"/>
      ${words(0, -2, 'ServiceNow data centre', 34, '#ffffff')}
      ${words(0, 36, `Companies that use ServiceNow include ${CONFIRMED_CUSTOMERS}`, 21, '#bfe8d6')}`, HIDDEN)}`);
}
