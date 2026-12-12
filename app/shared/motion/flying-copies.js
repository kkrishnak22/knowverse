// Flights: a copy of something glides from where it was picked to where it lands, so the viewer
// sees what moved where (a command flying into the program, a line into the editor).
//
// Both ends are measured first, then a copy is put on top and only moved and faded, on the shared
// frame loop. A flight can always be cut short: finishAll() lands every flight in the air at once
// (call it before the screen changes under them, and when closing), so nothing is left mid-air
// and every onLand runs exactly once.
//
//   const flights = createFlights(theGameArea);
//   flights.fly(whereItStarted, theProgramSlot, { onLand: putTheCommandIn });
//
// whereTheCopyIs() is the arithmetic alone (tested in tests/motion.test.js).

import { frameLoop, MOVING, RESTING } from './frame-loop.js';
import { addLook, putInside, removeFromPage } from '../browser-words.js';
import { whereOnScreen, sizeOf, copyOf, moveAndResize, setSeeThrough, makeItAPictureOnly, theUserWantsLessMotion } from '../screen-words.js';

export const FLIGHT_TIME = 380; // milliseconds
const HIGHEST_ARC = 40; // pixels: the top of the arc
const ARC_HEIGHT = 0.18; // the arc's height as a share of the distance

/** Fast at the start, gentle at the landing. */
const slowingDown = (progress) => 1 - (1 - progress) ** 3;

/**
 * Where the copy is when the flight is `progress` of the way (0 → 1).
 *   from   { x, y, scale }  its top-left corner and size at the start
 *   to     { x, y }         its top-left corner at the end (at its own size)
 *   leave  true if it fades as it goes (it disappears into the place it lands)
 */
export function whereTheCopyIs(progress, from, to, { leave = false } = {}) {
  const sofar = Math.min(1, Math.max(0, progress));
  const travelled = slowingDown(sofar);
  const arc = Math.min(HIGHEST_ARC, Math.hypot(to.x - from.x, to.y - from.y) * ARC_HEIGHT);
  return {
    x: from.x + (to.x - from.x) * travelled,
    y: from.y + (to.y - from.y) * travelled - Math.sin(Math.PI * sofar) * arc,
    scale: from.scale + (1 - from.scale) * travelled,
    opacity: leave ? 1 - sofar * 0.85 : 1,
  };
}

/**
 * Where the copy starts and ends, inside the area it flies over: centred on where it was picked
 * and shrunk to that size (a round pad button), then centred on where it lands.
 */
function startAndEnd(area, start, landing, copySize) {
  const corner = whereOnScreen(area);
  const centredOn = (box) => ({
    x: box.left - corner.left + box.width / 2 - copySize.width / 2,
    y: box.top - corner.top + box.height / 2 - copySize.height / 2,
  });
  const from = { ...centredOn(start), scale: Math.min(1, Math.max(0.45, start.width / copySize.width)) };
  return { from, to: centredOn(landing) };
}

/**
 * Flights over `area`, a thing the copies fly over (they are put inside it). `look` is the look
 * the copies are given; `loop` is the frame loop to use.
 */
export function createFlights(area, { look: copyLook = 'kv-fly', loop = frameLoop } = {}) {
  const inTheAir = new Set(); // { land() }

  /**
   * Fly a copy of `look` (or of `target`) from `start` to `target`.
   *   start    where it starts: measure it with whereOnScreen before the page changes
   *   target   the thing it lands on (measured now)
   *   leave    it fades as it goes;  onLand   what to do when it lands
   */
  function fly(start, target, { look = null, leave = false, onLand } = {}) {
    let landed = false;
    const whenLanded = () => {
      if (landed) return;
      landed = true;
      onLand?.();
    };
    const landing = target && whereOnScreen(target);
    if (!start || !landing?.width || theUserWantsLessMotion()) return whenLanded();

    const copy = copyOf(look || target);
    addLook(copy, copyLook);
    makeItAPictureOnly(copy); // a picture of the control, not a control
    putInside(area, copy);
    const measured = sizeOf(copy);
    const copySize = { width: measured.width || landing.width, height: measured.height || landing.height };
    const { from, to } = startAndEnd(area, start, landing, copySize);
    const showTheCopyAt = (progress) => {
      const at = whereTheCopyIs(progress, from, to, { leave });
      moveAndResize(copy, at.x, at.y, at.scale);
      setSeeThrough(copy, at.opacity);
    };

    let progress = 0;
    const flight = {
      land() {
        inTheAir.delete(flight);
        drawing.remove();
        removeFromPage(copy);
        whenLanded();
      },
    };
    inTheAir.add(flight);
    showTheCopyAt(0);
    const drawing = loop.add((timePassed) => {
      progress = Math.min(1, progress + timePassed / FLIGHT_TIME);
      showTheCopyAt(progress);
      if (progress < 1) return MOVING;
      flight.land();
      return RESTING;
    });
  }

  return {
    fly,
    /** How many copies are in the air. */
    get count() {
      return inTheAir.size;
    },
    /** Land every flight now (before the screen changes under them, and when closing). */
    finishAll() {
      for (const flight of [...inTheAir]) flight.land();
    },
  };
}
