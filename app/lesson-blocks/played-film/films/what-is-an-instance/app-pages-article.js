// The help-article screen in the office of part 1 (168 × 98, top-left at (0, 0)): a knowledge article,
// "Reset your password", with a picture and numbered steps; `${id}-scroll` slides the text up as
// the reader scrolls. For its look-closer moments (moments-scenes-article.js) it also has:
//   - a plain search page with a box the words type into ("like searching on Google"), no logo
//   - a badge that says Acme's own IT team wrote the article
//   - "Was this article helpful? Yes / No" at the bottom, as ServiceNow's knowledge articles have it,
//     and the "Report a problem" button for when the answer did not help
// Our own drawing of a real ServiceNow page; only the product's name is written.

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';
import { frame, line, label } from './app-pages.js';

const RING = '#ffc94d';
const GREEN = '#2f9e5e';

/** A search page from everyday life, over the whole screen like another browser tab: a box, the words
 * typed into it, and three results. */
function searchPage(id) {
  const result = (i) => `${line(24, 48 + i * 15, [70, 60, 76][i], '#5b8def', 3.4)}${line(24, 54 + i * 15, [120, 104, 112][i], '#cbd5e1', 2.4)}`;
  return `<rect width="168" height="98" fill="#fff"/><rect width="168" height="10" fill="#e8eaee"/>
    <rect x="4" y="2.5" width="44" height="7.5" rx="2" fill="#fff"/>${label(8, 7.8, 'Search', 3.6, '#475569', 'font-weight="700"')}
    <rect x="20" y="20" width="128" height="14" rx="7" fill="#fff" stroke="#cbd5e1" stroke-width=".9"/>
    <circle cx="28" cy="27" r="2.8" fill="none" stroke="#64748b" stroke-width=".9"/><path d="M30 29 l2 2" stroke="#64748b" stroke-width=".9"/>
    <text id="${id}-search-words" x="35" y="29" font-size="5.6" fill="${C.ink}"></text>
    ${[0, 1, 2].map(result).join('')}`;
}

/** At the bottom: was it helpful, and what to do when it was not. */
function wasItHelpful(id) {
  const button = (x, name, colour, ink) => `<rect x="${x}" y="86" width="16" height="7" rx="3.5" fill="${colour}"/><text x="${x + 8}" y="90.8" font-size="3.6" font-weight="800" fill="${ink}" text-anchor="middle">${name}</text>`;
  return `${piece(`${id}-helpful`, 0, 0, `<rect x="36" y="84" width="128" height="11" rx="2" fill="#fff"/>${label(40, 90.8, 'Was this article helpful?', 3.8, C.ink, 'font-weight="700"')}
      ${button(110, 'Yes', '#e2e8f0', C.ink)}${button(130, 'No', '#e2e8f0', C.ink)}`)}
    ${piece(`${id}-helpful-yes`, 0, 0, button(110, 'Yes', GREEN, '#fff'), HIDDEN)}
    ${piece(`${id}-helpful-no`, 0, 0, button(130, 'No', '#64748b', '#fff'), HIDDEN)}
    ${piece(`${id}-report`, 0, 0, `<rect x="36" y="84" width="128" height="11" rx="2" fill="#fff4e0"/>${label(40, 90.8, 'Still stuck?', 3.8, '#92400e', 'font-weight="700"')}
      <rect x="112" y="86" width="48" height="7" rx="3.5" fill="#f08a3a"/><text x="136" y="90.8" font-size="3.6" font-weight="800" fill="#fff" text-anchor="middle">Report a problem</text>`, HIDDEN)}
    ${piece(`${id}-helpful-hint`, 0, 0, `<rect x="34.5" y="82.5" width="131" height="14" rx="3" fill="none" stroke="${RING}" stroke-width="1.6"/>`, HIDDEN)}`;
}

/** The help article, with what its moments need over it. */
export function article(id) {
  const steps = [0, 1, 2, 3, 4].map((i) => `<circle cx="47" cy="${70 + i * 13}" r="3.4" fill="${C.appTeal}"/>
    <text x="47" y="${71.4 + i * 13}" font-size="3.8" font-weight="800" fill="#fff" text-anchor="middle">${i + 1}</text>
    ${line(54, 68.5 + i * 13, [90, 76, 96, 70, 84][i], '#cbd5e1')}`).join('');
  return frame('Reset your password', `<defs><clipPath id="${id}-page"><rect x="38" y="32" width="124" height="62" rx="3"/></clipPath></defs>
    <rect x="38" y="32" width="124" height="62" rx="3" fill="#fff"/>
    <g clip-path="url(#${id}-page)">${piece(`${id}-scroll`, 0, 0, `<rect x="44" y="37" width="112" height="24" rx="3" fill="#dbeafe"/>
      <circle cx="100" cy="49" r="7" fill="none" stroke="#5b8def" stroke-width="2.4"/><rect x="96" y="49" width="8" height="7" rx="1.5" fill="#5b8def"/>${steps}`)}</g>
    ${piece(`${id}-by-acme`, 0, 0, `<rect x="114" y="34.5" width="44" height="7" rx="3.5" fill="#2e3550"/>${label(136, 39.4, 'Written by Acme IT', 3.2, '#ffd86b', 'font-weight="800" text-anchor="middle"')}`, HIDDEN)}
    ${piece(`${id}-moment-bottom`, 0, 0, wasItHelpful(id), HIDDEN)}
    ${piece(`${id}-search`, 0, 0, searchPage(id), HIDDEN)}`);
}
