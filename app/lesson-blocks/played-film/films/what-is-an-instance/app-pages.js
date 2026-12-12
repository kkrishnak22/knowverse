// Pages of the ServiceNow app, drawn small for the office screens of part 1 (168 × 98, top-left at (0, 0)),
// and what they all share (the header and side menu, lines, words). The office is on screen too briefly to
// read words, so each page is told apart by its SHAPE, and each has a file: the IT agent's incident list
// (app-pages-incident.js), the HR case with chat bubbles (app-pages-hr.js), the help article
// (app-pages-article.js), the Change Schedule's coloured bars (app-pages-changes.js). Our own drawings.
// The laptop request pages (the catalog item and My Approvals) are in app-pages-request.js.

import { OFFICE_COLOUR as C } from './office-colours.js';

export const line = (x, y, width, colour = '#cbd5e1', height = 3) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}" fill="${colour}"/>`;
export const label = (x, y, text, size = 4.6, colour = '#475569', more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${colour}" ${more}>${text}</text>`;

/** The header and side menu every page shares, with the page's title. */
export function frame(title, body) {
  return `<rect width="168" height="98" fill="${C.appBack}"/>
    <rect y="14" width="30" height="84" fill="${C.appNav}"/>
    ${[0, 1, 2, 3, 4].map((i) => line(6, 24 + i * 12, i ? 16 : 18, i ? C.appLine : C.appTeal, 3.4)).join('')}
    <rect width="168" height="14" fill="${C.appTeal}"/>
    <text x="7" y="10" font-size="7.5" font-weight="800" fill="#fff">servicenow</text>
    <circle cx="157" cy="7" r="3.5" fill="${C.appGreen}"/>
    <text x="38" y="27" font-size="7" font-weight="800" fill="${C.ink}">${title}</text>${body}`;
}
