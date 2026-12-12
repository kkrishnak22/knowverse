// The last places of the "Before you script" film: rules built with configuration that hold (beat 10),
// hand wiring piling up (beat 11), the advice cards 1-2-3 (beat 12) and the laptop the camera
// dives into (beat 13).

import { GROUND, COLOUR, piece, HIDDEN, TINY, words, codeWords, truck, magnifier, check, brick, homemadeLamp } from './world-drawing-kit.js';

/** Rules built with configuration hold; the homemade lamp wobbles; a bug gets squashed. */
export function drawTheMenuBricks() {
  const menus = piece('br-0', 9700, 380, brick(170, 'Category'), HIDDEN) + piece('br-1', 10400, -120, brick(110, 'is'), HIDDEN) + piece('br-2', 11000, 380, brick(170, 'Hardware'), HIDDEN)
    + piece('br-glow', 10400, 380, `<rect x="-252" y="-36" width="504" height="72" rx="18" fill="none" stroke="${COLOUR.green}" stroke-width="4" filter="url(#glow)"/>`, HIDDEN)
    + piece('br-ok', 10400, 315, check(14), TINY)
    + piece('truck2', 9800, GROUND, truck('truck2', 'Zurich kit'))
    + piece('wob', 10760, GROUND, homemadeLamp(), 'data-s="1.2"')
    + piece('seal', 10170, 250, `<circle r="46" fill="${COLOUR.blue}" stroke="#bfdbfe" stroke-width="4" stroke-dasharray="5 4"/>${words(0, -6, 'BUILT &', 12, '#fff')}${words(0, 10, 'TESTED', 15, '#fff')}${words(0, 25, 'by ServiceNow', 8, '#dbeafe')}`, 'data-s="0" data-o="0" data-r="-12"')
    + piece('bugpage', 11150, 330, `<rect x="-90" y="-80" width="180" height="160" rx="12" fill="${COLOUR.paper}"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="-70" y="${-58 + i * 22}" width="${[120, 90, 130, 70, 110, 95][i]}" height="7" rx="3.5" fill="#9aa3c7"/>`).join('')}`)
    + piece('bug', 11180, 335, `<ellipse rx="9" ry="12" fill="${COLOUR.red}"/><circle cy="-13" r="5" fill="#7f1d1d"/>${[-1, 1].map(s => `<path d="M${s * 8} -4 l${s * 8} -4 M${s * 8} 3 l${s * 9} 0 M${s * 8} 9 l${s * 7} 5" stroke="#7f1d1d" stroke-width="2"/>`).join('')}`)
    + piece('splat', 11180, 335, `<path d="M-16 0 q4 -16 16 -12 q14 -6 14 8 q8 10 -6 16 q-8 10 -18 2 q-14 0 -6 -14z" fill="${COLOUR.red}" opacity=".5"/>`, TINY)
    + piece('mag2', 11330, 240, magnifier(30))
    + piece('debug-def', 11150, 460, `<rect x="-140" y="-18" width="280" height="36" rx="18" fill="#0f172a" stroke="${COLOUR.green}"/>${words(0, 6, 'debug = find and fix mistakes', 15, COLOUR.green)}`, TINY);
  return menus;
}

/** Hand wiring piles up; the builder now offers what you once wired yourself. */
export function drawTheCablePiles() {
  const cable = (i, n) => { const x = (i - (n - 1) / 2) * (n > 20 ? 7 : 26); return `<path d="M0 -6 C ${(x * .3).toFixed(1)} -60 ${x.toFixed(1)} ${-90 - (i * 37) % 70} ${(x * 1.4).toFixed(1)} ${-150 - (i * 53) % 90}" stroke="${['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#e2e8f0'][i % 6]}" stroke-width="${n > 20 ? 2.5 : 4}" fill="none"/>`; };
  const strip = `<rect x="-90" y="-14" width="180" height="20" rx="6" fill="#f8fafc"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${-70 + i * 28}" cy="-4" r="4" fill="#475569"/>`).join('')}`;
  const piles = piece('pg-1', 11800, GROUND, strip + cable(0, 1))
    + piece('pg-10', 11800, GROUND, strip + Array.from({ length: 10 }, (_, i) => cable(i, 10)).join(''), HIDDEN)
    + piece('pg-100', 11800, GROUND, `<g transform="scale(1.6)">${strip}${Array.from({ length: 100 }, (_, i) => cable(i, 100)).join('')}</g>`, HIDDEN)
    + piece('old-r', 12300, GROUND - 60, `<rect x="-26" y="-22" width="52" height="44" rx="6" fill="#a8a29e"/><path d="M-26 -6 h52 M-10 -22 v44" stroke="#fde047" stroke-width="5" opacity=".85"/><circle cx="0" cy="2" r="9" fill="#e7e5e4" stroke="#57534e" stroke-width="2"/>
      <rect x="-20" y="-52" width="40" height="22" rx="2" fill="#fde047" transform="rotate(-6)"/>${words(-2, -36, '2019', 11, COLOUR.ink, 'transform="rotate(-6)"')}${words(0, 40, 'homemade doorbell', 11, COLOUR.dim)}`, 'data-s="1.3"')
    + piece('opt', 12600, 330, `${brick(230, 'Doorbell', COLOUR.green)}${words(0, 46, 'now a ready-made setting', 13, COLOUR.green)}`, TINY)
    + piece('chair', 12830, GROUND, `<path d="M-46 0 v-50 h92 v50z" fill="#c08457"/><path d="M-46 -50 l-12 -16 M46 -50 l12 -16" stroke="#a16207" stroke-width="6"/>${words(0, -20, 'old stuff', 12, '#3f2a14')}`, HIDDEN)
    + piece('shades', 12720, 300, check(13), TINY);
  return piles;
}

/** The advice: 1 No code, 2 Low code, 3 Code. */
export function drawTheAdvice() {
  const card = (id, x, n, title, color, inner) => piece(id, x, 330, `<rect x="-115" y="-110" width="230" height="230" rx="22" fill="#0f172a" stroke="${color}" stroke-width="3"/>
      <circle cx="-82" cy="-78" r="18" fill="${color}"/>${words(-82, -71, n, 18, COLOUR.ink)}${words(18, -70, title, 22, color)}${inner}`, TINY);
  const flowBox = (id, x, y) => piece(id, x, y, `<rect x="-26" y="-15" width="52" height="30" rx="7" fill="#1e3a8a" stroke="${COLOUR.sky}" stroke-width="2"/>`, TINY);
  const toolbox = `<rect x="-34" y="-30" width="68" height="34" rx="5" fill="#dc2626"/><rect x="-14" y="-40" width="28" height="12" rx="4" fill="none" stroke="#7f1d1d" stroke-width="4"/><path d="M-34 -18 h68" stroke="#7f1d1d" stroke-width="2"/>
      <path d="M10 -44 l18 -24" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/><circle cx="31" cy="-71" r="7" fill="none" stroke="#cbd5e1" stroke-width="4"/>`;
  const advice = card('adv-0', 13150, '1', 'No code', COLOUR.green, [0, 1, 2].map(i => piece('adv-0-c' + i, 0, -150, `<rect x="-80" y="-14" width="160" height="28" rx="7" fill="#f8fafc"/>${codeWords(-68, 5, ['Category', 'is', 'Hardware'][i], 13, COLOUR.ink)}<path d="M62 -3 l5 5 l5 -5" stroke="${COLOUR.dim}" stroke-width="2" fill="none"/>`, HIDDEN)).join(''))
    + card('adv-1', 13420, '2', 'Low code', COLOUR.sky, flowBox('adv-1-b0', -60, 0) + flowBox('adv-1-b1', 30, -30) + flowBox('adv-1-b2', 30, 40)
      + `<path id="adv-1-l0" d="M-34 0 C-10 0 -10 -30 4 -30" stroke="${COLOUR.sky}" stroke-width="3" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
         <path id="adv-1-l1" d="M-34 0 C-10 0 -10 40 4 40" stroke="${COLOUR.sky}" stroke-width="3" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>${words(0, 92, 'Flow Designer', 13, COLOUR.dim)}`)
    + card('adv-2', 13690, '3', 'Code', COLOUR.amber, piece('adv-2-r', -26, 50, toolbox)
      + piece('adv-2-lock', 52, 10, `<rect x="-20" y="-6" width="40" height="32" rx="6" fill="${COLOUR.amber}"/>${piece('adv-2-shackle', 12, -6, `<path d="M-24 0 v-14 a12 12 0 0 1 24 0 v14" stroke="${COLOUR.amber}" stroke-width="6" fill="none"/>`)}`)
      + words(0, 100, 'only when 1 and 2 can’t', 12, COLOUR.dim));
  return advice;
}

/** The laptop the camera dives into. */
export function drawTheLaptop() {
  const laptop = piece('laptop', 14600, 330, `<rect x="-130" y="-92" width="260" height="164" rx="12" fill="#1f2937" stroke="#475569" stroke-width="3"/>
      <rect x="-118" y="-80" width="236" height="140" rx="4" fill="#f4f5f8"/><rect x="-118" y="-80" width="236" height="16" fill="#e2e8f0"/>
      <rect x="-60" y="-77" width="120" height="10" rx="5" fill="#fff"/>${codeWords(0, -69.5, 'google.service-now.com', 6.5, '#334155', 'text-anchor="middle"')}
      ${[0, 1, 2, 3].map(i => `<rect x="-104" y="${-52 + i * 22}" width="${[150, 110, 170, 90][i]}" height="10" rx="3" fill="#cbd5e1"/>`).join('')}
      <path d="M-170 72 h340 l-16 18 h-308z" fill="#334155"/>`);
  return laptop;
}
