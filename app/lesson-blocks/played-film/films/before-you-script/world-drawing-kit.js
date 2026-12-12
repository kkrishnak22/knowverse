// The drawing kit of the "Before you script" film: colours, and the people and things every
// place in its world is drawn from (a worker, a truck, a villa, a lamp, a tick, a cross…).
// A piece is a <g id> whose resting place is in data-x / data-y (data-s, data-r, data-o), drawn
// around its own (0, 0), usually the middle of where it stands on the ground.

import { piece, HIDDEN, TINY, words, makeRandom } from '../../film-drawing-basics.js';

export { piece, HIDDEN, TINY, words, makeRandom };

export const GROUND = 440;
export const COLOUR = { ink: '#0b1022', dim: '#8a93b8', text: '#e8eaf6', line: '#34407a', blue: '#3b82f6', sky: '#7cc4ff', green: '#22c55e', red: '#ef4444', amber: '#f59e0b', light: '#ffd27a', purple: '#a78bfa', paper: '#f4f1e8', metal: '#6b7499', wall: '#e9dcc9', wall2: '#d9c7ae', roof: '#b45309', wood: '#8b5a2b', skin: '#f2c9a0', hat: '#facc15' };
export const codeWords = (x, y, text, size = 12, fill = COLOUR.text, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="ui-monospace, Consolas, monospace" ${more}>${text}</text>`;
// ---- people and things ----
export const worker = (label = '') => `<ellipse cx="0" cy="1" rx="16" ry="4" fill="#000" opacity=".3"/>
    <rect x="-8" y="-20" width="6" height="20" rx="3" fill="#334155"/><rect x="2" y="-20" width="6" height="20" rx="3" fill="#334155"/>
    <rect x="-12" y="-46" width="24" height="28" rx="7" fill="#f97316"/><rect x="-12" y="-38" width="24" height="4" fill="#fde68a"/>
    <circle cy="-56" r="10" fill="${COLOUR.skin}"/><path d="M-12 -58 a12 11 0 0 1 24 0 h3 v4 h-30 v-4z" fill="${COLOUR.hat}"/>
    <circle cx="-3.5" cy="-55" r="1.4" fill="#111"/><circle cx="3.5" cy="-55" r="1.4" fill="#111"/><path d="M-3 -50.5 q3 2 6 0" stroke="#111" stroke-width="1.2" fill="none"/>
    <rect x="12" y="-24" width="20" height="13" rx="2" fill="#dc2626"/><rect x="18" y="-28" width="8" height="5" rx="2" fill="none" stroke="#7f1d1d" stroke-width="2"/>
    ${label ? words(0, 18, label, 10, COLOUR.dim) : ''}`;
export const blueprintRoll = `<g filter="url(#glow)"><rect x="-22" y="-9" width="44" height="18" rx="9" fill="${COLOUR.sky}" opacity=".5"/></g>
    <rect x="-22" y="-9" width="44" height="18" rx="9" fill="#2563eb"/><ellipse cx="22" cy="0" rx="5" ry="9" fill="#93c5fd"/><path d="M-14 -3 h24 M-14 3 h18" stroke="#bfdbfe" stroke-width="1.5"/>`;
export function truck(id, box, color = '#64748b') {
  return `<ellipse cx="0" cy="2" rx="95" ry="6" fill="#000" opacity=".3"/>
    <rect x="-90" y="-78" width="122" height="64" rx="8" fill="#e2e8f0"/>${words(-29, -64, 'RENOVATION', 9, '#475569')}
    <path d="M-84 -86 h110 M-80 -86 l6 -6 M-60 -86 l6 -6 M-40 -86 l6 -6 M-20 -86 l6 -6 M0 -86 l6 -6" stroke="#94a3b8" stroke-width="3"/>
    ${piece(id + '-box', -29, -38, `<rect x="-38" y="-16" width="76" height="32" rx="5" fill="#a16207"/><path d="M-38 -4 h76" stroke="#713f12" stroke-width="2"/>${words(0, 8, box, 13, '#fff')}`)}
    <path d="M36 -62 h30 l20 24 v24 h-50z" fill="${color}"/><rect x="48" y="-56" width="20" height="16" rx="3" fill="#bfdbfe"/>
    <circle cx="-58" cy="-10" r="12" fill="#111827"/><circle cx="-58" cy="-10" r="5" fill="${COLOUR.metal}"/><circle cx="58" cy="-10" r="12" fill="#111827"/><circle cx="58" cy="-10" r="5" fill="${COLOUR.metal}"/>`;
}
// a nameplate on a post: it shows the villa's web address
export const plate = (id, x, width, textId, top) => piece(id, x, top, `<rect x="-3" y="0" width="6" height="26" fill="#57534e"/>
    <rect x="${-width / 2}" y="-30" width="${width}" height="30" rx="6" fill="#1c1917" stroke="#d6a95c" stroke-width="2"/>
    ${codeWords(0, -10, '', 12.5, '#fde68a', `id="${textId}" text-anchor="middle"`)}`, TINY);
export const magnifier = (r = 22) => `<circle cx="0" cy="0" r="${r}" fill="rgba(124,196,255,.15)" stroke="#e2e8f0" stroke-width="5"/><rect x="${r * .7}" y="${r * .55}" width="${r * .9}" height="9" rx="4" fill="#e2e8f0" transform="rotate(40 ${r * .7} ${r * .55})"/>`;
export const check = (r = 14) => `<circle r="${r}" fill="${COLOUR.green}"/><path d="M${-r * .45} 0 l${r * .3} ${r * .3} l${r * .55} ${-r * .6}" stroke="#fff" stroke-width="${r * .25}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const cross = (r = 14) => `<circle r="${r}" fill="${COLOUR.red}"/><path d="M${-r * .4} ${-r * .4} l${r * .8} ${r * .8} M${r * .4} ${-r * .4} l${-r * .8} ${r * .8}" stroke="#fff" stroke-width="${r * .25}" stroke-linecap="round"/>`;
export const brick = (w, text, color = COLOUR.blue) => `<rect x="${-w / 2}" y="-22" width="${w}" height="44" rx="10" fill="#f8fafc" stroke="${color}" stroke-width="3"/>
    ${words(-8, 6, text, 16, COLOUR.ink)}<path d="M${w / 2 - 22} -3 l6 6 l6 -6" stroke="${COLOUR.dim}" stroke-width="2.5" fill="none"/>`;
// a lamp the family wired up themselves: tape, a bare bulb
export const homemadeLamp = () => `<rect x="-14" y="-6" width="28" height="6" rx="2" fill="#57534e"/><rect x="-3" y="-62" width="6" height="58" fill="#78716c"/>
    <rect x="-16" y="-80" width="32" height="20" rx="4" fill="#a8a29e"/><path d="M-16 -72 h32" stroke="#fde047" stroke-width="4" opacity=".8"/><circle cy="-86" r="8" fill="#fef3c7"/>`;
export const lampLight = `<path d="M0 -86 L-60 0 H60z" fill="#fde68a" opacity=".22"/><circle cy="-86" r="16" fill="#fde047" opacity=".6" filter="url(#glow)"/>`;
export const socket = `<rect x="-16" y="-16" width="32" height="32" rx="6" fill="#f8fafc" stroke="#cbd5e1"/><rect x="-7" y="-6" width="4" height="10" rx="1" fill="#475569"/><rect x="3" y="-6" width="4" height="10" rx="1" fill="#475569"/>`;
export const plug = `<rect x="-9" y="-12" width="18" height="18" rx="4" fill="#1f2937"/>`;

// a villa: cream walls, a tiled roof (its own id, so it can be recoloured), a wooden door
export const villa = (id, w, wallH, roofColor, label, windows) => `<ellipse cx="0" cy="2" rx="${w / 2 + 14}" ry="6" fill="#000" opacity=".3"/>
    <rect x="${-w / 2}" y="${-wallH}" width="${w}" height="${wallH}" fill="${COLOUR.wall}"/><rect x="${-w / 2}" y="-14" width="${w}" height="14" fill="${COLOUR.wall2}"/>
    <polygon id="${id}-roof" points="${-w / 2 - 14},${-wallH} 0,${-wallH - w * .38} ${w / 2 + 14},${-wallH}" fill="${roofColor}"/>
    <rect x="-15" y="-46" width="30" height="46" rx="3" fill="${COLOUR.wood}"/><circle cx="8" cy="-22" r="2.5" fill="#fde68a"/>
    ${windows}${label ? words(0, -wallH - 10, label, 12, '#fde68a') : ''}`;
export const windowPane = (x, y, w = 26, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#334155" stroke="#fff" stroke-width="2"/>`;
export const windowLit = (x, y, w = 26, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${COLOUR.light}"/>`;
