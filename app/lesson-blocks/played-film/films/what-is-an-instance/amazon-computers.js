// Shots 9 and 10 of part 1, at the install desk (world-install.js). Shot 9, "When you open amazon dot in
// in your browser, you don't install anything: the shop runs on Amazon's own computers, and your browser
// only shows you its pages": the laptop's browser switches to amazon.in, racks of computers stand on the
// right under a sign "Amazon's computers" (true: Amazon's shop has run on Amazon's own servers, AWS,
// since 2010), and page cards travel from the racks into the browser. A shop page in Amazon's colours, no
// logo. Shot 10, "ServiceNow works the same way": the same racks turn into ServiceNow's, the sign flips
// to "ServiceNow's computers" and ServiceNow page cards travel into the browser, now at acme.service-now.com.

import { piece, HIDDEN, words } from '../../film-drawing-basics.js';
import { navyShop } from './browser-sites.js';

const SHOP_PAGE = { width: 860, height: 484 };                 // navyShop is drawn this big, then shrunk to the screen
const RACK_GAP = 122;
const LIGHT_COLOURS = ['#4ade80', '#4ade80', '#fbbf24'];
const AMAZON_LOOK = { frame: '#131921', unit: '#232f3e', slot: '#37475a', sign: '#232f3e', signWords: '#febd69' };
export const SERVICENOW_LOOK = { frame: '#0f2b27', unit: '#1d4a43', slot: '#62e39a', sign: '#1d4a43', signWords: '#ffffff' };

/** amazon.in over the laptop's browser: its address and the shop page. left, top: the screen's corner. */
export function amazonOnTheLaptop(left, top) {
  const shrink = (320 / SHOP_PAGE.width).toFixed(4);
  return piece('install-amazon', 0, 0, `<rect x="${left + 30}" y="${top + 19}" width="200" height="12" rx="6" fill="#eef2f6"/>
    <text x="${left + 40}" y="${top + 28.5}" font-size="8.5" fill="#334155">amazon.in</text>
    <g transform="translate(${left} ${top + 34}) scale(${shrink})">${navyShop({ left: 0, top: 0, ...SHOP_PAGE })}</g>`, HIDDEN);
}

export function rack(x, top, look) {
  const units = Array.from({ length: 8 }, (_, i) => `<rect x="${x - 48}" y="${top + 14 + i * 38}" width="96" height="30" rx="4" fill="${look.unit}"/>
    <circle cx="${x + 30}" cy="${top + 29 + i * 38}" r="4" fill="${LIGHT_COLOURS[i % 3]}"/><rect x="${x - 38}" y="${top + 25 + i * 38}" width="44" height="8" rx="3" fill="${look.slot}"/>`).join('');
  return `<rect x="${x - 58}" y="${top}" width="116" height="330" rx="8" fill="${look.frame}"/>${units}`;
}

function racksAndSign(id, X, Y, look, label) {
  const top = Y - 230;
  const racks = [0, 1, 2].map((i) => rack(X + 160 + i * RACK_GAP, top, look)).join('');
  return piece(`${id}-racks`, 0, 0, `${racks}
    ${piece(`${id}-sign`, X + 282, top - 50, `<rect x="-180" y="-30" width="360" height="56" rx="12" fill="${look.sign}"/>${words(0, 8, label, 26, look.signWords)}`, 'data-s="0" data-o="0"')}`, HIDDEN);
}

/** Three racks on the right of the desk under their sign, first Amazon's, then the same ones as ServiceNow's. */
export function amazonsComputers(X, Y) {
  return racksAndSign('amazon', X, Y, AMAZON_LOOK, 'Amazon’s computers') + racksAndSign('servicenow', X, Y, SERVICENOW_LOOK, 'ServiceNow’s computers');
}

function pageCard(id, x, y, header, picture) {
  return piece(id, x, y, `<rect x="-34" y="-24" width="68" height="48" rx="6" fill="#fff"/>
    <rect x="-34" y="-24" width="68" height="10" rx="5" fill="${header}"/><rect x="-14" y="-8" width="28" height="18" rx="4" fill="${picture}"/>
    <rect x="-24" y="14" width="48" height="4" rx="2" fill="#cbd5e1"/>`, HIDDEN);
}

/** Small pages that travel from the racks into the browser: shop pages, then ServiceNow pages. */
export function pageCards(X, Y) {
  return [0, 1, 2].map((i) => pageCard(`amazon-page-${i}`, X + 282, Y - 120 + i * 40, '#131921', ['#5b8def', '#f5b544', '#4fb3a5'][i])
    + pageCard(`servicenow-page-${i}`, X + 282, Y - 120 + i * 40, '#1d4a43', ['#62e39a', '#cfe9df', '#f5b544'][i])).join('');
}

export const PAGE_CARDS = [0, 1, 2].map((i) => `amazon-page-${i}`);
export const SERVICENOW_PAGE_CARDS = [0, 1, 2].map((i) => `servicenow-page-${i}`);
