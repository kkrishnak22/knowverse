// The villa community of the "Before you script" film (beats 2, 3, 5, 6): the builder's site office
// (ServiceNow), Google's villa, Zudio's villa and your cottage, each with its web address on a sign,
// and the inside of Google's window that the camera flies into.

import { GROUND, COLOUR, piece, HIDDEN, TINY, words, codeWords, worker, blueprintRoll, truck, plate, villa, windowPane, windowLit } from './world-drawing-kit.js';

/** The builder, the villas, the renovation truck and the repair crew. */
export function drawTheCommunity() {
  const HQ = 1300, GOOGLE = 1750, ZUDIO = 2050, HOUSE = 2330;
  const office = piece('hq', HQ, GROUND, `<rect x="-6" y="-330" width="12" height="330" fill="#f59e0b"/><rect x="-6" y="-334" width="176" height="10" fill="#f59e0b"/><line x1="150" y1="-324" x2="150" y2="-262" stroke="#a8a29e" stroke-width="2"/><rect x="140" y="-262" width="22" height="16" fill="#78716c"/>
      ${Array.from({ length: 11 }, (_, i) => `<path d="M-6 ${-30 - i * 28} l12 -28 M6 ${-30 - i * 28} l-12 -28" stroke="#b45309" stroke-width="2"/>`).join('')}
      <rect x="-95" y="-92" width="150" height="92" rx="6" fill="#e2e8f0"/><rect x="-95" y="-92" width="150" height="22" rx="6" fill="#1e3a8a"/>${words(-20, -76, 'BUILDER · ServiceNow', 11, '#fff')}
      ${windowPane(-80, -60, 34, 24)}${windowPane(-36, -60, 34, 24)}<rect x="18" y="-58" width="26" height="58" rx="3" fill="#475569"/>
      <g transform="translate(-150 -10)"><path d="M-40 0 l14 -120 h52 l14 120" stroke="${COLOUR.wood}" stroke-width="5" fill="none"/>
        <rect x="-48" y="-156" width="96" height="76" rx="4" fill="#1d4ed8"/><path d="M-30 -92 v-30 l20 -16 l20 16 v30z M-30 -92 h40 M-18 -92 v-14 h12 v14" stroke="#bfdbfe" stroke-width="1.6" fill="none"/>
        ${words(0, -64, 'the master plan', 10, '#bfdbfe')}</g>`)
    + piece('hq-master', HQ - 150, GROUND - 130, blueprintRoll, HIDDEN);
  const googleWindows = `${windowPane(-70, -150, 22, 26)}${windowPane(48, -150, 22, 26)}${windowPane(-70, -96, 22, 26)}${windowPane(48, -96, 22, 26)}
      <rect x="-40" y="-150" width="80" height="48" rx="3" fill="#1e293b" stroke="#fff" stroke-width="2.5"/>`;
  const google = piece('google', GOOGLE, GROUND, villa('google', 160, 180, COLOUR.roof, 'GOOGLE', googleWindows), TINY)
    + piece('google-lights', GOOGLE, GROUND, `${windowLit(-70, -150, 22, 26)}${windowLit(48, -150, 22, 26)}${windowLit(-70, -96, 22, 26)}${windowLit(48, -96, 22, 26)}<rect x="-40" y="-150" width="80" height="48" rx="3" fill="${COLOUR.light}" opacity=".35"/>`, HIDDEN)
    + piece('google-glow', GOOGLE, GROUND - 120, `<rect x="-100" y="-130" width="200" height="250" rx="18" fill="none" stroke="${COLOUR.green}" stroke-width="5" filter="url(#glow)"/>`, HIDDEN)
    + piece('google-ver-plate', GOOGLE, GROUND - 268, `<rect x="-54" y="-14" width="108" height="24" rx="12" fill="#0f172a" stroke="${COLOUR.line}"/>${words(0, 3, 'Yokohama', 12, COLOUR.light, 'id="google-ver"')}`, HIDDEN)
    + piece('google-tag', GOOGLE + 80, GROUND - 180, `<line x1="0" y1="0" x2="0" y2="26" stroke="${COLOUR.dim}" stroke-width="1.5"/><rect x="-42" y="26" width="84" height="26" rx="6" fill="${COLOUR.green}"/>${words(0, 44, 'instance', 13, COLOUR.ink)}`, 'data-r="-70" data-o="0"')
    + piece('google-hole', GOOGLE + 8, GROUND - 22, `<circle r="13" fill="${COLOUR.red}"/><path d="M-6 -6 l12 12 M6 -6 l-12 12" stroke="#fff" stroke-width="3"/>${words(0, -18, 'broken lock', 10, COLOUR.red)}`, HIDDEN)
    + piece('google-patch', GOOGLE + 8, GROUND - 22, `<rect x="-9" y="-6" width="18" height="16" rx="3" fill="${COLOUR.green}"/><path d="M-6 -6 v-5 a6 6 0 0 1 12 0 v5" stroke="${COLOUR.green}" stroke-width="3" fill="none"/>${words(0, -18, 'new lock', 10, COLOUR.green)}`, TINY);
  const zudioWindows = `${windowPane(-48, -110)}${windowPane(22, -110)}${windowPane(-48, -62, 22, 24)}`;
  const zudio = piece('zudio', ZUDIO, GROUND, villa('zudio', 130, 140, '#0f766e', 'ZUDIO', zudioWindows), TINY)
    + piece('zudio-lights', ZUDIO, GROUND, `${windowLit(-48, -110)}${windowLit(22, -110)}${windowLit(-48, -62, 22, 24)}`, HIDDEN)
    + piece('zudio-ver-plate', ZUDIO, GROUND - 222, `<rect x="-50" y="-14" width="100" height="24" rx="12" fill="#0f172a" stroke="${COLOUR.line}"/>${words(0, 3, 'Xanadu', 12, COLOUR.light)}`, HIDDEN)
    + piece('zudio-grey', ZUDIO, GROUND, `<polygon points="-80,-140 0,-190 80,-140 80,0 -80,0" fill="#0b1022" opacity=".6"/>`, HIDDEN)
    + piece('zudio-hole', ZUDIO + 8, GROUND - 22, `<circle r="13" fill="${COLOUR.red}"/><path d="M-6 -6 l12 12 M6 -6 l-12 12" stroke="#fff" stroke-width="3"/>${words(0, -18, 'broken lock', 10, COLOUR.red)}`, HIDDEN)
    + piece('zudio-nofix', ZUDIO, GROUND - 120, `<line x1="-30" y1="-30" x2="-30" y2="0" stroke="${COLOUR.dim}"/><line x1="30" y1="-30" x2="30" y2="0" stroke="${COLOUR.dim}"/><rect x="-74" y="0" width="148" height="34" rx="6" fill="${COLOUR.red}"/>${words(0, 22, 'no more repairs', 14, '#fff')}`, 'data-r="-14" data-o="0"');
  const house = piece('house', HOUSE, GROUND, villa('house', 80, 64, '#9a3412', '', windowPane(-30, -50, 18, 18)) + words(0, 18, 'YOU', 11, COLOUR.dim), TINY)
    + piece('house-lights', HOUSE, GROUND, windowLit(-30, -50, 18, 18), HIDDEN)
    + piece('house-free', HOUSE + 66, GROUND - 120, `<polygon points="${Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 26 : 36, a = i * Math.PI / 8; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ')}" fill="${COLOUR.amber}"/>${words(0, 5, 'FREE', 14, COLOUR.ink)}`, TINY)
    + plate('google-sign', GOOGLE, 230, 'google-url', GROUND - 300)
    + plate('zudio-sign', ZUDIO + 30, 230, 'zudio-url', GROUND - 252)
    + plate('house-sign', HOUSE + 10, 222, 'house-url', GROUND - 135)
    + ['copy-google', 'copy-zudio', 'copy-house'].map(id => piece(id, HQ - 150, GROUND - 130, blueprintRoll, HIDDEN)).join('')
    + piece('truck', 2640, GROUND, truck('truck', 'Zurich kit'))
    + piece('crew', -400, GROUND, worker("builder's repairs"), 'data-s="1.3"')
    + piece('b6-cal', ZUDIO + 160, GROUND - 270, `<rect x="-70" y="-56" width="140" height="112" rx="12" fill="#f8fafc"/><rect x="-70" y="-56" width="140" height="28" rx="12" fill="#1e3a8a"/><rect x="-70" y="-38" width="140" height="10" fill="#1e3a8a"/>
      ${words(0, -37, 'RENOVATION DAY', 11, '#fff')}${Array.from({ length: 14 }, (_, i) => `<rect x="${-56 + (i % 7) * 17}" y="${-16 + Math.floor(i / 7) * 22}" width="11" height="11" rx="2" fill="#cbd5e1"/>`).join('')}
      <circle id="b6-circle" cx="${-56 + 4 * 17 + 5.5}" cy="11.5" r="13" fill="none" stroke="${COLOUR.red}" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>${words(0, 46, 'planned by the builder', 10, COLOUR.ink)}`, TINY);
  return office + google + zudio + house;
}

/** Inside Google's big window (beat 3), drawn tiny: the camera flies in to see it. */
export function drawTheInsideOfGoogle() {
  const GOOGLE = 1750;
  const IN = { x: GOOGLE - 40, y: GROUND - 150 };   // the window's top-left corner, 80 × 48
  const furniture = `<rect x="${IN.x + 5}" y="${IN.y + 29}" width="18" height="5" rx="1.5" fill="#1d4ed8"/><rect id="in-rule0" x="${IN.x + 5}" y="${IN.y + 33}" width="18" height="7" rx="1.5" fill="#2563eb"/>
      <rect x="${IN.x + 27.6}" y="${IN.y + 22}" width=".8" height="18" fill="#94a3b8"/><path id="in-rule1" d="M${IN.x + 24} ${IN.y + 23} h8 l-2 -5 h-4z" fill="#2563eb"/>
      <rect id="in-rule2" x="${IN.x + 32}" y="${IN.y + 20}" width="6" height="20" rx="1" fill="#2563eb"/><path d="M${IN.x + 32} ${IN.y + 27} h6 M${IN.x + 32} ${IN.y + 33} h6" stroke="#bfdbfe" stroke-width=".5"/>`;
  const gadgets = [0, 1, 2].map(i => piece('in-r' + i, IN.x + 50 + i * 10, IN.y + 34, `<rect id="in-r${i}-body" x="-3.5" y="-4" width="7" height="8" rx="1" fill="#a8a29e"/><path d="M-3.5 -1 h7" stroke="#fde047" stroke-width="1"/><path d="M0 -4 C0 -10 ${4 - i * 3} -12 ${2 - i * 2} -18" stroke="#ef4444" stroke-width=".6" fill="none"/>`)).join('');
  const inside = piece('google-inside', 0, 0, `<rect x="${IN.x + 1}" y="${IN.y + 1}" width="78" height="46" fill="#3b2f2a"/><rect x="${IN.x + 1}" y="${IN.y + 40}" width="78" height="7" fill="#57412f"/>
      ${codeWords(GOOGLE, IN.y + 6, 'inside google.service-now.com', 2.6, '#fde68a', 'text-anchor="middle"')}
      ${words(IN.x + 21, IN.y + 12, 'rules · configuration', 2.2, '#bfdbfe')}${words(IN.x + 60, IN.y + 12, 'scripts · wired by hand', 2.2, '#fecaca')}
      ${furniture}<line x1="${GOOGLE + 2}" y1="${IN.y + 9}" x2="${GOOGLE + 2}" y2="${IN.y + 40}" stroke="#78716c" stroke-width=".3" stroke-dasharray="1 1"/>${gadgets}`, HIDDEN)
    + piece('in-tint', 0, 0, `<rect x="${IN.x + 1}" y="${IN.y + 1}" width="78" height="46" fill="${COLOUR.purple}"/>`, HIDDEN)
    + piece('in-sweep', IN.x - 6, 0, `<rect x="-3" y="${IN.y + 1}" width="6" height="46" fill="${COLOUR.green}" opacity=".55" filter="url(#glow-small)"/>${words(0, IN.y + 45, 'RENOVATION', 2.2, COLOUR.green)}`, HIDDEN);
  return inside;
}
