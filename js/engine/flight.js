// Flights: a copy of an element glides from where something was picked to where it lands, so
// the viewer sees what moved where (a command flying into the program, a line into the editor).
//
// It is a FLIP-style move: measure both ends, put a clone on top, animate transform and opacity
// only, on the shared frame loop. A flight can always be cut short: finishAll() lands every
// flight in progress at once (call it before the screen changes under them, and on cleanup), so
// nothing is ever left mid-air and every onLand runs exactly once.
//
// flightPose() is the maths alone (tested in tests/engine.test.js).

import { frameLoop, ACTIVE, IDLE } from './loop.js';

export const FLIGHT_MS = 380;
const MAX_LIFT = 40; // px: the top of the arc
const LIFT = 0.18; // arc height as a share of the distance

/**
 * Where the copy is at progress k (0 → 1).
 * @param {number} k
 * @param {{ x: number, y: number, scale: number }} from  top-left and scale at the start
 * @param {{ x: number, y: number }} to  top-left at the end (scale 1)
 * @param {{ leave?: boolean }} [opts]  leave: fades as it goes (it disappears into the target)
 */
export function flightPose(k, from, to, { leave = false } = {}) {
  const t = Math.min(1, Math.max(0, k));
  const e = 1 - (1 - t) ** 3; // ease out: fast start, gentle landing
  const lift = Math.min(MAX_LIFT, Math.hypot(to.x - from.x, to.y - from.y) * LIFT);
  return {
    x: from.x + (to.x - from.x) * e,
    y: from.y + (to.y - from.y) * e - Math.sin(Math.PI * t) * lift,
    scale: from.scale + (1 - from.scale) * e,
    opacity: leave ? 1 - t * 0.85 : 1,
  };
}

const reducedMotion = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * @param {HTMLElement} root  A positioned element the copies fly over (they are appended to it).
 * @param {{ className?: string, loop?: object }} [opts]
 */
export function createFlights(root, { className = 'kv-fly', loop = frameLoop } = {}) {
  const active = new Set(); // { land() }

  /**
   * Fly a copy of `look` (or of the target) from `fromRect` to `target`.
   * @param {DOMRect} fromRect  where it starts (measure it before the DOM changes)
   * @param {Element} target  where it lands (measured now)
   * @param {{ look?: Element, leave?: boolean, onLand?: () => void }} [opts]
   */
  function fly(fromRect, target, { look = null, leave = false, onLand } = {}) {
    let landed = false;
    const finish = () => {
      if (landed) return;
      landed = true;
      onLand?.();
    };
    const to = target?.getBoundingClientRect();
    if (!fromRect || !to?.width || reducedMotion()) return finish();

    const ghost = (look || target).cloneNode(true);
    ghost.classList.add(className);
    ghost.dataset.overlay = ''; // it passes over other things on purpose (the audit skips it)
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true; // a picture of the control, not a control: no focus, clicks or tap target
    for (const a of ['id', 'title', 'data-cmd', 'tabindex']) ghost.removeAttribute(a);
    root.append(ghost);

    const o = root.getBoundingClientRect();
    const w = ghost.offsetWidth || to.width;
    const hgt = ghost.offsetHeight || to.height;
    // Start centred on the source, scaled to its size (a round pad button); end centred on the target.
    const from = {
      x: fromRect.left - o.left + fromRect.width / 2 - w / 2,
      y: fromRect.top - o.top + fromRect.height / 2 - hgt / 2,
      scale: Math.min(1, Math.max(0.45, fromRect.width / w)),
    };
    const end = { x: to.left - o.left + to.width / 2 - w / 2, y: to.top - o.top + to.height / 2 - hgt / 2 };
    const draw = (k) => {
      const p = flightPose(k, from, end, { leave });
      ghost.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${p.scale.toFixed(3)})`;
      ghost.style.opacity = p.opacity.toFixed(3);
    };

    let t = 0;
    const flight = {
      land() {
        active.delete(flight);
        ticker.remove();
        ghost.remove();
        finish();
      },
    };
    active.add(flight);
    draw(0);
    const ticker = loop.add((dt) => {
      t = Math.min(1, t + dt / FLIGHT_MS);
      draw(t);
      if (t < 1) return ACTIVE;
      flight.land();
      return IDLE;
    });
  }

  return {
    fly,
    /** How many copies are in the air. */
    get count() {
      return active.size;
    },
    /** Land every flight now (before the screen changes under them, and on cleanup). */
    finishAll() {
      for (const f of [...active]) f.land();
    },
  };
}
