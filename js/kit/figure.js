// Diagrams for notes and lessons, drawn in code (crisp at any size, themed, no image files).
// The labels come from the block, so a Telugish note translates them:
//
//   ```kv-figure
//   name: computer
//   input: You, at the keyboard
//   memory: Memory · the program waits here
//   processor: Processor · one instruction at a time
//   output: Wheels · the action
//   caption: A computer keeps the program in memory and does it one line at a time.
//   ```
//
// Figures: computer, rover (the radio link to Mars), order (same steps, different order).
// Static on purpose: nothing animates on its own (docs/CONTENT.md, nothing autoplays).

import { esc } from '../core/ui.js';

/** `key: value` lines of a block. */
export function parseFigure(src) {
  const out = {};
  for (const line of String(src).split('\n')) {
    const m = line.match(/^\s*([\w-]+)\s*:\s*(.+?)\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

const box = (x, y, w, hgt, cls, title, sub = '') => `
  <g class="fig-box ${cls}">
    <rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="12"/>
    <text class="fig-title" x="${x + w / 2}" y="${y + (sub ? hgt / 2 - 6 : hgt / 2 + 5)}" text-anchor="middle">${esc(title)}</text>
    ${sub ? `<text class="fig-sub" x="${x + w / 2}" y="${y + hgt / 2 + 14}" text-anchor="middle">${esc(sub)}</text>` : ''}
  </g>`;
const arrow = (x1, y1, x2, y2, label = '', dashed = false) => `
  <g class="fig-arrow${dashed ? ' dashed' : ''}">
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#fig-head)"/>
    ${label ? `<text class="fig-sub" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 9}" text-anchor="middle">${esc(label)}</text>` : ''}
  </g>`;
/** "Title · sub" → [title, sub]. */
const split = (s = '') => {
  const [a, ...b] = s.split('·');
  return [a.trim(), b.join('·').trim()];
};

const FIGURES = {
  computer(f) {
    const program = (f.program || 'forward() · forward() · right() · forward()').split('·').map((s) => s.trim());
    const lines = program.map((p, i) => `<text class="fig-code${i === 0 ? ' on' : ''}" x="262" y="${150 + i * 22}">${i === 0 ? '▶ ' : '  '}${esc(p)}</text>`).join('');
    return {
      w: 760, h: 300,
      svg: `
        ${box(20, 110, 160, 80, 'soft', ...split(f.input || 'You · at the keyboard'))}
        ${arrow(184, 150, 236, 150)}
        <g class="fig-box"><rect x="240" y="70" width="220" height="${110 + program.length * 22}" rx="12"/>
          <text class="fig-title" x="350" y="98" text-anchor="middle">${esc(split(f.memory || 'Memory · the program waits here')[0])}</text>
          <text class="fig-sub" x="350" y="118" text-anchor="middle">${esc(split(f.memory || 'Memory · the program waits here')[1])}</text>
          ${lines}
        </g>
        ${arrow(464, 150, 516, 150, f.reads || 'reads')}
        ${box(520, 70, 220, 80, 'accent', ...split(f.processor || 'Processor · one instruction at a time'))}
        ${arrow(630, 154, 630, 196)}
        ${box(540, 200, 180, 70, 'soft', ...split(f.output || 'Output · the action'))}`,
    };
  },
  rover(f) {
    return {
      w: 760, h: 260,
      svg: `
        ${box(20, 80, 190, 90, 'soft', ...split(f.earth || 'Earth · you, at Mission Control'))}
        ${arrow(214, 125, 486, 125, f.signal || 'radio signal · about 20 minutes', true)}
        <text class="fig-sub" x="350" y="152" text-anchor="middle">${esc(f.signalNote || 'no live steering: the program travels as one message')}</text>
        <g class="fig-box accent"><rect x="490" y="40" width="250" height="180" rx="14"/>
          <text class="fig-title" x="615" y="68" text-anchor="middle">${esc(f.rover || 'The rover')}</text>
        </g>
        ${box(510, 84, 210, 52, 'inner', ...split(f.computer || "Rover's computer · runs your program"))}
        ${arrow(615, 138, 615, 158)}
        ${box(510, 160, 210, 44, 'inner', ...split(f.wheels || 'Wheels · forward, left, right'))}`,
    };
  },
  order(f) {
    // Two runs of the same two commands on a tiny grid: the order changes where the rover ends.
    const grid = (ox, oy, path, label, sub) => {
      const cells = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push(`<rect class="fig-cell" x="${ox + c * 44}" y="${oy + r * 44}" width="40" height="40" rx="6"/>`);
      const pts = path.map(([c, r]) => `${ox + c * 44 + 20},${oy + r * 44 + 20}`).join(' ');
      const [ec, er] = path.at(-1);
      return `${cells.join('')}
        <polyline class="fig-path" points="${pts}"/>
        <circle class="fig-start" cx="${ox + path[0][0] * 44 + 20}" cy="${oy + path[0][1] * 44 + 20}" r="7"/>
        <circle class="fig-end" cx="${ox + ec * 44 + 20}" cy="${oy + er * 44 + 20}" r="9"/>
        <text class="fig-title" x="${ox + 64}" y="${oy + 160}" text-anchor="middle">${esc(label)}</text>
        <text class="fig-sub" x="${ox + 64}" y="${oy + 180}" text-anchor="middle">${esc(sub)}</text>`;
    };
    return {
      w: 760, h: 240,
      svg: `
        ${grid(90, 20, [[0, 2], [0, 1], [1, 1]], f.first || 'forward() then right()', f.firstSub || 'ends up here')}
        <text class="fig-title vs" x="380" y="95" text-anchor="middle">${esc(f.vs || 'vs')}</text>
        ${grid(540, 20, [[0, 2], [1, 2], [1, 1]], f.second || 'right() then forward()', f.secondSub || 'ends up somewhere else')}`,
    };
  },
};

export function mountFigure(el, src) {
  const f = parseFigure(src);
  const draw = FIGURES[f.name];
  if (!draw) {
    el.textContent = `Unknown figure “${f.name || ''}”.`;
    return () => {};
  }
  const { w, h: height, svg } = draw(f);
  const title = f.caption || f.name;
  el.classList.add('kv-figure');
  // Every piece of note text above went through esc(); the rest is numbers this file computed.
  el.innerHTML = `
    <figure>
      <svg viewBox="0 0 ${w} ${height}" role="img" aria-label="${esc(title)}">
        <defs><marker id="fig-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>
        ${svg}
      </svg>
      ${f.caption ? `<figcaption>${esc(f.caption)}</figcaption>` : ''}
    </figure>`;
  return () => el.replaceChildren();
}
