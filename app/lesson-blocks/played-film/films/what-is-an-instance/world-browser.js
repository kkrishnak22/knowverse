// Shots 2 and 3 of part 1, "You open it in a web browser, the same way you open Zomato, Amazon,
// Flipkart or Rapido": one big web browser that never moves, as if the camera went into Priya's
// screen. Only the page, the tab's name and the address change, so it reads "the same browser,
// different websites". The pages are in browser-sites.js; here are the window, its one tab, the
// address bar, a mouse pointer and the food order tracker that slides up from the bottom.

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { foodSite, navyShop, blueShop, rideSite, companyServiceNow } from './browser-sites.js';

export const BROWSER = { x: -3300, y: 300 };
const WIDTH = 880;
const HEIGHT = 520;
const LEFT = BROWSER.x - WIDTH / 2;
const TOP = BROWSER.y - HEIGHT / 2;
const PAGE = { left: LEFT, top: TOP + 76, width: WIDTH, height: HEIGHT - 76 };   // below the tab and the address bar

/** Each site the browser opens: its page piece, its address and its tab's name and colour. */
export const SITES = {
  servicenow: { address: 'acme.service-now.com', tab: 'Acme Help Centre', colour: '#2e3550' },
  zomato: { address: 'zomato.com', tab: 'Zomato', colour: '#e23744' },
  amazon: { address: 'amazon.in', tab: 'Amazon.in', colour: '#131921' },
  flipkart: { address: 'flipkart.com', tab: 'Flipkart', colour: '#2874f0' },
  rapido: { address: 'rapido.bike', tab: 'Rapido', colour: '#f2b705' },
};
const PAGES = { servicenow: companyServiceNow, zomato: foodSite, amazon: navyShop, flipkart: blueShop, rapido: rideSite };

/** Where the mouse pointer clicks the first restaurant card, in the world. */
export const FIRST_CARD = { x: LEFT + 165, y: PAGE.top + 230 };

function windowAndBars() {
  return `<rect x="${LEFT + 10}" y="${TOP + 14}" width="${WIDTH}" height="${HEIGHT}" rx="16" fill="#000" opacity=".25"/>
    <rect x="${LEFT}" y="${TOP}" width="${WIDTH}" height="${HEIGHT}" rx="16" fill="#cfd8e4"/>
    ${[0, 1, 2].map((i) => `<circle cx="${LEFT + WIDTH - 70 + i * 22}" cy="${TOP + 20}" r="6" fill="${['#f5b544', '#5ad18a', '#e46a6a'][i]}"/>`).join('')}
    <path d="M${LEFT + 14} ${TOP + 38} q0 -26 14 -26 h210 q14 0 14 26z" fill="#fff"/>
    <path d="M${LEFT + 270} ${TOP + 30} v-12 m-6 6 h12" stroke="#64748b" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="${LEFT}" y="${TOP + 38}" width="${WIDTH}" height="38" fill="#fff"/>
    <path d="M${LEFT + 22} ${TOP + 57} l8 -7 m-8 7 l8 7 M${LEFT + 54} ${TOP + 57} l-8 -7 m8 7 l-8 7" stroke="#94a3b8" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="${LEFT + 80}" y="${TOP + 45}" width="${WIDTH - 110}" height="24" rx="12" fill="#eef2f6"/>
    <path d="M${LEFT + 96} ${TOP + 58} v-4 a5 5 0 0 1 10 0 v4 M${LEFT + 94} ${TOP + 57} h14 v8 h-14z" stroke="#64748b" stroke-width="1.8" fill="none"/>
    <rect x="${PAGE.left}" y="${PAGE.top}" width="${PAGE.width}" height="${PAGE.height}" fill="#fff"/>`;
}

/** The order tracker of the food site: Placed, Preparing, On the way, lighting one after another. It slides
 * up over the cards like a phone's bottom sheet, above where the captions show. */
function orderTracker() {
  const steps = ['Order placed', 'Preparing', 'On the way'].map((name, i) => {
    const x = LEFT + 150 + i * 290;
    return `<circle cx="${x}" cy="${TOP + 380}" r="13" fill="#e5e7eb"/>
      ${piece(`browser-track-${i}`, 0, 0, `<circle cx="${x}" cy="${TOP + 380}" r="13" fill="#24963f"/><path d="M${x - 6} ${TOP + 380} l4 4 l8 -9" stroke="#fff" stroke-width="3" fill="none"/>`, HIDDEN)}
      <text x="${x}" y="${TOP + 410}" font-size="16" font-weight="700" fill="#334155" text-anchor="middle">${name}</text>`;
  }).join('');
  return piece('browser-tracker', 0, 120, `<rect x="${LEFT + 40}" y="${TOP + 330}" width="${WIDTH - 80}" height="96" rx="18" fill="#fff"/>
    <rect x="${LEFT + 40}" y="${TOP + 330}" width="${WIDTH - 80}" height="96" rx="18" fill="none" stroke="#e5e7eb" stroke-width="2"/>
    <rect x="${LEFT + 150}" y="${TOP + 379}" width="580" height="3" fill="#e5e7eb"/>${steps}`, HIDDEN);
}

export function drawTheBrowser() {
  const softDesk = `<rect x="${BROWSER.x - 800}" y="${BROWSER.y - 500}" width="1600" height="1000" fill="url(#browser-backdrop)"/>
    <defs><radialGradient id="browser-backdrop" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#dfe9f5"/><stop offset="1" stop-color="#9fb3cc"/></radialGradient></defs>`;
  const pages = Object.entries(PAGES).map(([name, draw]) => piece(`browser-${name}`, 0, 0, draw(PAGE), HIDDEN)).join('');
  return piece('browser', 0, 0, `${softDesk}${windowAndBars()}${pages}${orderTracker()}
    <circle id="browser-tab-dot" cx="${LEFT + 38}" cy="${TOP + 26}" r="7" fill="#cbd5e1"/>
    <text id="browser-tab-title" x="${LEFT + 54}" y="${TOP + 31}" font-size="14" font-weight="700" fill="#334155">New tab</text>
    <text id="browser-address" x="${LEFT + 116}" y="${TOP + 62}" font-size="15" font-weight="600" fill="#1f2937"></text>
    ${piece('browser-caret', 0, 0, `<rect x="${LEFT + 116}" y="${TOP + 49}" width="2" height="17" fill="#2563eb"/>`, HIDDEN)}
    ${piece('browser-pointer', FIRST_CARD.x + 120, FIRST_CARD.y + 160, '<path d="M0 0 v26 l7 -6.5 l5 11.5 l5 -2.2 l-5 -11.3 h9.5z" fill="#1f2937" stroke="#fff" stroke-width="1.8"/>', HIDDEN)}`);
}
