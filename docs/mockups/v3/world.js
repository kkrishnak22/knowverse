// The one big illustrated world of the v3 mockup: a gated villa community. ServiceNow is the builder,
// each villa is one company's instance, the builder's renovation is the upgrade, catalogue furniture is
// a rule picked from menus, and wiring a family did by hand is a script. Every scene lives somewhere in
// this world, left to right, and the camera travels between them (scenes.js says where and when).
// Each moving piece is a <g id> whose resting place is in data-x / data-y (data-s, data-r, data-o);
// a piece is drawn around its own (0, 0), usually the middle of where it stands on the ground.
// Design mockup only: our own drawings, no ServiceNow logos or screenshots.
window.drawTheWorld = function drawTheWorld() {
  const GROUND = 440;
  const C = { ink: '#0b1022', dim: '#8a93b8', text: '#e8eaf6', line: '#34407a', blue: '#3b82f6', sky: '#7cc4ff', green: '#22c55e', red: '#ef4444', amber: '#f59e0b', light: '#ffd27a', purple: '#a78bfa', paper: '#f4f1e8', metal: '#6b7499', wall: '#e9dcc9', wall2: '#d9c7ae', roof: '#b45309', wood: '#8b5a2b', skin: '#f2c9a0', hat: '#facc15' };
  const piece = (id, x, y, inner, more = '') => `<g id="${id}" data-x="${x}" data-y="${y}" ${more}>${inner}</g>`;
  const HIDDEN = 'data-o="0"', TINY = 'data-s="0" data-o="0"';
  const words = (x, y, text, size = 14, fill = C.text, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" font-weight="700" ${more}>${text}</text>`;
  const code = (x, y, text, size = 12, fill = C.text, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="ui-monospace, Consolas, monospace" ${more}>${text}</text>`;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- people and things ----
  const worker = (label = '') => `<ellipse cx="0" cy="1" rx="16" ry="4" fill="#000" opacity=".3"/>
      <rect x="-8" y="-20" width="6" height="20" rx="3" fill="#334155"/><rect x="2" y="-20" width="6" height="20" rx="3" fill="#334155"/>
      <rect x="-12" y="-46" width="24" height="28" rx="7" fill="#f97316"/><rect x="-12" y="-38" width="24" height="4" fill="#fde68a"/>
      <circle cy="-56" r="10" fill="${C.skin}"/><path d="M-12 -58 a12 11 0 0 1 24 0 h3 v4 h-30 v-4z" fill="${C.hat}"/>
      <circle cx="-3.5" cy="-55" r="1.4" fill="#111"/><circle cx="3.5" cy="-55" r="1.4" fill="#111"/><path d="M-3 -50.5 q3 2 6 0" stroke="#111" stroke-width="1.2" fill="none"/>
      <rect x="12" y="-24" width="20" height="13" rx="2" fill="#dc2626"/><rect x="18" y="-28" width="8" height="5" rx="2" fill="none" stroke="#7f1d1d" stroke-width="2"/>
      ${label ? words(0, 18, label, 10, C.dim) : ''}`;
  const blueprintRoll = `<g filter="url(#glow)"><rect x="-22" y="-9" width="44" height="18" rx="9" fill="${C.sky}" opacity=".5"/></g>
      <rect x="-22" y="-9" width="44" height="18" rx="9" fill="#2563eb"/><ellipse cx="22" cy="0" rx="5" ry="9" fill="#93c5fd"/><path d="M-14 -3 h24 M-14 3 h18" stroke="#bfdbfe" stroke-width="1.5"/>`;
  function truck(id, box, color = '#64748b') {
    return `<ellipse cx="0" cy="2" rx="95" ry="6" fill="#000" opacity=".3"/>
      <rect x="-90" y="-78" width="122" height="64" rx="8" fill="#e2e8f0"/>${words(-29, -64, 'RENOVATION', 9, '#475569')}
      <path d="M-84 -86 h110 M-80 -86 l6 -6 M-60 -86 l6 -6 M-40 -86 l6 -6 M-20 -86 l6 -6 M0 -86 l6 -6" stroke="#94a3b8" stroke-width="3"/>
      ${piece(id + '-box', -29, -38, `<rect x="-38" y="-16" width="76" height="32" rx="5" fill="#a16207"/><path d="M-38 -4 h76" stroke="#713f12" stroke-width="2"/>${words(0, 8, box, 13, '#fff')}`)}
      <path d="M36 -62 h30 l20 24 v24 h-50z" fill="${color}"/><rect x="48" y="-56" width="20" height="16" rx="3" fill="#bfdbfe"/>
      <circle cx="-58" cy="-10" r="12" fill="#111827"/><circle cx="-58" cy="-10" r="5" fill="${C.metal}"/><circle cx="58" cy="-10" r="12" fill="#111827"/><circle cx="58" cy="-10" r="5" fill="${C.metal}"/>`;
  }
  // a nameplate on a post: it shows the villa's web address
  const plate = (id, x, width, textId, top) => piece(id, x, top, `<rect x="-3" y="0" width="6" height="26" fill="#57534e"/>
      <rect x="${-width / 2}" y="-30" width="${width}" height="30" rx="6" fill="#1c1917" stroke="#d6a95c" stroke-width="2"/>
      ${code(0, -10, '', 12.5, '#fde68a', `id="${textId}" text-anchor="middle"`)}`, TINY);
  const magnifier = (r = 22) => `<circle cx="0" cy="0" r="${r}" fill="rgba(124,196,255,.15)" stroke="#e2e8f0" stroke-width="5"/><rect x="${r * .7}" y="${r * .55}" width="${r * .9}" height="9" rx="4" fill="#e2e8f0" transform="rotate(40 ${r * .7} ${r * .55})"/>`;
  const check = (r = 14) => `<circle r="${r}" fill="${C.green}"/><path d="M${-r * .45} 0 l${r * .3} ${r * .3} l${r * .55} ${-r * .6}" stroke="#fff" stroke-width="${r * .25}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cross = (r = 14) => `<circle r="${r}" fill="${C.red}"/><path d="M${-r * .4} ${-r * .4} l${r * .8} ${r * .8} M${r * .4} ${-r * .4} l${-r * .8} ${r * .8}" stroke="#fff" stroke-width="${r * .25}" stroke-linecap="round"/>`;
  const brick = (w, text, color = C.blue) => `<rect x="${-w / 2}" y="-22" width="${w}" height="44" rx="10" fill="#f8fafc" stroke="${color}" stroke-width="3"/>
      ${words(-8, 6, text, 16, C.ink)}<path d="M${w / 2 - 22} -3 l6 6 l6 -6" stroke="${C.dim}" stroke-width="2.5" fill="none"/>`;
  // a lamp the family wired up themselves: tape, a bare bulb
  const homemadeLamp = () => `<rect x="-14" y="-6" width="28" height="6" rx="2" fill="#57534e"/><rect x="-3" y="-62" width="6" height="58" fill="#78716c"/>
      <rect x="-16" y="-80" width="32" height="20" rx="4" fill="#a8a29e"/><path d="M-16 -72 h32" stroke="#fde047" stroke-width="4" opacity=".8"/><circle cy="-86" r="8" fill="#fef3c7"/>`;
  const lampLight = `<path d="M0 -86 L-60 0 H60z" fill="#fde68a" opacity=".22"/><circle cy="-86" r="16" fill="#fde047" opacity=".6" filter="url(#glow)"/>`;
  const socket = `<rect x="-16" y="-16" width="32" height="32" rx="6" fill="#f8fafc" stroke="#cbd5e1"/><rect x="-7" y="-6" width="4" height="10" rx="1" fill="#475569"/><rect x="3" y="-6" width="4" height="10" rx="1" fill="#475569"/>`;
  const plug = `<rect x="-9" y="-12" width="18" height="18" rx="4" fill="#1f2937"/>`;

  // a villa: cream walls, a tiled roof (its own id, so it can be recoloured), a wooden door
  const villa = (id, w, wallH, roofColor, label, windows) => `<ellipse cx="0" cy="2" rx="${w / 2 + 14}" ry="6" fill="#000" opacity=".3"/>
      <rect x="${-w / 2}" y="${-wallH}" width="${w}" height="${wallH}" fill="${C.wall}"/><rect x="${-w / 2}" y="-14" width="${w}" height="14" fill="${C.wall2}"/>
      <polygon id="${id}-roof" points="${-w / 2 - 14},${-wallH} 0,${-wallH - w * .38} ${w / 2 + 14},${-wallH}" fill="${roofColor}"/>
      <rect x="-15" y="-46" width="30" height="46" rx="3" fill="${C.wood}"/><circle cx="8" cy="-22" r="2.5" fill="#fde68a"/>
      ${windows}${label ? words(0, -wallH - 10, label, 12, '#fde68a') : ''}`;
  const windowPane = (x, y, w = 26, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#334155" stroke="#fff" stroke-width="2"/>`;
  const windowLit = (x, y, w = 26, h = 26) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${C.light}"/>`;

  // ---- the community: builder's site office, Acme's villa, Globex's villa, your cottage (scenes 2, 3, 5, 6) ----
  const HQ = 1300, ACME = 1750, GLOBEX = 2050, HOUSE = 2330;
  const office = piece('hq', HQ, GROUND, `<rect x="-6" y="-330" width="12" height="330" fill="#f59e0b"/><rect x="-6" y="-334" width="176" height="10" fill="#f59e0b"/><line x1="150" y1="-324" x2="150" y2="-262" stroke="#a8a29e" stroke-width="2"/><rect x="140" y="-262" width="22" height="16" fill="#78716c"/>
      ${Array.from({ length: 11 }, (_, i) => `<path d="M-6 ${-30 - i * 28} l12 -28 M6 ${-30 - i * 28} l-12 -28" stroke="#b45309" stroke-width="2"/>`).join('')}
      <rect x="-95" y="-92" width="150" height="92" rx="6" fill="#e2e8f0"/><rect x="-95" y="-92" width="150" height="22" rx="6" fill="#1e3a8a"/>${words(-20, -76, 'BUILDER · ServiceNow', 11, '#fff')}
      ${windowPane(-80, -60, 34, 24)}${windowPane(-36, -60, 34, 24)}<rect x="18" y="-58" width="26" height="58" rx="3" fill="#475569"/>
      <g transform="translate(-150 -10)"><path d="M-40 0 l14 -120 h52 l14 120" stroke="${C.wood}" stroke-width="5" fill="none"/>
        <rect x="-48" y="-156" width="96" height="76" rx="4" fill="#1d4ed8"/><path d="M-30 -92 v-30 l20 -16 l20 16 v30z M-30 -92 h40 M-18 -92 v-14 h12 v14" stroke="#bfdbfe" stroke-width="1.6" fill="none"/>
        ${words(0, -64, 'the master plan', 10, '#bfdbfe')}</g>`)
    + piece('hq-master', HQ - 150, GROUND - 130, blueprintRoll, HIDDEN);
  const acmeWindows = `${windowPane(-70, -150, 22, 26)}${windowPane(48, -150, 22, 26)}${windowPane(-70, -96, 22, 26)}${windowPane(48, -96, 22, 26)}
      <rect x="-40" y="-150" width="80" height="48" rx="3" fill="#1e293b" stroke="#fff" stroke-width="2.5"/>`;
  const acme = piece('acme', ACME, GROUND, villa('acme', 160, 180, C.roof, 'ACME', acmeWindows), TINY)
    + piece('acme-lights', ACME, GROUND, `${windowLit(-70, -150, 22, 26)}${windowLit(48, -150, 22, 26)}${windowLit(-70, -96, 22, 26)}${windowLit(48, -96, 22, 26)}<rect x="-40" y="-150" width="80" height="48" rx="3" fill="${C.light}" opacity=".35"/>`, HIDDEN)
    + piece('acme-glow', ACME, GROUND - 120, `<rect x="-100" y="-130" width="200" height="250" rx="18" fill="none" stroke="${C.green}" stroke-width="5" filter="url(#glow)"/>`, HIDDEN)
    + piece('acme-ver-plate', ACME, GROUND - 268, `<rect x="-54" y="-14" width="108" height="24" rx="12" fill="#0f172a" stroke="${C.line}"/>${words(0, 3, 'Yokohama', 12, C.light, 'id="acme-ver"')}`, HIDDEN)
    + piece('acme-tag', ACME + 80, GROUND - 180, `<line x1="0" y1="0" x2="0" y2="26" stroke="${C.dim}" stroke-width="1.5"/><rect x="-42" y="26" width="84" height="26" rx="6" fill="${C.green}"/>${words(0, 44, 'instance', 13, C.ink)}`, 'data-r="-70" data-o="0"')
    + piece('acme-hole', ACME + 8, GROUND - 22, `<circle r="13" fill="${C.red}"/><path d="M-6 -6 l12 12 M6 -6 l-12 12" stroke="#fff" stroke-width="3"/>${words(0, -18, 'broken lock', 10, C.red)}`, HIDDEN)
    + piece('acme-patch', ACME + 8, GROUND - 22, `<rect x="-9" y="-6" width="18" height="16" rx="3" fill="${C.green}"/><path d="M-6 -6 v-5 a6 6 0 0 1 12 0 v5" stroke="${C.green}" stroke-width="3" fill="none"/>${words(0, -18, 'new lock', 10, C.green)}`, TINY);
  const globexWindows = `${windowPane(-48, -110)}${windowPane(22, -110)}${windowPane(-48, -62, 22, 24)}`;
  const globex = piece('globex', GLOBEX, GROUND, villa('globex', 130, 140, '#0f766e', 'GLOBEX', globexWindows), TINY)
    + piece('globex-lights', GLOBEX, GROUND, `${windowLit(-48, -110)}${windowLit(22, -110)}${windowLit(-48, -62, 22, 24)}`, HIDDEN)
    + piece('globex-ver-plate', GLOBEX, GROUND - 222, `<rect x="-50" y="-14" width="100" height="24" rx="12" fill="#0f172a" stroke="${C.line}"/>${words(0, 3, 'Xanadu', 12, C.light)}`, HIDDEN)
    + piece('globex-grey', GLOBEX, GROUND, `<polygon points="-80,-140 0,-190 80,-140 80,0 -80,0" fill="#0b1022" opacity=".6"/>`, HIDDEN)
    + piece('globex-hole', GLOBEX + 8, GROUND - 22, `<circle r="13" fill="${C.red}"/><path d="M-6 -6 l12 12 M6 -6 l-12 12" stroke="#fff" stroke-width="3"/>${words(0, -18, 'broken lock', 10, C.red)}`, HIDDEN)
    + piece('globex-nofix', GLOBEX, GROUND - 120, `<line x1="-30" y1="-30" x2="-30" y2="0" stroke="${C.dim}"/><line x1="30" y1="-30" x2="30" y2="0" stroke="${C.dim}"/><rect x="-74" y="0" width="148" height="34" rx="6" fill="${C.red}"/>${words(0, 22, 'no more repairs', 14, '#fff')}`, 'data-r="-14" data-o="0"');
  const house = piece('house', HOUSE, GROUND, villa('house', 80, 64, '#9a3412', '', windowPane(-30, -50, 18, 18)) + words(0, 18, 'YOU', 11, C.dim), TINY)
    + piece('house-lights', HOUSE, GROUND, windowLit(-30, -50, 18, 18), HIDDEN)
    + piece('house-free', HOUSE + 66, GROUND - 120, `<polygon points="${Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 26 : 36, a = i * Math.PI / 8; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ')}" fill="${C.amber}"/>${words(0, 5, 'FREE', 14, C.ink)}`, TINY)
    + plate('acme-sign', ACME, 230, 'acme-url', GROUND - 300)
    + plate('globex-sign', GLOBEX + 30, 230, 'globex-url', GROUND - 252)
    + plate('house-sign', HOUSE + 10, 222, 'house-url', GROUND - 135)
    + ['copy-acme', 'copy-globex', 'copy-house'].map(id => piece(id, HQ - 150, GROUND - 130, blueprintRoll, HIDDEN)).join('')
    + piece('truck', 2640, GROUND, truck('truck', 'Zurich kit'))
    + piece('crew', -400, GROUND, worker("builder's repairs"), 'data-s="1.3"')
    + piece('b6-cal', GLOBEX + 160, GROUND - 270, `<rect x="-70" y="-56" width="140" height="112" rx="12" fill="#f8fafc"/><rect x="-70" y="-56" width="140" height="28" rx="12" fill="#1e3a8a"/><rect x="-70" y="-38" width="140" height="10" fill="#1e3a8a"/>
      ${words(0, -37, 'RENOVATION DAY', 11, '#fff')}${Array.from({ length: 14 }, (_, i) => `<rect x="${-56 + (i % 7) * 17}" y="${-16 + Math.floor(i / 7) * 22}" width="11" height="11" rx="2" fill="#cbd5e1"/>`).join('')}
      <circle id="b6-circle" cx="${-56 + 4 * 17 + 5.5}" cy="11.5" r="13" fill="none" stroke="${C.red}" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>${words(0, 46, 'planned by the builder', 10, C.ink)}`, TINY);

  // inside Acme's big window (scene 3): drawn tiny, the camera flies in to see it
  const IN = { x: ACME - 40, y: GROUND - 150 };   // the window's top-left corner, 80 × 48
  const furniture = `<rect x="${IN.x + 5}" y="${IN.y + 29}" width="18" height="5" rx="1.5" fill="#1d4ed8"/><rect id="in-rule0" x="${IN.x + 5}" y="${IN.y + 33}" width="18" height="7" rx="1.5" fill="#2563eb"/>
      <rect x="${IN.x + 27.6}" y="${IN.y + 22}" width=".8" height="18" fill="#94a3b8"/><path id="in-rule1" d="M${IN.x + 24} ${IN.y + 23} h8 l-2 -5 h-4z" fill="#2563eb"/>
      <rect id="in-rule2" x="${IN.x + 32}" y="${IN.y + 20}" width="6" height="20" rx="1" fill="#2563eb"/><path d="M${IN.x + 32} ${IN.y + 27} h6 M${IN.x + 32} ${IN.y + 33} h6" stroke="#bfdbfe" stroke-width=".5"/>`;
  const gadgets = [0, 1, 2].map(i => piece('in-r' + i, IN.x + 50 + i * 10, IN.y + 34, `<rect id="in-r${i}-body" x="-3.5" y="-4" width="7" height="8" rx="1" fill="#a8a29e"/><path d="M-3.5 -1 h7" stroke="#fde047" stroke-width="1"/><path d="M0 -4 C0 -10 ${4 - i * 3} -12 ${2 - i * 2} -18" stroke="#ef4444" stroke-width=".6" fill="none"/>`)).join('');
  const inside = piece('acme-inside', 0, 0, `<rect x="${IN.x + 1}" y="${IN.y + 1}" width="78" height="46" fill="#3b2f2a"/><rect x="${IN.x + 1}" y="${IN.y + 40}" width="78" height="7" fill="#57412f"/>
      ${code(ACME, IN.y + 6, 'inside acme.service-now.com', 2.6, '#fde68a', 'text-anchor="middle"')}
      ${words(IN.x + 21, IN.y + 12, 'rules · picked from menus', 2.2, '#bfdbfe')}${words(IN.x + 60, IN.y + 12, 'scripts · wired by hand', 2.2, '#fecaca')}
      ${furniture}<line x1="${ACME + 2}" y1="${IN.y + 9}" x2="${ACME + 2}" y2="${IN.y + 40}" stroke="#78716c" stroke-width=".3" stroke-dasharray="1 1"/>${gadgets}`, HIDDEN)
    + piece('in-tint', 0, 0, `<rect x="${IN.x + 1}" y="${IN.y + 1}" width="78" height="46" fill="${C.purple}"/>`, HIDDEN)
    + piece('in-sweep', IN.x - 6, 0, `<rect x="-3" y="${IN.y + 1}" width="6" height="46" fill="${C.green}" opacity=".55" filter="url(#glow-small)"/>${words(0, IN.y + 45, 'RENOVATION', 2.2, C.green)}`, HIDDEN);

  // ---- scene 4: the builder's catalogue, one new edition per version ----
  const cover = (name, i) => {
    const roof = ['#b45309', '#0f766e', '#7c3aed', '#334155'][i];
    return `<rect x="-95" y="-250" width="190" height="240" rx="12" fill="#f8fafc"/><rect x="-95" y="-250" width="190" height="40" rx="12" fill="${roof}"/><rect x="-95" y="-222" width="190" height="12" fill="${roof}"/>
      ${words(0, -224, i === 3 ? 'COMING NEXT' : 'NEW EDITION', 11, '#fff')}
      <g transform="translate(0 -80)"><rect x="-50" y="-60" width="100" height="60" fill="${C.wall}"/><polygon points="-62,-60 0,-100 62,-60" fill="${roof}"/><rect x="-10" y="-30" width="20" height="30" fill="${C.wood}"/>
      ${i === 3 ? words(0, -34, '?', 30, '#94a3b8') : `${windowLit(-40, -48, 20, 18)}${windowLit(20, -48, 20, 18)}`}</g>
      ${words(0, -38, name, 24, i === 3 ? '#94a3b8' : C.ink)}`;
  };
  const catalogue = [['Xanadu', 3350], ['Yokohama', 3620], ['Zurich', 3890], ['next…', 4160]].map(([name, x], i) => piece('post-' + i, x, GROUND, cover(name, i), TINY)).join('')
    + piece('b4-twice', 3160, 210, `<rect x="-120" y="-50" width="240" height="100" rx="16" fill="#0f172a" stroke="${C.line}"/>
      ${words(0, -18, 'NEW VERSIONS', 13, C.dim)}<rect x="-90" y="6" width="180" height="8" rx="4" fill="#334155"/>
      ${piece('b4-flag1', -45, 10, `<circle r="11" fill="${C.green}"/>`, TINY)}${piece('b4-flag2', 45, 10, `<circle r="11" fill="${C.green}"/>`, TINY)}${words(0, 40, 'two every year', 12, C.dim)}`, TINY);

  // ---- scenes 5 and 7: the phone ----
  const phone = piece('phone', 5300, 270, `<rect x="-58" y="-104" width="116" height="208" rx="20" fill="#0f172a" stroke="#475569" stroke-width="4"/>
      <rect x="-48" y="-88" width="96" height="176" rx="10" fill="#111a33"/><rect x="-14" y="-98" width="28" height="5" rx="2.5" fill="#334155"/>
      ${piece('ph-update', 0, 0, `${words(0, -30, 'New version', 10, C.text)}${words(0, -16, 'installing…', 8, C.dim)}
        <line x1="-34" y1="4" x2="34" y2="4" stroke="#334155" stroke-width="7" stroke-linecap="round"/>
        <line id="ph-bar" x1="-34" y1="4" x2="34" y2="4" stroke="${C.green}" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`)}
      ${piece('ph-app', 0, 0, `<rect x="-20" y="-40" width="40" height="40" rx="10" fill="${C.amber}"/>${words(0, -14, 'app', 11, C.ink)}${words(0, 16, 'old app', 9, C.dim)}`, HIDDEN)}
      ${piece('ph-crash', 0, 48, `<rect x="-44" y="-14" width="88" height="28" rx="8" fill="${C.red}"/>${words(0, 4, 'stopped working', 9, '#fff')}`, TINY)}`);

  // ---- scene 7: after the renovation, one socket is somewhere else ----
  const SOCKETS = [5900, 6100, 6300, 6500];
  const room = piece('machine', 6200, GROUND, `<rect x="-460" y="-250" width="920" height="250" rx="10" fill="${C.wall}"/><rect x="-460" y="-16" width="920" height="16" fill="${C.wall2}"/>
      <rect x="-110" y="-238" width="220" height="28" rx="14" fill="#14532d"/>${words(0, -219, 'renovated: Zurich', 14, '#bbf7d0')}
      ${words(-150, -175, 'your lamps = your scripts', 14, '#78716c')}`)
    + SOCKETS.map((x, i) => piece('lev-' + i, x, GROUND - 60, socket)).join('')
    + piece('lev-2-ghost', SOCKETS[2], GROUND - 60, `<rect x="-16" y="-16" width="32" height="32" rx="6" fill="none" stroke="#a8a29e" stroke-dasharray="4 3" stroke-width="2"/>${words(0, 34, 'socket was here', 11, '#78716c')}`, HIDDEN)
    + SOCKETS.map((x, i) => piece('plug-' + i, x, GROUND - 58, `${plug}<path d="M0 6 C0 40 -50 30 -60 52" stroke="#1f2937" stroke-width="3" fill="none"/>`)).join('')
    + SOCKETS.map((x, i) => piece('fr-glow-' + i, x - 60, GROUND, lampLight, HIDDEN) + piece('fr-' + i, x - 60, GROUND, homemadeLamp())).join('')
    + [0, 1, 3].map(i => piece('fr-ok-' + i, SOCKETS[i] - 60, GROUND - 130, check(15), TINY)).join('')
    + piece('fr-x', SOCKETS[2] - 60, GROUND - 130, cross(16), TINY)
    + piece('fr-spark', SOCKETS[2], GROUND - 60, Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<line x1="${Math.cos(a) * 12}" y1="${Math.sin(a) * 12}" x2="${Math.cos(a) * 26}" y2="${Math.sin(a) * 26}" stroke="${C.amber}" stroke-width="3" stroke-linecap="round"/>`; }).join(''), TINY);

  // ---- scene 8: the builder's own wardrobes, one painted by the family ----
  const SN = [7000, 7260, 7520];
  const wardrobe = (color, tag) => `<ellipse cx="0" cy="1" rx="46" ry="5" fill="#000" opacity=".25"/><rect x="-42" y="-150" width="84" height="150" rx="6" fill="${color}"/>
      <line x1="0" y1="-146" x2="0" y2="-4" stroke="#00000033" stroke-width="2"/><circle cx="-6" cy="-75" r="3" fill="#00000055"/><circle cx="6" cy="-75" r="3" fill="#00000055"/>
      <rect x="-30" y="-140" width="60" height="16" rx="4" fill="#fff" opacity=".9"/>${words(0, -128, tag, 10, C.ink)}`;
  const fittings = piece('sn-shelf', 7260, GROUND, `<rect x="-400" y="-260" width="800" height="260" rx="10" fill="${C.wall}"/><rect x="-400" y="-16" width="800" height="16" fill="${C.wall2}"/>${words(0, -232, 'fittings that come with the villa', 15, '#78716c')}`)
    + SN.map((x, i) => piece('sn-' + i, x, GROUND, wardrobe('#94a3b8', 'BUILDER'))).join('')
    + piece('sn-paint', SN[1], GROUND, `<path d="M-42 -120 q20 -14 40 -4 q22 -10 44 4 v120 h-84z" fill="${C.amber}" opacity=".92"/>`, HIDDEN)
    + piece('sn-edited', SN[1], GROUND - 190, `<rect x="-62" y="-14" width="124" height="26" rx="13" fill="${C.amber}"/>${words(0, 4, 'painted by you', 12, C.ink)}`, TINY)
    + SN.map((x, i) => piece('new-' + i, i === 1 ? x + 120 : x, -200, wardrobe('#7dd3fc', 'NEW'))).join('')
    + piece('glass', SN[1], -260, `<path d="M-60 -140 L60 -20 M60 -140 L-60 -20" stroke="#facc15" stroke-width="16"/><path d="M-60 -140 L60 -20 M60 -140 L-60 -20" stroke="#111" stroke-width="16" stroke-dasharray="12 12"/>`)
    + piece('skipped', SN[1], GROUND - 80, `<rect x="-66" y="-20" width="132" height="40" rx="6" fill="#fff" stroke="${C.red}" stroke-width="5"/>${words(0, 9, 'SKIPPED', 24, C.red)}`, 'data-s="0" data-o="0" data-r="-10"')
    + piece('new-fix', SN[1] + 120, GROUND - 175, `<rect x="-66" y="-13" width="132" height="24" rx="12" fill="${C.green}"/>${words(0, 4, 'has the new fixes', 11, '#052e16')}`, TINY);

  // ---- scene 9: one switch checked, then 500 ----
  const ROWS = 20, COLS = 25, FIELD = { x: 8300, y: -340 };
  const tinySwitch = `<rect x="-12" y="-30" width="24" height="28" rx="4" fill="#f8fafc"/><rect x="-4" y="-24" width="8" height="14" rx="2" fill="#cbd5e1"/>`;
  const MIDDLE = { col: 12, row: 18 };
  const field = Array.from({ length: ROWS }, (_, row) => piece('row-' + row, 0, 0,
      Array.from({ length: COLS }, (_, col) => (row === MIDDLE.row && col === MIDDLE.col) ? '' :
        `<g transform="translate(${FIELD.x + col * 40} ${FIELD.y + row * 40 + 2})">${tinySwitch}</g>`).join(''), HIDDEN)).join('')
    + piece('broken', 0, 0, Array.from({ length: 38 }, () => { const col = Math.floor(random() * COLS), row = Math.floor(random() * (ROWS - 1)); return `<circle cx="${FIELD.x + col * 40}" cy="${FIELD.y + row * 40 - 14}" r="13" fill="${C.red}" opacity=".85"/>`; }).join(''), HIDDEN)
    + piece('one', FIELD.x + MIDDLE.col * 40, FIELD.y + MIDDLE.row * 40 + 2, tinySwitch)
    + piece('inspector', FIELD.x + MIDDLE.col * 40 + 34, FIELD.y + MIDDLE.row * 40 + 2, worker(), 'data-s=".7"')
    + piece('one-ok', FIELD.x + MIDDLE.col * 40, FIELD.y + MIDDLE.row * 40 - 46, check(9), TINY);

  // ---- scene 10: rules built from menus hold; the homemade lamp wobbles ----
  const menus = piece('br-0', 9700, 380, brick(170, 'Category'), HIDDEN) + piece('br-1', 10400, -120, brick(110, 'is'), HIDDEN) + piece('br-2', 11000, 380, brick(170, 'Hardware'), HIDDEN)
    + piece('br-glow', 10400, 380, `<rect x="-252" y="-36" width="504" height="72" rx="18" fill="none" stroke="${C.green}" stroke-width="4" filter="url(#glow)"/>`, HIDDEN)
    + piece('br-ok', 10400, 315, check(14), TINY)
    + piece('truck2', 9800, GROUND, truck('truck2', 'Zurich kit'))
    + piece('wob', 10760, GROUND, homemadeLamp(), 'data-s="1.2"')
    + piece('seal', 10170, 250, `<circle r="46" fill="${C.blue}" stroke="#bfdbfe" stroke-width="4" stroke-dasharray="5 4"/>${words(0, -6, 'BUILT &', 12, '#fff')}${words(0, 10, 'TESTED', 15, '#fff')}${words(0, 25, 'by ServiceNow', 8, '#dbeafe')}`, 'data-s="0" data-o="0" data-r="-12"')
    + piece('bugpage', 11150, 330, `<rect x="-90" y="-80" width="180" height="160" rx="12" fill="${C.paper}"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="-70" y="${-58 + i * 22}" width="${[120, 90, 130, 70, 110, 95][i]}" height="7" rx="3.5" fill="#9aa3c7"/>`).join('')}`)
    + piece('bug', 11180, 335, `<ellipse rx="9" ry="12" fill="${C.red}"/><circle cy="-13" r="5" fill="#7f1d1d"/>${[-1, 1].map(s => `<path d="M${s * 8} -4 l${s * 8} -4 M${s * 8} 3 l${s * 9} 0 M${s * 8} 9 l${s * 7} 5" stroke="#7f1d1d" stroke-width="2"/>`).join('')}`)
    + piece('splat', 11180, 335, `<path d="M-16 0 q4 -16 16 -12 q14 -6 14 8 q8 10 -6 16 q-8 10 -18 2 q-14 0 -6 -14z" fill="${C.red}" opacity=".5"/>`, TINY)
    + piece('mag2', 11330, 240, magnifier(30))
    + piece('debug-def', 11150, 460, `<rect x="-140" y="-18" width="280" height="36" rx="18" fill="#0f172a" stroke="${C.green}"/>${words(0, 6, 'debug = find and fix mistakes', 15, C.green)}`, TINY);

  // ---- scene 11: hand wiring piles up; and the builder now offers what you once wired yourself ----
  const cable = (i, n) => { const x = (i - (n - 1) / 2) * (n > 20 ? 7 : 26); return `<path d="M0 -6 C ${(x * .3).toFixed(1)} -60 ${x.toFixed(1)} ${-90 - (i * 37) % 70} ${(x * 1.4).toFixed(1)} ${-150 - (i * 53) % 90}" stroke="${['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#e2e8f0'][i % 6]}" stroke-width="${n > 20 ? 2.5 : 4}" fill="none"/>`; };
  const strip = `<rect x="-90" y="-14" width="180" height="20" rx="6" fill="#f8fafc"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${-70 + i * 28}" cy="-4" r="4" fill="#475569"/>`).join('')}`;
  const piles = piece('pg-1', 11800, GROUND, strip + cable(0, 1))
    + piece('pg-10', 11800, GROUND, strip + Array.from({ length: 10 }, (_, i) => cable(i, 10)).join(''), HIDDEN)
    + piece('pg-100', 11800, GROUND, `<g transform="scale(1.6)">${strip}${Array.from({ length: 100 }, (_, i) => cable(i, 100)).join('')}</g>`, HIDDEN)
    + piece('old-r', 12300, GROUND - 60, `<rect x="-26" y="-22" width="52" height="44" rx="6" fill="#a8a29e"/><path d="M-26 -6 h52 M-10 -22 v44" stroke="#fde047" stroke-width="5" opacity=".85"/><circle cx="0" cy="2" r="9" fill="#e7e5e4" stroke="#57534e" stroke-width="2"/>
      <rect x="-20" y="-52" width="40" height="22" rx="2" fill="#fde047" transform="rotate(-6)"/>${words(-2, -36, '2019', 11, C.ink, 'transform="rotate(-6)"')}${words(0, 40, 'homemade doorbell', 11, C.dim)}`, 'data-s="1.3"')
    + piece('opt', 12600, 330, `${brick(230, 'Doorbell', C.green)}${words(0, 46, 'now a menu option', 13, C.green)}`, TINY)
    + piece('chair', 12830, GROUND, `<path d="M-46 0 v-50 h92 v50z" fill="#c08457"/><path d="M-46 -50 l-12 -16 M46 -50 l12 -16" stroke="#a16207" stroke-width="6"/>${words(0, -20, 'old stuff', 12, '#3f2a14')}`, HIDDEN)
    + piece('shades', 12720, 300, check(13), TINY);

  // ---- scene 12: the advice, 1 then 2 then 3 ----
  const card = (id, x, n, title, color, inner) => piece(id, x, 330, `<rect x="-115" y="-110" width="230" height="230" rx="22" fill="#0f172a" stroke="${color}" stroke-width="3"/>
      <circle cx="-82" cy="-78" r="18" fill="${color}"/>${words(-82, -71, n, 18, C.ink)}${words(18, -70, title, 22, color)}${inner}`, TINY);
  const flowBox = (id, x, y) => piece(id, x, y, `<rect x="-26" y="-15" width="52" height="30" rx="7" fill="#1e3a8a" stroke="${C.sky}" stroke-width="2"/>`, TINY);
  const toolbox = `<rect x="-34" y="-30" width="68" height="34" rx="5" fill="#dc2626"/><rect x="-14" y="-40" width="28" height="12" rx="4" fill="none" stroke="#7f1d1d" stroke-width="4"/><path d="M-34 -18 h68" stroke="#7f1d1d" stroke-width="2"/>
      <path d="M10 -44 l18 -24" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/><circle cx="31" cy="-71" r="7" fill="none" stroke="#cbd5e1" stroke-width="4"/>`;
  const advice = card('adv-0', 13150, '1', 'No code', C.green, [0, 1, 2].map(i => piece('adv-0-c' + i, 0, -150, `<rect x="-80" y="-14" width="160" height="28" rx="7" fill="#f8fafc"/>${code(-68, 5, ['Category', 'is', 'Hardware'][i], 13, C.ink)}<path d="M62 -3 l5 5 l5 -5" stroke="${C.dim}" stroke-width="2" fill="none"/>`, HIDDEN)).join(''))
    + card('adv-1', 13420, '2', 'Low code', C.sky, flowBox('adv-1-b0', -60, 0) + flowBox('adv-1-b1', 30, -30) + flowBox('adv-1-b2', 30, 40)
      + `<path id="adv-1-l0" d="M-34 0 C-10 0 -10 -30 4 -30" stroke="${C.sky}" stroke-width="3" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
         <path id="adv-1-l1" d="M-34 0 C-10 0 -10 40 4 40" stroke="${C.sky}" stroke-width="3" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>${words(0, 92, 'Flow Designer', 13, C.dim)}`)
    + card('adv-2', 13690, '3', 'Code', C.amber, piece('adv-2-r', -26, 50, toolbox)
      + piece('adv-2-lock', 52, 10, `<rect x="-20" y="-6" width="40" height="32" rx="6" fill="${C.amber}"/>${piece('adv-2-shackle', 12, -6, `<path d="M-24 0 v-14 a12 12 0 0 1 24 0 v14" stroke="${C.amber}" stroke-width="6" fill="none"/>`)}`)
      + words(0, 100, 'only when 1 and 2 can’t', 12, C.dim));

  // ---- scene 13: the laptop the camera dives into ----
  const laptop = piece('laptop', 14600, 330, `<rect x="-130" y="-92" width="260" height="164" rx="12" fill="#1f2937" stroke="#475569" stroke-width="3"/>
      <rect x="-118" y="-80" width="236" height="140" rx="4" fill="#f4f5f8"/><rect x="-118" y="-80" width="236" height="16" fill="#e2e8f0"/>
      <rect x="-60" y="-77" width="120" height="10" rx="5" fill="#fff"/>${code(0, -69.5, 'acme.service-now.com', 6.5, '#334155', 'text-anchor="middle"')}
      ${[0, 1, 2, 3].map(i => `<rect x="-104" y="${-52 + i * 22}" width="${[150, 110, 170, 90][i]}" height="10" rx="3" fill="#cbd5e1"/>`).join('')}
      <path d="M-170 72 h340 l-16 18 h-308z" fill="#334155"/>`);

  const ground = `<rect x="-3000" y="${GROUND}" width="22000" height="1400" fill="#14261c"/><rect x="-3000" y="${GROUND}" width="22000" height="3" fill="#2f5d3a"/>
      <rect x="900" y="${GROUND + 10}" width="1700" height="18" rx="4" fill="#3f3f46"/>${Array.from({ length: 30 }, (_, i) => `<rect x="${920 + i * 56}" y="${GROUND + 17}" width="28" height="3" fill="#a1a1aa"/>`).join('')}`;
  return ground + office + acme + inside + globex + house + catalogue + phone + room + fittings + field + menus + piles + advice + laptop;
};

// The far layer: stars and distant hills with houses that slide slowly with the camera (parallax).
window.drawTheFarLayer = function drawTheFarLayer() {
  let seed = 3;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 140 }, () => `<circle cx="${(random() * 1920).toFixed(0)}" cy="${(random() * 360).toFixed(0)}" r="${(random() * 1.3 + .3).toFixed(1)}" fill="#fff" opacity="${(random() * .5 + .15).toFixed(2)}"/>`).join('');
  const hills = `<path d="M0 470 Q240 380 480 440 T960 430 T1440 440 T1920 430 V540 H0z" fill="#101c2e"/>`;
  const roofs = Array.from({ length: 30 }, (_, i) => { const x = i * 64 + random() * 20, y = 432 + random() * 18; return `<rect x="${x.toFixed(0)}" y="${(y - 14).toFixed(0)}" width="22" height="14" fill="#15233a"/><polygon points="${(x - 3).toFixed(0)},${(y - 14).toFixed(0)} ${(x + 11).toFixed(0)},${(y - 24).toFixed(0)} ${(x + 25).toFixed(0)},${(y - 14).toFixed(0)}" fill="#15233a"/>`; }).join('');
  return stars + hills + roofs;
};
