// The director's monitor (?director before the #): frame a story's shots by eye.
//
// When a story plays on the course map (app/learn/story-films/play-a-film.js), this panel lists its shots.
// Pick one and the film jumps there, posed, and holds. "Free camera" then lets you move the
// camera on the real scene: drag to orbit around what it looks at, Shift+drag to pan, the wheel
// to dolly in and out, Alt+wheel to change the lens. The readout is the shot in plot units,
// ready to paste into the shot list in app/learn/story-films/film-scripts.js.
//
// Over the picture: thirds lines (put eyes and subjects on them), and the caption zones (the big
// shout at the top, the subtitle and program at the bottom) so nothing important hides behind
// words. window.__director gives the same controls to scripts (the contact sheet).
//
// Nothing here loads for visitors: ../start-the-app.js imports it only with ?director.

import { make } from '../shared/page-pieces.js';

let api = null;
let panel = null;
let overlay = null;
let pad = null;

const fmt = (s) => `cam: { pos: [${s.pos.join(', ')}], look: [${s.look.join(', ')}], fov: ${s.fov} }`;

export function installDirector() {
  addStyle();
  globalThis.__kvDirector = { attach, detach };
  globalThis.__director = {
    get api() {
      return api;
    },
    goto: (i, f) => api?.goto(i, f),
    shot: () => api?.plotShot(),
    frame: (s) => api?.frame(s),
  };
}

function attach(film) {
  api = film;
  const readout = make('textarea', { rows: 3, readonly: true, spellcheck: false });
  const frac = make('input', { type: 'range', min: 0, max: 1, step: 0.05, value: 0.5 });
  const free = make('input', { type: 'checkbox' });
  const show = (s = api.plotShot()) => (readout.value = fmt(s));
  const list = make('ol', {}, film.shots.map((s, i) => make('li', {},
    make('button', { type: 'button', title: s.why || s.size, onclick: async () => {
      free.checked = false;
      setFree(false);
      await api.goto(i, Number(frac.value));
      show();
    } }, `${i + 1}. ${s.id}`, make('small', {}, ` ${s.size}`)))));
  panel = make('aside', { class: 'dir-panel', 'data-devtools': '' },
    make('b', {}, 'Director'),
    list,
    make('label', {}, 'into the shot ', frac),
    make('label', {}, free, ' free camera'),
    readout,
    make('div', {},
      make('button', { type: 'button', onclick: () => navigator.clipboard?.writeText(readout.value) }, 'Copy'),
      make('button', { type: 'button', onclick: () => (setFree(false), (free.checked = false), api.resume()) }, 'Play on')));
  document.body.append(panel);

  // Thirds and caption zones over the film.
  overlay = make('div', { class: 'dir-over', 'data-devtools': '', 'aria-hidden': 'true' },
    make('i', { class: 'v', style: 'left:33.33%' }), make('i', { class: 'v', style: 'left:66.67%' }),
    make('i', { class: 'h', style: 'top:33.33%' }), make('i', { class: 'h', style: 'top:66.67%' }));
  film.root.append(overlay);
  const zones = () => {
    overlay.querySelectorAll('.z').forEach((z) => z.remove());
    const r0 = film.root.getBoundingClientRect();
    for (const sel of ['.jst-big', '.jst-foot']) {
      const r = film.root.querySelector(sel)?.getBoundingClientRect();
      if (!r?.width) continue;
      overlay.append(make('b', { class: 'z', style: `left:${r.left - r0.left}px;top:${r.top - r0.top}px;width:${r.width}px;height:${r.height}px` }));
    }
  };
  const zoneTimer = setInterval(zones, 500);

  // Free camera: orbit, pan, dolly, lens.
  pad = make('div', { class: 'dir-pad', 'data-devtools': '' });
  film.root.append(pad);
  let drag = null;
  function setFree(on) {
    pad.classList.toggle('on', on);
    if (on) api.pause();
  }
  free.addEventListener('change', () => setFree(free.checked));
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const addv = (a, b) => a.map((v, i) => v + b[i]);
  const r2 = (a) => a.map((v) => Math.round(v * 100) / 100);
  pad.addEventListener('pointerdown', (e) => {
    pad.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, s: api.plotShot(), pan: e.shiftKey };
  });
  pad.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    const { pos, look, fov } = drag.s;
    const off = sub(pos, look);
    const dist = Math.hypot(...off);
    let next;
    if (drag.pan) {
      const yaw = Math.atan2(off[0], off[2]);
      const k = (dist * Math.tan((fov * Math.PI) / 360) * 2) / film.root.clientHeight;
      const move = [-Math.cos(yaw) * dx * k, dy * k, Math.sin(yaw) * dx * k];
      next = { pos: r2(addv(pos, move)), look: r2(addv(look, move)), fov };
    } else {
      const yaw = Math.atan2(off[0], off[2]) - dx * 0.005;
      const pitch = Math.min(1.45, Math.max(-0.2, Math.asin(off[1] / dist) + dy * 0.005));
      const o = [Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist];
      next = { pos: r2(addv(look, o)), look, fov };
    }
    api.frame(next);
    show(next);
  });
  pad.addEventListener('pointerup', () => (drag = null));
  pad.addEventListener('wheel', (e) => {
    e.preventDefault();
    const s = api.plotShot();
    let next;
    if (e.altKey) next = { ...s, fov: Math.round(Math.min(60, Math.max(8, s.fov + Math.sign(e.deltaY))) * 10) / 10 };
    else {
      const k = e.deltaY > 0 ? 1.06 : 1 / 1.06;
      next = { ...s, pos: r2(addv(s.look, sub(s.pos, s.look).map((v) => v * k))) };
    }
    api.frame(next);
    show(next);
  }, { passive: false });

  film.detachTimer = zoneTimer;
}

function detach() {
  if (api?.detachTimer) clearInterval(api.detachTimer);
  panel?.remove();
  overlay?.remove();
  pad?.remove();
  api = panel = overlay = pad = null;
}

function addStyle() {
  if (document.getElementById('dir-style')) return;
  document.head.append(make('style', { id: 'dir-style' }, `
    .dir-panel{position:fixed;left:12px;top:64px;z-index:9999;width:220px;max-height:calc(100vh - 90px);overflow:auto;background:#0d1117ee;color:#e6edf3;font:12px/1.4 ui-monospace,Consolas,monospace;border:1px solid #30363d;border-radius:10px;padding:10px;display:grid;gap:8px}
    .dir-panel ol{margin:0;padding:0;list-style:none;display:grid;gap:2px}
    .dir-panel button{font:inherit;background:#21262d;color:inherit;border:1px solid #30363d;border-radius:6px;padding:4px 8px;cursor:pointer;text-align:left;width:100%}
    .dir-panel button:hover{background:#30363d}
    .dir-panel small{color:#8b949e}
    .dir-panel textarea{width:100%;box-sizing:border-box;background:#010409;color:#7ee787;font:inherit;border:1px solid #30363d;border-radius:6px;resize:vertical}
    .dir-panel div{display:flex;gap:6px}
    .dir-over{position:absolute;inset:0;pointer-events:none;z-index:40}
    .dir-over i{position:absolute;background:#ffffff40}
    .dir-over i.v{top:0;bottom:0;width:1px}
    .dir-over i.h{left:0;right:0;height:1px}
    .dir-over b.z{position:absolute;outline:1px dashed #ffd16680;background:#ffd16612}
    .dir-pad{position:absolute;inset:0;z-index:41;display:none;cursor:grab}
    .dir-pad.on{display:block}
  `));
}
