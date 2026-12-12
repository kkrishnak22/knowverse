// What happens in each beat of the v3 mockup, and when. A cue is [when, piece, change, seconds, ease]:
// `when` is a spoken word ("upgrade", "web address", "fixes#2" for its second time, "+0.3" to wait a bit,
// "end-1" for a second before the voice ends) or a number of seconds. A change moves (x, y), sizes (s),
// turns (r), fades (o), types text (type), deletes it again (untype), counts (count), recolours (fill) or
// draws a line (dash). The piece 'cam' is the camera: x, y is what it looks at, z how close, shake how hard.
// The pictures: beat 1 is the real script editor; beats 2–12 are a villa community (ServiceNow is the
// builder, a villa is an instance, a renovation is an upgrade); beats 13–14 are the real screen again.
// Places in the world are in world.js. Design mockup only.
(function () {
  const GROUND = 440, ACME = 1750, WINDOW = { x: 1750, y: 314 }, IN = { x: 1710, y: 290 };
  const later = (at, d) => (typeof at === 'number' ? at + d : `${at}${d >= 0 ? '+' : ''}${d}`);
  const pop = (at, id, dur = .55, s = 1) => [at, id, { s, o: 1 }, dur, 'pop'];
  const show = (at, id, dur = .4, o = 1) => [at, id, { o }, dur, 'out'];
  const hide = (at, id, dur = .3) => [at, id, { o: 0 }, dur, 'out'];
  const go = (at, id, x, y, dur = .8, ease = 'inout') => [at, id, { x, y }, dur, ease];
  const cam = (at, x, y, z, dur = 1.2, ease = 'inout') => [at, 'cam', { x, y, z }, dur, ease];
  const whip = (at, x, y, z, dur = .7) => cam(at, x, y, z, dur, 'whip');
  const cut = (at, x, y, z) => cam(at, x, y, z, 0, 'linear');
  const shake = (at, amount = 7) => [[at, 'cam', { shake: amount }, .04, 'linear'], [later(at, .06), 'cam', { shake: 0 }, .55, 'out']];
  const flash = at => [[at, 'flash', { o: .8 }, .04, 'linear'], [later(at, .06), 'flash', { o: 0 }, .5, 'out']];
  const arc = (at, id, x, y, peakY, dur = 1) => [[at, id, { x }, dur, 'linear'], [at, id, { y: peakY }, dur / 2, 'out'], [later(at, dur / 2), id, { y }, dur / 2, 'in']];
  const type = (at, id, text, dur) => [at, id, { type: text }, dur, 'linear'];
  const bob = (at, id, y, up = 6) => [[at, id, { y: y - up }, .18, 'out'], [later(at, .18), id, { y }, .4, 'drop']];
  const stagger = (at, ids, gap, make) => ids.map((id, i) => make(later(at, i * gap), id, i));
  const scene = (extra, ...cues) => ({ extra, cues: cues.flatMap(c => (Array.isArray(c[0]) ? c.flatMap(d => (Array.isArray(d[0]) ? d : [d])) : [c])) });

  // beat 1: a real Business Rule script, typed fast, then deleted; then the same screen in three releases
  const SCRIPT = ['(function executeRule(current, previous) {', "  if (current.category == 'hardware') {", "    current.assignment_group.setDisplayValue('Hardware');",
    '  }', "  gs.addInfoMessage('Sent to the Hardware team');", '})(current, previous);'];
  const TYPING = [[.25, .45], [.72, .4], [1.14, .6], [1.76, .08], [1.86, .5], [2.38, .32]];
  const newLook = (at, n) => [show(at, 'ed-look-' + n, .15), [at, 'editor', { s: .96 }, .08, 'out'], [later(at, .08), 'editor', { s: 1 }, .35, 'pop'],
    [at, 'ed-stamp-' + n, { s: 1, o: 1 }, .3, 'pop'], ...(n < 2 ? [hide(later(at, .55), 'ed-stamp-' + n, .2)] : [])];

  window.SCENES = [
    // 1 · Why avoid scripts? The real editor: a script types itself; "avoid it" deletes it; the screen changes with each release.
    scene(.9,
      cut(0, 480, 270, 1), show(0, 'editor', .35),
      ...SCRIPT.map((line, i) => type(TYPING[i][0], 'ed-l' + i, line, TYPING[i][1])),
      ...SCRIPT.map((line, i) => [`avoid+${((5 - i) * .14).toFixed(2)}`, 'ed-l' + i, { untype: line }, .16, 'linear']),
      pop('why', 'ed-why', .5), hide('first', 'ed-why', .2),
      show('first', 'ed-strip', .3), newLook('first', 0), newLook('servicenow', 1), newLook('over', 2)),

    // 2 · Instance: the builder (ServiceNow) builds each company its own villa from one master plan; each has its own address.
    scene(1,
      hide(0, 'editor', .3), whip(0, 1260, 290, 1.25, .8), show(.5, 'hq-master', .4),
      ['copy', 'copy-acme', { o: 1 }, .1], arc('copy', 'copy-acme', ACME, GROUND - 100, 110, 1.1), cam('copy', 1540, 300, 1, 1.4),
      hide('copy+1.1', 'copy-acme', .15), pop('copy+1.1', 'acme', .6), show('copy+1.5', 'acme-lights', .3),
      ['instance', 'acme-tag', { r: 0, o: 1 }, .8, 'pop'],
      cam('web address', 1760, 230, 1.5, 1), pop('web address', 'acme-sign'), type('acme dot', 'acme-url', 'acme.service-now.com', 1.7),
      ['company called-0.6', 'copy-globex', { o: 1 }, .1], arc('company called-0.6', 'copy-globex', 2050, GROUND - 80, 130, 1),
      hide('company called+0.4', 'copy-globex', .15), pop('company called+0.4', 'globex', .6), show('company called+0.8', 'globex-lights', .3),
      pop('company called+0.4', 'globex-sign'), type('company called+0.6', 'globex-url', 'globex.service-now.com', 1.2),
      cam('company called', 1900, 270, 1.05, 1.2),
      ['even', 'copy-house', { o: 1 }, .1], arc('even', 'copy-house', 2330, GROUND - 40, 80, 1.1), cam('even', 2230, 300, 1.25, 1.3),
      hide('even+1.1', 'copy-house', .15), pop('even+1.1', 'house', .5), show('free-0.1', 'house-lights', .3), ['free', 'house-free', { s: 1, o: 1, r: 18 }, .6, 'pop'],
      pop('developer', 'house-sign'), type('developer', 'house-url', 'dev12345.service-now.com', 1.2),
      cam('end-1.2', 1830, 290, .74, 1.6)),

    // 3 · Why it matters: fly in through Acme's window; the furniture (rules) and hand wiring (scripts) live in there; renovate, they all change.
    scene(.9,
      cam(0, 1750, 300, 1.3, 1),
      cam('everything', WINDOW.x, WINDOW.y, 11.5, 1.7), show('everything+0.7', 'acme-inside', .6),
      stagger('every rule', ['in-rule0', 'in-rule1', 'in-rule2'], .12, (at, id) => [[at, id, { fill: '#60a5fa' }, .2], [later(at, .3), id, { fill: '#2563eb' }, .4]]),
      stagger('every script', ['in-r0', 'in-r1', 'in-r2'], .12, (at, id) => bob(at, id, IN.y + 34, 2.5)),
      [show('instance#2', 'in-tint', .25, .45), shake('instance#2', 6), hide('changes', 'in-tint', .6)],
      stagger('changes#2', ['in-rule0', 'in-rule1', 'in-rule2'], .1, (at, id) => [at, id, { fill: '#7c3aed' }, .5]),
      stagger('changes#2', ['in-r0-body', 'in-r1-body', 'in-r2-body'], .1, (at, id) => [later(at, .2), id, { fill: '#7c3aed' }, .5])),

    // 4 · New versions: back out; the builder's catalogue gets a new edition twice a year, each named after a city.
    scene(1,
      cam(0, 1750, 290, 1.1, 1.4), hide(.5, 'acme-inside', .4),
      pop('change', 'acme-ver-plate'),
      whip('twice', 3200, 290, 1.1, .8), pop('twice+0.3', 'b4-twice'), pop('year', 'b4-flag1', .4), pop('year+0.35', 'b4-flag2', .4),
      cam('version', 3330, 310, 1.15, 1),
      pop('Xanadu', 'post-0', .55), hide('Yokohama', 'b4-twice', .3), cam('Xanadu', 3400, 310, 1.2, .6),
      pop('Yokohama', 'post-1', .55), cam('Yokohama', 3620, 310, 1.2, .6),
      pop('Zurich', 'post-2', .55), cam('Zurich', 3890, 310, 1.2, .6),
      pop('so on', 'post-3', .55), cam('so on', 3755, 300, .9, 1.4)),

    // 5 · Upgrade: the renovation truck brings the Zurich kit; Acme gets its new roof; then a match cut to a phone update.
    scene(1,
      whip(0, 1900, 300, 1.05, .8),
      go('moving', 'truck', 1930, GROUND, 1.6, 'out'),
      arc('new version', 'truck-box', -180, -190, -260, .8), hide('new version+0.8', 'truck-box', .2),
      ['upgrade', 'acme-ver', { text: 'Zurich' }, 0], [['upgrade', 'acme-ver-plate', { s: 1.35 }, .15, 'out'], ['upgrade+0.15', 'acme-ver-plate', { s: 1 }, .5, 'pop']],
      ['upgrade', 'acme-roof', { fill: '#7c3aed' }, .6, 'out'],
      [show('upgrade', 'acme-glow', .15), hide('upgrade+0.4', 'acme-glow', .6)], shake('upgrade', 6),
      cam('phone-0.6', WINDOW.x, WINDOW.y, 6, .6, 'in'), flash('phone'), cut('phone', 5300, 270, 6), cam('phone+0.05', 5300, 270, 1.9, 1, 'expo'),
      ['phone+0.4', 'ph-bar', { dash: 1 }, 2.6, 'inout']),

    // 6 · Why not stay? The builder's repair crew fixes the new villa's lock and walks past the old one; the builder plans the renovation.
    scene(1.2,
      whip(0, 1680, 300, 1.05, .8), go(0, 'truck', 2700, GROUND, 0, 'linear'), go(0, 'crew', 1150, GROUND, 0, 'linear'), pop(.4, 'globex-ver-plate'),
      go('fixes-0.4', 'crew', 1690, GROUND, 2, 'out'), cam('fixes', 1700, 330, 1.25, 1.2),
      show('security', 'acme-hole', .2), shake('security', 4), hide('holes+0.3', 'acme-hole', .2), pop('holes+0.3', 'acme-patch', .5),
      show('newest', 'globex-hole', .3), go('newest', 'crew', 2700, GROUND, 3, 'inout'), cam('newest', 2000, 310, 1.05, 1.4),
      show('too old', 'globex-grey', .6), ['too old+0.4', 'globex-nofix', { r: 0, o: 1 }, .8, 'pop'],
      pop('plans', 'b6-cal'), ['upgrade+0.1', 'b6-circle', { dash: 1 }, .6, 'out'], cam('plans', 2090, 270, 1.05, 1),
      pop('once', 'b6-years'), cam('every script', WINDOW.x, WINDOW.y, 11.5, 1.6), hide('every script', 'b6-years'),
      show('every script+0.8', 'acme-inside', .5), show('goes', 'in-sweep', .2), ['goes', 'in-sweep', { x: IN.x + 86 }, 2.2, 'linear'],
      stagger('goes+0.5', ['in-rule0', 'in-rule1', 'in-rule2'], .25, (at, id) => [at, id, { fill: '#15803d' }, .3]),
      stagger('goes+1.2', ['in-r0-body', 'in-r1-body', 'in-r2-body'], .3, (at, id) => [at, id, { fill: '#16a34a' }, .3])),

    // 7 · A script may break: after the renovation, lamps in the sockets still glow; one socket was moved, its lamp goes dark.
    scene(1,
      whip(0, 6200, 320, .95, 1), hide(.6, 'acme-inside', .3),
      stagger(.6, ['fr-glow-0', 'fr-glow-1', 'fr-glow-2', 'fr-glow-3'], .1, (at, id) => show(at, id, .3)),
      stagger('working', ['fr-ok-0', 'fr-ok-1', 'fr-ok-3'], .15, (at, id) => pop(at, id, .45)),
      go('changed', 'lev-2', 6420, GROUND - 170, .8, 'inout'), show('changed+0.3', 'lev-2-ghost', .4), cam('changed', 6330, 320, 1.25, 1),
      hide('break', 'fr-glow-2', .12), pop('break', 'fr-spark', .3), pop('break+0.2', 'fr-x', .5), shake('break', 10),
      whip('old app', 5300, 270, 1.9, .8), hide('old app', 'ph-update', .2), show('old app+0.2', 'ph-app', .3),
      pop('stops', 'ph-crash', .5), [['stops', 'ph-app', { r: -8 }, .08, 'linear'], ['stops+0.08', 'ph-app', { r: 8 }, .1, 'linear'], ['stops+0.18', 'ph-app', { r: 0 }, .3, 'pop']]),

    // 8 · Edited means skipped: new wardrobes replace the builder's own; the one you painted is taped off, SKIPPED.
    scene(1,
      whip(0, 7260, 300, 1, .9),
      stagger('many', ['sn-0', 'sn-1', 'sn-2'], .15, (at, id) => bob(at, id, GROUND, 10)),
      show('edited', 'sn-paint', .4), pop('edited+0.2', 'sn-edited', .5), cam('edited', 7300, 290, 1.15, 1),
      hide('upgrade', 'sn-0', .3), hide('upgrade', 'sn-2', .3),
      ['upgrade', 'new-0', { y: GROUND }, .8, 'drop'], ['upgrade+0.15', 'new-2', { y: GROUND }, .8, 'drop'],
      ['leaves', 'glass', { y: GROUND }, .6, 'drop'], ['as it is', 'skipped', { s: 1, o: 1 }, .45, 'pop'], shake('as it is', 6),
      ['fixes-0.6', 'new-1', { y: GROUND }, .8, 'drop'], pop('fixes', 'new-fix', .5),
      show('compare', 'split', .35), show('compare+0.5', 'diff-0', .3, .35), go('compare+0.3', 'mag', 250, 172, .8),
      go('new one', 'mag', 700, 172, .9), show('new one+0.4', 'diff-1', .3, .35),
      go('hand', 'mag', 740, 252, .5), show('hand', 'diff-2', .3, .35), pop('decide', 'keep', .5)),

    // 9 · 500 scripts: an electrician checks one switch; pull back to a wall of 500; some broke; testing runs for weeks.
    scene(1.6,
      hide(0, 'split', .35), whip(0, 8790, 350, 2.8, .8),
      pop('check', 'one-ok', .45), pop('every script', 'b9-count', .4), ['every script', 'b9-count-text', { text: '1 script' }, 0],
      cam('500', 8780, 90, .56, 2.4), hide('500', 'inspector', .4), hide('500', 'one-ok', .3),
      ...Array.from({ length: 20 }, (_, row) => show(`500+${(Math.abs(18 - row) * .08).toFixed(2)}`, 'row-' + row, .3)),
      ['500', 'b9-count-text', { count: [1, 500, '# scripts'] }, 2.2, 'expo'],
      show('broke', 'broken', .35), shake('broke', 5),
      pop('weeks', 'b9-weeks', .5), ['weeks', 'b9-week', { count: [1, 6, 'Week #'] }, 1.8, 'inout']),

    // 10 · Menus stay safe: menu bricks snap together; the renovation truck passes; they hold, the homemade lamp wobbles; a bug gets squashed.
    scene(1,
      hide(0, 'b9-count', .3), hide(0, 'b9-weeks', .3), whip(0, 10400, 330, 1.15, .9),
      [go('rules', 'br-0', 10255, 380, .6, 'pop'), show('rules', 'br-0', .2)],
      [['menus-0.3', 'br-1', { y: 380 }, .7, 'drop'], show('menus-0.3', 'br-1', .2)],
      [go('menus', 'br-2', 10545, 380, .6, 'pop'), show('menus', 'br-2', .2)],
      show('safer', 'br-glow', .4), pop('safer', 'br-ok', .5),
      ['tested', 'seal', { s: 1, o: 1 }, .45, 'pop'], shake('tested+0.2', 5),
      go('keep', 'truck2', 11500, GROUND, 3, 'linear'), hide('keep+2.6', 'truck2', .4),
      [['keep+0.6', 'wob', { r: 14 }, .2, 'out'], ['keep+0.8', 'wob', { r: -12 }, .25, 'inout'], ['keep+1.05', 'wob', { r: 10 }, .25, 'inout'], ['keep+1.3', 'wob', { r: 0 }, .4, 'pop']],
      show('docs', 'quote', .5), cam('docs', 10600, 330, 1, 1),
      cam('debug', 11150, 330, 1.35, 1), go('debug', 'mag2', 11190, 330, .9, 'inout'),
      ['find', 'bug', { s: 0 }, .25, 'in'], pop('find', 'splat', .3), pop('find+0.2', 'debug-def', .5),
      cam('upgrade', 10700, 330, .9, 1.4)),

    // 11 · Two more problems: one cable becomes ten, then a hundred; the homemade doorbell goes in the box, the builder offers one now.
    scene(1.2,
      hide(0, 'quote', .3), whip(0, 11800, 360, 1.5, .9),
      pop('big', 'b11-count', .4),
      show('ten', 'pg-10', .3), hide('ten', 'pg-1', .2), ['ten', 'b11-count-text', { count: [1, 10, '# scripts'] }, .6, 'out'], cam('ten', 11800, 340, 1.15, .8), shake('ten', 3),
      show('hundred', 'pg-100', .3), hide('hundred', 'pg-10', .3), ['hundred', 'b11-count-text', { count: [10, 100, '# scripts'] }, .9, 'expo'], cam('hundred', 11800, 290, .85, 1), shake('hundred', 6),
      hide('may not', 'b11-count', .3), cam('may not', 12520, 340, 1.15, 1.3),
      pop('menu option', 'opt', .55), show('today-0.3', 'chair', .3),
      [go('today', 'old-r', 12830, GROUND - 70, 1.2, 'inout'), ['today', 'old-r', { s: .8 }, 1.2, 'inout']], pop('end-0.4', 'shades', .4)),

    // 12 · The advice: 1 No code (menus drop in), 2 Low code (boxes connect), 3 Code last (the toolbox, unlocked only when needed).
    scene(1.2,
      whip(0, 13420, 330, 1.05, .9),
      pop('first', 'adv-0', .55), cam('first', 13200, 330, 1.25, .8),
      stagger('menus', ['adv-0-c0', 'adv-0-c1', 'adv-0-c2'], .15, (at, id, i) => [[at, id, { y: -20 + i * 38, o: 1 }, .5, 'drop']]),
      pop('next', 'adv-1', .55), cam('next', 13420, 330, 1.25, .8),
      stagger('drag', ['adv-1-b0', 'adv-1-b1', 'adv-1-b2'], .15, (at, id) => pop(at, id, .4)),
      ['connect', 'adv-1-l0', { dash: 1 }, .5, 'out'], ['connect+0.2', 'adv-1-l1', { dash: 1 }, .5, 'out'],
      pop('last', 'adv-2', .55), cam('last', 13640, 330, 1.25, .8),
      ['job-0.5', 'adv-2-shackle', { y: -16, r: -20 }, .5, 'pop'],
      cam('end-0.6', 13420, 330, 1.05, 1.2)),

    // 13 · The Condition Builder: leave the comparison, dive into the laptop; the real screen; each menu lights up as it is named, then fills in.
    scene(1,
      whip(0, 14600, 330, 1.3, .9), show(.4, 'real-chip', .4), cam('way', 14600, 312, 4.1, 1.2), show('way+0.9', 'scrim', .45), show('way+1.0', 'browser', .45), hide('incident', 'real-chip', .4),
      show('incident', 'ring-ticket', .25), show('incident', 'tag-ticket', .3), go('incident', 'cur', 150, 70, .7),
      hide('fields', 'ring-ticket', .2), hide('fields', 'tag-ticket', .2), show('fields', 'ring-fields', .25),
      hide('category', 'ring-fields', .2), show('category', 'ring-cat', .25), go('category', 'cur', 220, 150, .5),
      hide('condition', 'ring-cat', .3), ['condition', 'bf-rule', { x: 0, o: 1 }, .6, 'out'],
      show('field', 'ring-m0', .2), hide('check', 'ring-m0', .2), show('check', 'ring-m1', .2), hide('value', 'ring-m1', .2), show('value', 'ring-m2', .2), hide('category#2-0.2', 'ring-m2', .2),
      go('category#2-0.5', 'cur', 410, 190, .45), show('category#2', 'm-0', .2), ...ripple('category#2', 410, 190),
      go('is#4-0.4', 'cur', 530, 190, .35), show('is#4', 'm-1', .2), ...ripple('is#4', 530, 190),
      go('hardware-0.4', 'cur', 650, 190, .35), show('hardware', 'm-2', .2), ...ripple('hardware', 650, 190),
      go('assignment-0.4', 'cur', 410, 262, .4), show('assignment', 'm-3', .2), ...ripple('assignment', 410, 262),
      go('hardware#2-0.4', 'cur', 640, 262, .35), show('hardware#2', 'm-4', .2), ...ripple('hardware#2', 640, 262),
      show('hardware#2+0.5', 'bf-ag-set', .3),
      ['no code', 'nocode', { s: 1, o: 1 }, .5, 'pop'], go('no code', 'cur', 760, 420, .8)),

    // 14 · Your turn: the menus are yours now.
    scene(.4,
      hide(0, 'bf-rule', .3), hide(0, 'cur', .3), hide(0, 'bf-ag-set', .3), show(.2, 'turn', .4)),
  ];

  function ripple(at, x, y) {
    return [go(at, 'rip', x, y, 0, 'linear'), [at, 'rip', { o: 1, s: .3 }, 0, 'linear'], [at, 'rip', { s: 1.4, o: 0 }, .5, 'out']];
  }
})();
