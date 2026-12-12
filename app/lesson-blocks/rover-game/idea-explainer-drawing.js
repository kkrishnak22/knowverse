// Shapes and colours for Explain's teaching stage (idea-explainer.js): the stage size, eases, the
// palette, SVG pieces, instruction cards, the little rover, and waiting for a tap.

export const NS = 'http://www.w3.org/2000/svg';
export const W = 960;
export const H = 540;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const out = (t) => 1 - Math.pow(1 - t, 3);
export const back = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); // a small overshoot
export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const C = { ink: '#f4f6fb', dim: '#9aa3ba', card: '#161b2a', line: '#2f3750', orange: '#ff8a4c', cyan: '#7fd8ff', green: '#3ddc97', yellow: '#ffc94d', red: '#ff6b6b' };
export const MONO = 'ui-monospace, Consolas, monospace';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** An SVG element with attributes and children. */
export function S(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  el.append(...kids.flat().filter((k) => k != null && k !== false));
  return el;
}
export const T = (x, y, text, attrs = {}) => S('text', { x, y, fill: C.ink, 'font-size': 22, 'font-family': SANS, 'font-weight': 600, ...attrs }, String(text));
// Big words over a live 3D scene: a dark outline keeps them readable on any background.
export const BIG = { stroke: 'rgba(6,8,14,0.85)', 'stroke-width': 7, 'paint-order': 'stroke', 'stroke-linejoin': 'round' };
export const at = (el, x, y, extra = '') => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${extra}`);
export const op = (el, v) => el.setAttribute('opacity', clamp01(v).toFixed(3));

/** An instruction card: a numbered rounded box with a label. */
export function card(label, n, { w = 270, mono = false, color = C.line } = {}) {
  const box = S('rect', { x: 0, y: 0, width: w, height: 60, rx: 14, fill: C.card, stroke: color, 'stroke-width': 2 });
  const num = n == null ? null : S('g', {}, S('circle', { cx: 30, cy: 30, r: 15, fill: 'rgba(255,138,76,0.16)', stroke: C.orange, 'stroke-width': 1.5 }), T(30, 37, n, { 'text-anchor': 'middle', 'font-size': 16, fill: '#ffd2b8' }));
  const text = T(n == null ? 20 : 56, 38, label, { 'font-size': mono ? 22 : 20, 'font-family': mono ? MONO : SANS });
  const g = S('g', {}, box, num, text);
  g.box = box;
  g.text = text;
  return g;
}

/** A small flat rover, only for mission 4's inset (the other missions use the real 3D rover). */
export function rover(scale = 1) {
  const wheel = (x) => S('circle', { cx: x, cy: 34, r: 13, fill: '#20242f', stroke: '#596179', 'stroke-width': 3 });
  return S('g', {},
    S('g', { transform: `scale(${scale})` },
      S('rect', { x: -10, y: -64, width: 8, height: 40, rx: 3, fill: '#9aa3ba' }),
      S('rect', { x: -26, y: -84, width: 40, height: 24, rx: 7, fill: '#d6dbe8' }),
      S('circle', { cx: 2, cy: -72, r: 7, fill: C.cyan }),
      S('rect', { x: -62, y: -26, width: 124, height: 46, rx: 12, fill: '#e8ecf5', stroke: '#9aa3ba', 'stroke-width': 2 }),
      S('rect', { x: -48, y: -16, width: 60, height: 14, rx: 4, fill: '#3b4462' }),
      wheel(-44), wheel(0), wheel(44)));
}

/** Wait for a tap on one of the options in the box; whenTapped(button, option, done) decides what happens. */
export function waitForATap(box, until, options, whenTapped) {
  return until((done) => {
    const onClick = (e) => {
      const b = e.target.closest('.kvx-idea-option');
      if (b && !b.disabled) whenTapped(b, options.find((o) => o.id === b.dataset.id), done);
    };
    box.addEventListener('click', onClick);
    return () => box.removeEventListener('click', onClick);
  });
}
