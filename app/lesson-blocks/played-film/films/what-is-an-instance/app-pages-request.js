// The small story inside shot 1 of part 1: in the office, Asha orders a new laptop from the Service
// Catalog, her manager approves it on the phone, and Asha's request moves to its next stage. It shows
// people using ServiceNow together for their work, the way a food order moves from "placed" to
// "accepted". Two real ServiceNow pages, drawn small (168 × 98): a catalog item with Order Now and its
// stage tracker, and My Approvals, which also holds what the manager's look-closer moment shows
// (theManagersChoice). Our own drawings.

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';
import { frame, line, label } from './app-pages.js';

const AMBER = '#f5b544';
const GREEN = '#2f9e5e';

/** Asha's screen: the "Standard laptop" catalog item. Her cursor slides to Order Now, which turns amber
 * ("Waiting approval") and then green ("Approved ✓"): big colour changes that read even small. The stage
 * tracker under it shows the same: its first stage lights amber, then green. */
function catalogItem(id) {
  const stageDot = (x, name) => `<circle cx="${x}" cy="84" r="3" fill="#cbd5e1"/>${label(x, 92, name, 3.4, '#64748b', 'text-anchor="middle"')}`;
  return frame('Standard laptop', `<rect x="38" y="32" width="58" height="42" rx="3" fill="#fff"/>
    <rect x="48" y="40" width="38" height="24" rx="2" fill="#334155"/><rect x="51" y="43" width="32" height="18" fill="#7aa7e6"/>
    <path d="M44 64 h46 l-3 4 h-40z" fill="#94a3b8"/>
    ${label(102, 40, 'Standard laptop', 4.6, C.ink, 'font-weight="800"')}${line(102, 44, 50)}${line(102, 49, 40)}
    ${piece(`${id}-order`, 0, 0, `<rect x="102" y="58" width="44" height="11" rx="5.5" fill="${GREEN}"/><text x="124" y="65.3" font-size="5" font-weight="800" fill="#fff" text-anchor="middle">Order Now</text>`)}
    ${piece(`${id}-ordered`, 0, 0, `<rect x="102" y="58" width="44" height="11" rx="5.5" fill="${AMBER}"/><text x="124" y="65.3" font-size="4.6" font-weight="800" fill="#fff" text-anchor="middle">Waiting approval</text>`, HIDDEN)}
    ${piece(`${id}-done`, 0, 0, `<rect x="102" y="58" width="44" height="11" rx="5.5" fill="${GREEN}"/><text x="124" y="65.3" font-size="5" font-weight="800" fill="#fff" text-anchor="middle">Approved ✓</text>`, HIDDEN)}
    <rect x="48" y="83.4" width="90" height="1.2" fill="#cbd5e1"/>
    ${piece(`${id}-stage-line`, 0, 0, `<rect x="48" y="83.4" width="45" height="1.2" fill="${GREEN}"/>`, HIDDEN)}
    ${stageDot(48, 'Approval')}${stageDot(93, 'Fulfilment')}${stageDot(138, 'Delivery')}
    ${piece(`${id}-stage-waiting`, 48, 84, `<circle r="3.6" fill="${AMBER}"/>`, 'data-s="0" data-o="0"')}
    ${piece(`${id}-stage-approved`, 48, 84, `<circle r="3.6" fill="${GREEN}"/><path d="M-1.6 0 l1.2 1.2 l2.2 -2.4" stroke="#fff" stroke-width=".9" fill="none"/>`, 'data-s="0" data-o="0"')}
    ${piece(`${id}-browse`, 0, 0, `<rect x="126" y="20" width="36" height="10" rx="5" fill="#e6f2ef"/><text x="144" y="26.8" font-size="4.6" font-weight="800" fill="${C.appTeal}" text-anchor="middle">All items ›</text>`)}
    ${piece(`${id}-browse-hint`, 0, 0, `<rect x="123.5" y="17.5" width="41" height="15" rx="7.5" fill="none" stroke="#ffc94d" stroke-width="2"/>`, HIDDEN)}
    ${piece(`${id}-items`, 0, 0, otherThingsToAskFor(), HIDDEN)}
    ${piece(`${id}-cursor`, 72, 88, '<path d="M0 0 v12 l3.2 -3 l2.4 5.4 l2.2 -1 l-2.4 -5.2 h4.4z" fill="#1f2937" stroke="#fff" stroke-width=".8"/>')}`);
}

/** The rest of the catalogue, over the item page: what else people ask for (look-closer moment A1). */
function otherThingsToAskFor() {
  const items = [['Laptop', '#7aa7e6', '<rect x="-9" y="-6" width="18" height="11" rx="1.5" fill="#334155"/><rect x="-7" y="-4" width="14" height="7" fill="#7aa7e6"/><path d="M-11 5 h22 l-2 2 h-18z" fill="#94a3b8"/>'],
    ['New phone', '#f5b544', '<rect x="-5" y="-9" width="10" height="18" rx="2" fill="#334155"/><rect x="-3.6" y="-7" width="7.2" height="12" fill="#ffd27a"/>'],
    ['Software licence', '#9b7bd8', '<rect x="-8" y="-8" width="16" height="16" rx="3" fill="#9b7bd8"/><path d="M-3 -2 l3 3 l5 -6" stroke="#fff" stroke-width="1.6" fill="none"/>'],
    ['Desk chair', '#4fb3a5', '<path d="M-6 -9 h12 v8 h-12z M-8 -1 h16 v3 h-16z M0 2 v5 M-5 8 h10" fill="#4fb3a5" stroke="#2f7f74" stroke-width=".8"/>']];
  return `<rect x="34" y="20" width="130" height="76" fill="${C.appBack}"/>${label(38, 27, 'What can I ask for?', 6, C.ink, 'font-weight="800"')}
    ${items.map(([name, colour, icon], i) => {
    const x = 38 + (i % 2) * 63;
    const y = 32 + Math.floor(i / 2) * 32;
    return `<rect x="${x}" y="${y}" width="59" height="28" rx="3" fill="#fff"/><g transform="translate(${x + 13} ${y + 14})">${icon}</g>${label(x + 25, y + 16, name, 4.4, C.ink, 'font-weight="700"')}`;
  }).join('')}`;
}

/** The manager's screen: My Approvals. Asha's laptop request arrives at the top as "Requested" and
 * turns "Approved" when the manager taps Approve on the phone. */
function myApprovals(id) {
  const row = (y, what, who, state, colour) => `<rect x="38" y="${y}" width="124" height="11" rx="2" fill="#fff"/>
    ${label(42, y + 7.2, what, 4, C.ink, 'font-weight="700"')}${label(86, y + 7.2, who, 3.8)}
    <rect x="126" y="${y + 2.5}" width="32" height="6" rx="3" fill="${colour}"/>
    <text x="142" y="${y + 6.8}" font-size="3.4" font-weight="800" fill="#fff" text-anchor="middle">${state}</text>`;
  const older = [['Travel to Pune', 'Ravi', 'Approved', '#5ad18a'], ['Software licence', 'Meena', 'Rejected', '#e46a6a'], ['Desk chair', 'Kiran', 'Approved', '#5ad18a']]
    .map(([what, who, state, colour], i) => row(48 + i * 13, what, who, state, colour)).join('');
  return frame('My Approvals', `${older}
    ${piece(`${id}-request`, 0, 0, row(34, 'Standard laptop', 'Asha', 'Requested', AMBER), HIDDEN)}
    ${piece(`${id}-approved`, 0, 0, `<rect x="38" y="34" width="124" height="11" rx="2" fill="${GREEN}"/>${label(42, 41.2, 'Standard laptop', 4, '#fff', 'font-weight="700"')}${label(86, 41.2, 'Asha', 3.8, '#fff')}${label(128, 41.2, 'Approved ✓', 4, '#fff', 'font-weight="800"')}`, HIDDEN)}
    ${theManagersChoice(id)}`);
}

/** For the manager's look-closer moment: Approve and Reject on Asha's request, the line that says where
 * the request goes next, a pointer, and a phone with a food order
 * waiting for the restaurant to accept it, to compare. */
function theManagersChoice(id) {
  const button = (x, name, colour, ink) => `<rect x="${x}" y="35.5" width="22" height="8" rx="4" fill="${colour}"/><text x="${x + 11}" y="40.8" font-size="3.8" font-weight="800" fill="${ink}" text-anchor="middle">${name}</text>`;
  const phone = `<rect x="104" y="22" width="44" height="74" rx="7" fill="#1f2937"/><rect x="107" y="27" width="38" height="65" rx="3" fill="#fff"/>
    <rect x="107" y="27" width="38" height="12" rx="3" fill="#e23744"/>${label(126, 35, 'Your order', 3.8, '#fff', 'font-weight="800" text-anchor="middle"')}
    ${label(126, 48, 'Biryani House', 3.8, C.ink, 'font-weight="800" text-anchor="middle"')}${label(126, 55, '1 × Veg Biryani', 3.2, '#64748b', 'text-anchor="middle"')}
    ${piece(`${id}-food-waiting`, 0, 0, `<rect x="110" y="66" width="32" height="14" rx="4" fill="#fff4e0"/>${label(126, 72, 'Waiting for the', 3, '#92400e', 'text-anchor="middle"')}${label(126, 77, 'restaurant…', 3, '#92400e', 'text-anchor="middle"')}`)}
    ${piece(`${id}-food-accepted`, 0, 0, `<rect x="110" y="66" width="32" height="14" rx="4" fill="${GREEN}"/>${label(126, 74.6, 'Accepted ✓', 4, '#fff', 'font-weight="800" text-anchor="middle"')}`, HIDDEN)}`;
  return `${piece(`${id}-choice`, 0, 0, `<rect x="110" y="35" width="50" height="9" fill="#fff"/>${button(111, 'Approve', GREEN, '#fff')}${button(136, 'Reject', '#e2e8f0', C.ink)}`, HIDDEN)}
    ${piece(`${id}-next`, 0, 0, `${label(40, 92, 'Next →', 3.8, GREEN, 'font-weight="800"')}${label(55, 92, 'Getting the laptop ready', 3.8, C.ink, 'font-weight="700"')}`, HIDDEN)}
    ${piece(`${id}-food`, 0, 0, `<rect x="30" y="14" width="138" height="84" fill="#0f172a" opacity=".35"/>${phone}`, HIDDEN)}
    ${piece(`${id}-pointer`, 120, 80, '<path d="M0 0 v12 l3.2 -3 l2.4 5.4 l2.2 -1 l-2.4 -5.2 h4.4z" fill="#1f2937" stroke="#fff" stroke-width=".8"/>', HIDDEN)}`;
}

export const REQUEST_PAGES = { catalogItem, approvals: myApprovals };
