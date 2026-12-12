// The websites the browser of part 1 opens (world-browser.js), each told apart at a glance by its
// colour and shape the way people know them: a red food-delivery page with restaurant cards, a navy
// shop with a yellow search button, a blue shop with a row of products, a yellow ride-booking page
// with Bike / Auto / Cab, and the company's own ServiceNow page with three big tiles for what work
// needs. Our own drawings: no logos, no copied pages; a site's real name appears only as plain text.
// Every function draws inside the page area { left, top, width, height } given to it.

import { piece, HIDDEN, TINY } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';

const text = (x, y, words, size, colour, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${colour}" font-weight="700" ${more}>${words}</text>`;
const bar = (x, y, width, height, colour) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}" fill="${colour}"/>`;

const ACME_NAVY = '#2e3550';     // the colours of the sign on the office wall (world-office.js)
const ACME_YELLOW = '#ffd86b';
/** A food-delivery page: red band, search, three restaurant cards; the order tracker that slides up is in world-browser.js. */
export function foodSite({ left, top, width, height }) {
  const dishes = [['Biryani House', '#d98a3a', '#f3c770'], ['Dosa Corner', '#e7c27a', '#fff3d6'], ['Pizza Place', '#e2573b', '#f6c453']];
  const cards = dishes.map(([name, food, plate], i) => {
    const x = left + 40 + i * 275;
    return `<rect x="${x}" y="${top + 150}" width="250" height="230" rx="18" fill="#fff"/>
      <rect x="${x}" y="${top + 150}" width="250" height="130" rx="18" fill="#fde8e4"/>
      <circle cx="${x + 125}" cy="${top + 215}" r="50" fill="${plate}"/><circle cx="${x + 125}" cy="${top + 215}" r="34" fill="${food}"/>
      ${text(x + 18, top + 312, name, 20, C.ink)}
      ${bar(x + 18, top + 326, 120, 9, '#e5e7eb')}
      <rect x="${x + 182}" y="${top + 300}" width="50" height="24" rx="6" fill="#24963f"/>${text(x + 191, top + 317, '4.3 ★', 13, '#fff')}`;
  }).join('');
  return `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#fff7f6"/>
    <rect x="${left}" y="${top}" width="${width}" height="110" fill="#e23744"/>
    ${text(left + 40, top + 50, 'Order food online', 30, '#fff', 'font-weight="900"')}
    <rect x="${left + 40}" y="${top + 66}" width="${width - 80}" height="30" rx="15" fill="#fff"/>
    ${text(left + 62, top + 87, 'Search for a dish or a restaurant', 15, '#9ca3af')}
    ${cards}
    ${piece('browser-food-picked', 0, 0, `<rect x="${left + 36}" y="${top + 146}" width="258" height="238" rx="21" fill="none" stroke="#e23744" stroke-width="5"/>`, HIDDEN)}`;
}

/** A big shop in navy: search with a yellow button, a deal banner, four products. */
export function navyShop({ left, top, width, height }) {
  const products = ['#5b8def', '#f5b544', '#4fb3a5', '#e46a6a'].map((colour, i) => {
    const x = left + 40 + i * 205;
    return `<rect x="${x}" y="${top + 230}" width="185" height="190" rx="10" fill="#fff"/>
      <rect x="${x + 50}" y="${top + 250}" width="85" height="85" rx="12" fill="${colour}"/>
      ${bar(x + 16, top + 352, 140, 9, '#cbd5e1')}${text(x + 16, top + 392, '₹' + [1299, 499, 2199, 899][i], 20, '#0f1111', 'font-weight="800"')}`;
  }).join('');
  return `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#eaeded"/>
    <rect x="${left}" y="${top}" width="${width}" height="70" fill="#131921"/>
    <rect x="${left + 40}" y="${top + 18}" width="${width - 140}" height="34" rx="6" fill="#fff"/>
    <rect x="${left + width - 100}" y="${top + 18}" width="60" height="34" rx="6" fill="#febd69"/>
    <circle cx="${left + width - 73}" cy="${top + 33}" r="8" stroke="#131921" stroke-width="3" fill="none"/><path d="M${left + width - 67} ${top + 39} l7 7" stroke="#131921" stroke-width="3"/>
    <rect x="${left}" y="${top + 70}" width="${width}" height="30" fill="#232f3e"/>
    <rect x="${left + 40}" y="${top + 114}" width="${width - 80}" height="100" rx="10" fill="#ffd8a8"/>
    ${text(left + 70, top + 175, 'Big sale this week', 32, '#7c2d12', 'font-weight="900"')}
    ${products}`;
}

/** A shop in blue: search bar in the band, a row of category circles, a row of products. */
export function blueShop({ left, top, width, height }) {
  const circles = ['Mobiles', 'Fashion', 'Home', 'Books', 'Toys'].map((name, i) => {
    const x = left + 110 + i * 165;
    return `<circle cx="${x}" cy="${top + 150}" r="40" fill="${['#cfe0ff', '#ffe1cc', '#d9f2e3', '#efe3ff', '#fff2c2'][i]}"/>${text(x, top + 215, name, 16, C.ink, 'text-anchor="middle"')}`;
  }).join('');
  const products = [0, 1, 2, 3].map((i) => {
    const x = left + 40 + i * 205;
    return `<rect x="${x}" y="${top + 250}" width="185" height="170" rx="8" fill="#fff"/>
      <rect x="${x + 55}" y="${top + 265}" width="75" height="80" rx="8" fill="${['#2874f0', '#ff9f00', '#7c3aed', '#14b8a6'][i]}" opacity=".85"/>
      ${bar(x + 16, top + 362, 130, 9, '#cbd5e1')}${text(x + 16, top + 400, ['Min. 50% off', 'From ₹199', 'Top rated', 'New'][i], 17, '#16a34a', 'font-weight="800"')}`;
  }).join('');
  return `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#f1f3f6"/>
    <rect x="${left}" y="${top}" width="${width}" height="76" fill="#2874f0"/>
    <rect x="${left + 40}" y="${top + 20}" width="${width - 80}" height="36" rx="8" fill="#fff"/>
    ${text(left + 64, top + 44, 'Search for products, brands and more', 16, '#9ca3af')}
    ${circles}${products}`;
}

/** A ride-booking page in yellow: where to, then Bike, Auto and Cab tiles over a small map. */
export function rideSite({ left, top, width, height }) {
  const rides = ['Bike', 'Auto', 'Cab'].map((name, i) => {
    const x = left + 40 + i * 275;
    return `<rect x="${x}" y="${top + 270}" width="250" height="150" rx="18" fill="#fff"/>
      <circle cx="${x + 62}" cy="${top + 345}" r="36" fill="#f9c935"/>${text(x + 112, top + 340, name, 26, C.ink, 'font-weight="900"')}
      ${text(x + 112, top + 370, ['₹45 · 4 min', '₹70 · 6 min', '₹160 · 8 min'][i], 16, '#64748b')}`;
  }).join('');
  return `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#fff8db"/>
    <rect x="${left}" y="${top}" width="${width}" height="240" fill="#f9c935"/>
    <path d="M${left} ${top + 170} q220 -60 440 -10 t440 -20 v100 h-880z" fill="#f2b705" opacity=".5"/>
    ${text(left + 40, top + 62, 'Where to?', 34, '#1f2937', 'font-weight="900"')}
    <rect x="${left + 40}" y="${top + 86}" width="${width - 80}" height="40" rx="20" fill="#fff"/>
    <circle cx="${left + 66}" cy="${top + 106}" r="7" fill="#16a34a"/>${text(left + 86, top + 112, 'Office, Hitech City', 17, '#334155')}
    ${rides}`;
}

/** The company's own ServiceNow page: what work needs, as three big tiles that pop in as the voice names them. */
/** Acme's ServiceNow, in Acme's own look: companies set their own logo, colours and portal name
 * (ServiceNow's Branding Editor), so the page shows ACME in the navy and yellow of the office sign.
 * The address, acme.service-now.com, is what says it is ServiceNow. */
export function companyServiceNow({ left, top, width, height }) {
  const tiles = [['Ask for something', '#5b8def', 'M-14 -6 l14 -8 l14 8 v18 l-14 8 l-14 -8z M-14 -6 l14 8 l14 -8 M0 2 v18'],
    ['Report a problem', '#f08a3a', 'M0 -16 l18 32 h-36z M0 -4 v10 M0 11 v1'],
    ['Get help', '#2f9e5e', 'M-7 -6 a7 7 0 1 1 9 7 q-2 1 -2 5 M0 11 v1']].map(([name, colour, icon], i) => {
    const x = left + 40 + i * 275;
    return piece(`browser-tile-${i}`, x + 125, top + 280, `<rect x="-125" y="-95" width="250" height="190" rx="20" fill="#fff"/>
      <circle cx="0" cy="-25" r="40" fill="${colour}" opacity=".16"/>
      <path d="${icon}" transform="translate(0 -25) scale(1.5)" stroke="${colour}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      ${text(0, 55, name, 21, C.ink, 'text-anchor="middle" font-weight="800"')}`, TINY);
  }).join('');
  return `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${C.appBack}"/>
    <rect x="${left}" y="${top}" width="${width}" height="52" fill="${ACME_NAVY}"/>
    <rect x="${left + 24}" y="${top + 11}" width="92" height="30" rx="7" fill="${ACME_YELLOW}"/>
    ${text(left + 70, top + 33, 'ACME', 19, ACME_NAVY, 'text-anchor="middle" font-weight="900" letter-spacing="3"')}${text(left + 132, top + 33, 'Help Centre', 20, '#fff', 'font-weight="700"')}
    <circle cx="${left + width - 40}" cy="${top + 26}" r="14" fill="${ACME_YELLOW}"/>
    ${text(left + 40, top + 112, 'How can we help you today?', 30, C.ink, 'font-weight="900"')}
    <rect x="${left + 40}" y="${top + 130}" width="${width - 80}" height="36" rx="18" fill="#fff" stroke="${ACME_YELLOW}" stroke-width="2"/>
    <text id="browser-search" x="${left + 64}" y="${top + 154}" font-size="16" font-weight="600" fill="#475569"></text>
    ${tiles}`;
}
