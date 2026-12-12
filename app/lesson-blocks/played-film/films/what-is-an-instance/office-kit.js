// The drawing kit of the office in part 1 of "What is an instance" (flat motion-graphics look: soft
// gradients, rounded shapes, no outlines). The pieces: a workplace (desk, monitor, the person sitting at
// it, seen from behind so their screen faces us; the people are in office-people.js) and the ServiceNow
// app on a screen. Our own drawing of
// an app screen: no real logo, only the product's name written plainly.
//
//   workplace('p', { hair, shirt, look: 'ponytail', pose: 'typing' })   drawn around (0, 0), the middle of the desk top
//   theAppOnTheScreen('p', { inPieces: true })          168 × 98, its top-left at (0, 0)

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR } from './office-colours.js';
import { personFromBehind } from './office-people.js';
import { priyasToDos } from './priyas-to-dos.js';

export { OFFICE_COLOUR } from './office-colours.js';

export const SCREEN = { left: -84, top: -154, width: 168, height: 98 }; // where the screen sits on a workplace

const STATUS_COLOURS = ['#5ad18a', '#f5b544', '#5b8def', '#e46a6a'];

/** The app's parts, each in screen space. inPieces: every part is its own piece so it can build itself up. */
export function theAppOnTheScreen(id, { inPieces = false } = {}) {
  // In pieces, each part rests a little off its place (the header above, the side menu to the left,
  // the rest to the right) so the scene can slide it in.
  const SLIDE_FROM = { head: [0, -14], nav: [-30, 0], back: [0, 0] };
  const part = (name, inner) => (inPieces ? piece(`${id}-app-${name}`, ...(SLIDE_FROM[name] || [16, 0]), inner, HIDDEN) : inner);
  const header = `<rect width="168" height="14" fill="${OFFICE_COLOUR.appTeal}"/>
    <text x="7" y="10" font-size="7.5" font-weight="800" fill="#fff" letter-spacing=".2">servicenow</text>
    <rect x="104" y="4" width="40" height="6" rx="3" fill="#fff" opacity=".18"/><circle cx="157" cy="7" r="3.5" fill="${OFFICE_COLOUR.appGreen}"/>`;
  const nav = `<rect y="14" width="30" height="84" fill="${OFFICE_COLOUR.appNav}"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="6" y="${24 + i * 12}" width="${i ? 16 : 18}" height="3.4" rx="1.7" fill="${i ? OFFICE_COLOUR.appLine : OFFICE_COLOUR.appTeal}"/>`).join('')}`;
  const title = `<text x="38" y="28" font-size="7.5" font-weight="800" fill="${OFFICE_COLOUR.ink}">My To-dos</text>
    <rect x="132" y="21" width="30" height="9" rx="4.5" fill="${OFFICE_COLOUR.appGreen}"/><text x="147" y="27.6" font-size="5.5" font-weight="800" fill="#fff" text-anchor="middle">+ New</text>`;
  const row = (i) => `<rect x="38" y="${35 + i * 15}" width="124" height="12" rx="3" fill="#fff"/>
    <circle cx="45" cy="${41 + i * 15}" r="2.6" fill="${STATUS_COLOURS[i]}"/>
    <rect x="52" y="${38.5 + i * 15}" width="${62 - i * 7}" height="3.2" rx="1.6" fill="#94a3b8"/>
    <rect x="52" y="${43 + i * 15}" width="${34 - i * 3}" height="2.2" rx="1.1" fill="#cbd5e1"/>
    <rect x="138" y="${38.5 + i * 15}" width="18" height="5" rx="2.5" fill="${STATUS_COLOURS[i]}" opacity=".25"/>`;
  return `${part('back', `<rect width="168" height="98" fill="${OFFICE_COLOUR.appBack}"/>`)}
    ${part('nav', nav)}${part('head', header)}${part('title', title)}
    ${[0, 1, 2, 3].map((i) => part(`row-${i}`, row(i))).join('')}${inPieces ? priyasToDos(id) : ''}`;
}

function monitor(id, inPieces, page, otherApp) {
  const { left, top, width, height } = SCREEN;
  const app = inPieces
    ? piece(`${id}-app`, left, top, theAppOnTheScreen(id, { inPieces: true })) // its parts start hidden instead
    : piece(`${id}-app`, left, top, page || theAppOnTheScreen(id), HIDDEN);
  return `<ellipse cx="0" cy="-4" rx="40" ry="6" fill="${OFFICE_COLOUR.stand}"/>
    <rect x="-9" y="-52" width="18" height="48" rx="4" fill="${OFFICE_COLOUR.stand}"/>
    <rect x="${left - 6}" y="${top - 6}" width="${width + 12}" height="${height + 12}" rx="8" fill="${OFFICE_COLOUR.bezel}"/>
    <rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${OFFICE_COLOUR.screenOff}"/>
    <path d="M${left} ${top} h70 l-42 ${height} h-28z" fill="#fff" opacity=".04"/>
    ${app}
    ${otherApp ? piece(`${id}-other`, left, top, otherApp, HIDDEN) : ''}
    ${piece(`${id}-glow`, 0, 0, `<rect x="${left - 30}" y="${top - 26}" width="${width + 60}" height="${height + 52}" rx="40" fill="#bfe9ff" opacity=".22" filter="url(#glow)"/>`, HIDDEN)}
    ${piece(`${id}-hint`, 0, 0, `<rect x="${left - 16}" y="${top - 16}" width="${width + 32}" height="${height + 32}" rx="16" fill="none" stroke="#ffc94d" stroke-width="7" opacity=".9" filter="url(#glow-small)"/>
      <rect x="${left - 34}" y="${top - 30}" width="${width + 68}" height="${height + 60}" rx="40" fill="#ffd86b" opacity=".28" filter="url(#glow)"/>`, HIDDEN)}`;
}

function desk() {
  return `<ellipse cx="0" cy="66" rx="190" ry="10" fill="#000" opacity=".08"/>
    <rect x="-170" y="8" width="340" height="56" fill="url(#office-desk-front)"/>
    <rect x="-176" y="-6" width="352" height="15" rx="6" fill="${OFFICE_COLOUR.desk}"/>
    <rect x="-176" y="-6" width="352" height="4" rx="2" fill="#fff"/>`;
}

function mugAndPlant(mugOnTheDesk, plantOnTheDesk) {
  const mug = `<rect x="122" y="-28" width="20" height="23" rx="4" fill="#fff"/><path d="M142 -22 q9 0 9 6 t-9 6" stroke="#fff" stroke-width="3.4" fill="none"/>
    <rect x="124" y="-27" width="16" height="3" rx="1.5" fill="#6b4128"/>`;
  const plant = `<path d="M-158 -6 l4 -22 h20 l4 22z" fill="#e7d3bd"/>
    <path d="M-144 -28 c-14 -20 -22 -30 -26 -46 c12 6 22 18 26 46 M-144 -28 c4 -24 10 -36 20 -48 c0 14 -8 30 -20 48 M-144 -28 c-2 -18 0 -34 4 -52 c6 18 4 34 -4 52" fill="#5fa868"/>`;
  return `${mugOnTheDesk ? mug : ''}${plantOnTheDesk ? plant : ''}`;
}

/** A whole workplace. inPieces: the app on its screen is built from separate pieces (Priya's, seen up close);
 * page: the drawing of the app page on its screen otherwise (app-pages.js); otherApp: a mail, chat or
 * spreadsheet drawn over it (other-work-apps.js), which the scene takes away when the person opens ServiceNow. */
export function workplace(id, person, { inPieces = false, page = '', otherApp = '', plant = true } = {}) {
  return `${desk()}${mugAndPlant(person.pose !== 'tea', plant)}${monitor(id, inPieces, page, otherApp)}${personFromBehind(id, person)}`;
}
