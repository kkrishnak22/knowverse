// The rooms of the "Before you script" film: the builder's catalogue of versions (beat 4), the
// phone (beats 5 and 7), the renovated room where one socket moved (beat 7), the wardrobes one
// family painted (beat 8) and the wall of 500 switches (beat 9).

import { GROUND, COLOUR, piece, HIDDEN, TINY, words, worker, check, cross, homemadeLamp, lampLight, socket, plug, villa, windowLit, makeRandom } from './world-drawing-kit.js';

/** The builder's catalogue: one new edition per version, named after a city. */
export function drawTheCatalogue() {
  const cover = (name, i) => {
    const roof = ['#b45309', '#0f766e', '#7c3aed', '#334155'][i];
    return `<rect x="-95" y="-250" width="190" height="240" rx="12" fill="#f8fafc"/><rect x="-95" y="-250" width="190" height="40" rx="12" fill="${roof}"/><rect x="-95" y="-222" width="190" height="12" fill="${roof}"/>
      ${words(0, -224, 'NEW EDITION', 11, '#fff')}
      <g transform="translate(0 -80)"><rect x="-50" y="-60" width="100" height="60" fill="${COLOUR.wall}"/><polygon points="-62,-60 0,-100 62,-60" fill="${roof}"/><rect x="-10" y="-30" width="20" height="30" fill="${COLOUR.wood}"/>
      ${windowLit(-40, -48, 20, 18)}${windowLit(20, -48, 20, 18)}</g>
      ${words(0, -38, name, 24, COLOUR.ink)}`;
  };
  const catalogue = [['Xanadu', 3350], ['Yokohama', 3620], ['Zurich', 3890], ['Australia', 4160]].map(([name, x], i) => piece('post-' + i, x, GROUND, cover(name, i), TINY)).join('')
    + piece('b4-twice', 3160, 210, `<rect x="-120" y="-50" width="240" height="100" rx="16" fill="#0f172a" stroke="${COLOUR.line}"/>
      ${words(0, -18, 'NEW VERSIONS', 13, COLOUR.dim)}<rect x="-90" y="6" width="180" height="8" rx="4" fill="#334155"/>
      ${piece('b4-flag1', -45, 10, `<circle r="11" fill="${COLOUR.green}"/>`, TINY)}${piece('b4-flag2', 45, 10, `<circle r="11" fill="${COLOUR.green}"/>`, TINY)}${words(0, 40, 'two every year', 12, COLOUR.dim)}`, TINY);
  return catalogue;
}

/** The phone that updates, then its old app stops working. */
export function drawThePhone() {
  const phone = piece('phone', 5300, 270, `<rect x="-58" y="-104" width="116" height="208" rx="20" fill="#0f172a" stroke="#475569" stroke-width="4"/>
      <rect x="-48" y="-88" width="96" height="176" rx="10" fill="#111a33"/><rect x="-14" y="-98" width="28" height="5" rx="2.5" fill="#334155"/>
      ${piece('ph-update', 0, 0, `${words(0, -30, 'New version', 10, COLOUR.text)}${words(0, -16, 'installing…', 8, COLOUR.dim)}
        <line x1="-34" y1="4" x2="34" y2="4" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
        <line id="ph-bar" x1="-34" y1="4" x2="34" y2="4" stroke="${COLOUR.green}" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`)}
      ${piece('ph-app', 0, 0, `<rect x="-20" y="-40" width="40" height="40" rx="10" fill="${COLOUR.amber}"/>${words(0, -14, 'app', 11, COLOUR.ink)}${words(0, 16, 'old app', 9, COLOUR.dim)}`, HIDDEN)}
      ${piece('ph-crash', 0, 48, `<rect x="-44" y="-14" width="88" height="28" rx="8" fill="${COLOUR.red}"/>${words(0, 4, 'stopped working', 9, '#fff')}`, TINY)}`);
  return phone;
}

/** After the renovation, one socket is somewhere else and its lamp goes dark. */
export function drawTheSocketRoom() {
  const SOCKETS = [5900, 6100, 6300, 6500];
  const room = piece('machine', 6200, GROUND, `<rect x="-460" y="-250" width="920" height="250" rx="10" fill="${COLOUR.wall}"/><rect x="-460" y="-16" width="920" height="16" fill="${COLOUR.wall2}"/>
      <rect x="-110" y="-238" width="220" height="28" rx="14" fill="#14532d"/>${words(0, -219, 'renovated: Zurich', 14, '#bbf7d0')}
      ${words(-150, -175, 'your lamps = your scripts', 14, '#78716c')}`)
    + SOCKETS.map((x, i) => piece('lev-' + i, x, GROUND - 60, socket)).join('')
    + piece('lev-2-ghost', SOCKETS[2], GROUND - 60, `<rect x="-16" y="-16" width="32" height="32" rx="6" fill="none" stroke="#a8a29e" stroke-dasharray="4 3" stroke-width="2"/>${words(0, 34, 'socket was here', 11, '#78716c')}`, HIDDEN)
    + SOCKETS.map((x, i) => piece('plug-' + i, x, GROUND - 58, `${plug}<path d="M0 6 C0 40 -50 30 -60 52" stroke="#1f2937" stroke-width="3" fill="none"/>`)).join('')
    + SOCKETS.map((x, i) => piece('fr-glow-' + i, x - 60, GROUND, lampLight, HIDDEN) + piece('fr-' + i, x - 60, GROUND, homemadeLamp())).join('')
    + [0, 1, 3].map(i => piece('fr-ok-' + i, SOCKETS[i] - 60, GROUND - 130, check(15), TINY)).join('')
    + piece('fr-x', SOCKETS[2] - 60, GROUND - 130, cross(16), TINY)
    + piece('fr-spark', SOCKETS[2], GROUND - 60, Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<line x1="${Math.cos(a) * 12}" y1="${Math.sin(a) * 12}" x2="${Math.cos(a) * 26}" y2="${Math.sin(a) * 26}" stroke="${COLOUR.amber}" stroke-width="3" stroke-linecap="round"/>`; }).join(''), TINY);
  return room;
}

/** The builder's own wardrobes, one painted by the family. */
export function drawTheWardrobes() {
  const SN = [7000, 7260, 7520];
  const wardrobe = (color, tag) => `<ellipse cx="0" cy="1" rx="46" ry="5" fill="#000" opacity=".25"/><rect x="-42" y="-150" width="84" height="150" rx="6" fill="${color}"/>
      <line x1="0" y1="-146" x2="0" y2="-4" stroke="#00000033" stroke-width="2"/><circle cx="-6" cy="-75" r="3" fill="#00000055"/><circle cx="6" cy="-75" r="3" fill="#00000055"/>
      <rect x="-30" y="-140" width="60" height="16" rx="4" fill="#fff" opacity=".9"/>${words(0, -128, tag, 10, COLOUR.ink)}`;
  const fittings = piece('sn-shelf', 7260, GROUND, `<rect x="-400" y="-260" width="800" height="260" rx="10" fill="${COLOUR.wall}"/><rect x="-400" y="-16" width="800" height="16" fill="${COLOUR.wall2}"/>${words(0, -232, 'fittings that come with the villa', 15, '#78716c')}`)
    + SN.map((x, i) => piece('sn-' + i, x, GROUND, wardrobe('#94a3b8', 'BUILDER'))).join('')
    + piece('sn-paint', SN[1], GROUND, `<path d="M-42 -120 q20 -14 40 -4 q22 -10 44 4 v120 h-84z" fill="${COLOUR.amber}" opacity=".92"/>`, HIDDEN)
    + piece('sn-edited', SN[1], GROUND - 190, `<rect x="-62" y="-14" width="124" height="26" rx="13" fill="${COLOUR.amber}"/>${words(0, 4, 'painted by you', 12, COLOUR.ink)}`, TINY)
    + SN.map((x, i) => piece('new-' + i, i === 1 ? x + 120 : x, -200, wardrobe('#7dd3fc', 'NEW'))).join('')
    + piece('glass', SN[1], -260, `<path d="M-60 -140 L60 -20 M60 -140 L-60 -20" stroke="#facc15" stroke-width="16"/><path d="M-60 -140 L60 -20 M60 -140 L-60 -20" stroke="#111" stroke-width="16" stroke-dasharray="12 12"/>`)
    + piece('skipped', SN[1], GROUND - 80, `<rect x="-66" y="-20" width="132" height="40" rx="6" fill="#fff" stroke="${COLOUR.red}" stroke-width="5"/>${words(0, 9, 'SKIPPED', 24, COLOUR.red)}`, 'data-s="0" data-o="0" data-r="-10"')
    + piece('new-fix', SN[1] + 120, GROUND - 175, `<rect x="-66" y="-13" width="132" height="24" rx="12" fill="${COLOUR.green}"/>${words(0, 4, 'has the new fixes', 11, '#052e16')}`, TINY);
  return fittings;
}

/** One switch checked, then 500. */
export function drawTheSwitchField() {
  const random = makeRandom(7);
  const ROWS = 20, COLS = 25, FIELD = { x: 8300, y: -340 };
  const tinySwitch = `<rect x="-12" y="-30" width="24" height="28" rx="4" fill="#f8fafc"/><rect x="-4" y="-24" width="8" height="14" rx="2" fill="#cbd5e1"/>`;
  const MIDDLE = { col: 12, row: 18 };
  const field = Array.from({ length: ROWS }, (_, row) => piece('row-' + row, 0, 0,
      Array.from({ length: COLS }, (_, col) => (row === MIDDLE.row && col === MIDDLE.col) ? '' :
        `<g transform="translate(${FIELD.x + col * 40} ${FIELD.y + row * 40 + 2})">${tinySwitch}</g>`).join(''), HIDDEN)).join('')
    + piece('broken', 0, 0, Array.from({ length: 38 }, () => { const col = Math.floor(random() * COLS), row = Math.floor(random() * (ROWS - 1)); return `<circle cx="${FIELD.x + col * 40}" cy="${FIELD.y + row * 40 - 14}" r="13" fill="${COLOUR.red}" opacity=".85"/>`; }).join(''), HIDDEN)
    + piece('one', FIELD.x + MIDDLE.col * 40, FIELD.y + MIDDLE.row * 40 + 2, tinySwitch)
    + piece('inspector', FIELD.x + MIDDLE.col * 40 + 34, FIELD.y + MIDDLE.row * 40 + 2, worker(), 'data-s=".7"')
    + piece('one-ok', FIELD.x + MIDDLE.col * 40, FIELD.y + MIDDLE.row * 40 - 46, check(9), TINY);
  return field;
}
