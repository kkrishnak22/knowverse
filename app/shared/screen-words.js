// The browser's words for the screen, in plain English: frames, where things are, drawing areas,
// and following a mouse or finger. Like app/shared/browser-words.js, this is one of the few files that use
// the browser's programmer words; everything else uses the plain names below.

import { whenThisHappens } from './browser-words.js';

// ---------- drawing frames ----------
// A screen redraws about 60 times a second; each redraw is a "frame". Only app/shared/motion/frame-loop.js uses
// these: everything that moves asks the shared frame loop instead.

/** Do something just before the screen draws its next frame. Gives back a function that cancels it. */
export function beforeTheNextFrame(doThis) {
  const asked = requestAnimationFrame(doThis);
  return () => cancelAnimationFrame(asked);
}

/** Is this browser tab hidden (another tab in front, or the window shrunk away)? */
export const theTabIsHidden = () => Boolean(globalThis.document?.hidden);

/** Do something every time this tab is hidden or shown again. */
export function whenTheTabIsShownOrHidden(doThis) {
  globalThis.document?.addEventListener('visibilitychange', doThis);
  return () => globalThis.document?.removeEventListener('visibilitychange', doThis);
}

/** Has the user asked their computer for less motion on screen? Then nothing moves just for show. */
export const theUserWantsLessMotion = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

// ---------- measuring and moving things ----------

/** Where a thing is on the screen: { left, top, width, height } in pixels. */
export const whereOnScreen = (thing) => thing.getBoundingClientRect();

/** A thing's own width and height in pixels, as the page has drawn it. */
/** Where a thing would be on screen without its own slide (transform), even halfway through one. */
export const whereOnScreenWithoutItsSlide = (thing, holder = thing.offsetParent, corner = holder?.getBoundingClientRect() || { left: 0, top: 0 }) => ({ left: corner.left + (holder?.clientLeft || 0) + thing.offsetLeft, top: corner.top + (holder?.clientTop || 0) + thing.offsetTop });
export const sizeOf = (thing) => ({ width: thing.offsetWidth, height: thing.offsetHeight });

/** A copy of a thing, with everything inside it. */
export const copyOf = (thing) => thing.cloneNode(true);

/** Shift a thing by (x, y) pixels from where it would sit, and grow or shrink it (1 = its own size). */
export function moveAndResize(thing, x, y, scale = 1) {
  thing.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
}

/** Shift a thing by (x, y) pixels and stretch it: `wide` and `tall` times its own width and height. */
export function moveAndStretch(thing, x, y, wide, tall) {
  thing.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${wide.toFixed(4)}, ${tall.toFixed(4)})`;
}

/** The size of the browser window's inside, in pixels. */
export const theWindowSize = () => ({ width: globalThis.innerWidth, height: globalThis.innerHeight });

/** Do something each time the browser window changes size. Gives back a function that stops it. */
export const whenTheWindowSizeChanges = (doThis) => whenThisHappens('resize', doThis, { on: globalThis });

/** Put a thing at { left, top } and make it { width, height }, all in pixels. */
export function placeAndSize(thing, { left, top, width, height }) {
  Object.assign(thing.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
}

/** Tell everything that sizes itself to the window to measure again (after a panel opened or closed). */
export const tellEveryoneTheSizeChanged = () => globalThis.dispatchEvent(new Event('resize'));

/** How solid a thing looks: 1 fully, 0 not at all. */
export const setSeeThrough = (thing, solid) => (thing.style.opacity = solid.toFixed(3));

/** Move a thing to (x, y) pixels from where it would sit, on a layer of its own, so it can follow something every frame smoothly. */
export const moveSmoothlyTo = (thing, x, y) => (thing.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`);

/** True if this screen can draw in 3D (WebGL). It asks for a drawing area, then gives it back at once. */
export function thisScreenCanDraw3D() {
  try {
    const area = document.createElement('canvas');
    const drawer = area.getContext('webgl2') || area.getContext('webgl');
    drawer?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(drawer);
  } catch {
    return false;
  }
}

/**
 * Make a thing a picture only: screen readers skip it, and it cannot be clicked, tabbed to or
 * found by its name. The page checker (?audit) knows it passes over other things on purpose.
 */
export function makeItAPictureOnly(thing) {
  thing.setAttribute('aria-hidden', 'true');
  thing.inert = true;
  thing.dataset.overlay = '';
  for (const detail of ['id', 'title', 'data-cmd', 'tabindex']) thing.removeAttribute(detail);
}

// ---------- drawing areas ----------
// A drawing area (the browser calls it a "canvas") is a piece of the page drawn on with a pen,
// dot by dot, like the graph of notes.

/** The time in milliseconds, exact to a fraction, since the page opened. */
export const rightNow = () => performance.now();

/** How many screen dots make one page pixel (2 on sharp phone screens); at most 2, so drawing stays quick. */
export const screenSharpness = () => Math.min(globalThis.devicePixelRatio || 1, 2);

/** A new drawing area of this many pixels, not on the page (for pictures drawn once and reused). */
export function newDrawingArea(width, height) {
  const area = document.createElement('canvas');
  area.width = width;
  area.height = height;
  return area;
}

/** The pen that draws on a drawing area. */
export const penFor = (area) => area.getContext('2d');

/** Make a drawing area this size on the page, with enough dots inside for a sharp screen. */
export function sizeTheDrawingArea(area, width, height, sharpness) {
  area.width = Math.round(width * sharpness);
  area.height = Math.round(height * sharpness);
  area.style.width = `${width}px`;
  area.style.height = `${height}px`;
}

/** Do something every time a thing changes size. Gives back a function that stops it. */
export function whenTheSizeChanges(thing, doThis) {
  const watcher = new ResizeObserver(doThis);
  watcher.observe(thing);
  return () => watcher.disconnect();
}

/** The mouse pointer's look over a thing: 'grab', 'grabbing', 'pointer' (a hand) … */
export const setThePointerLook = (thing, look) => (thing.style.cursor = look);

/** Shift a thing by (x, y) pixels and turn it by `degrees`. */
export function moveAndTurn(thing, x, y, degrees) {
  thing.style.transform = `translate(${x}px, ${y}px) rotate(${degrees}deg)`;
}

/** Shift a page piece by (x, y) pixels, turn it by `degrees` and size it (1 = its own size). */
export function moveTurnAndSize(thing, x, y, degrees, size) {
  thing.style.transform = `translate(${x}px, ${y}px) rotate(${degrees}deg) scale(${size})`;
}

/** True for a piece of a drawing (SVG), false for an ordinary page piece. */
export const isADrawingPiece = (thing) => thing instanceof SVGElement;

/** Leave a thing out of sight (and out of the way of clicks), or let it be seen again. */
export const keepOutOfSight = (thing, yes) => (thing.style.visibility = yes ? 'hidden' : '');

/** Every drawn thing under a point of the screen, the top one first. */
export const everythingDrawnAt = (x, y) => document.elementsFromPoint(x, y);

/** True when a thing (or something around it) has been put out of sight. */
export const isOutOfSight = (thing) => getComputedStyle(thing).visibility === 'hidden';

/** How solid a thing looks once every see-through setting around it is counted (1 = solid, 0 = gone). */
export function howSolidItLooks(thing) {
  let solid = 1;
  for (let step = thing; step && step.style; step = step.parentElement) solid *= step.style.opacity === '' ? 1 : Number(step.style.opacity);
  return solid;
}

/** How much of a drawn line shows (0 to 1), for a line drawn with pathLength="1" stroke-dasharray="1". */
export const showThisMuchOfTheLine = (line, share) => (line.style.strokeDashoffset = String(1 - share));

/** Lay a thing's pieces out in `count` columns, each `width` pixels wide. */
export const arrangeInColumns = (thing, count, width) => (thing.style.gridTemplateColumns = `repeat(${count}, ${width}px)`);

// ---------- typing boxes ----------

/** How far a thing's inside is scrolled: { left, top } in pixels. */
export const howFarScrolled = (thing) => ({ left: thing.scrollLeft, top: thing.scrollTop });

/** Scroll a thing's inside so this many pixels are above the top. */
export const scrollDownTo = (thing, top) => (thing.scrollTop = top);

/** How tall the part of a thing you can see is, in pixels. */
export const visibleHeightOf = (thing) => thing.clientHeight;

/** How wide the part of a thing you can see is, in pixels. */
export const visibleWidthOf = (thing) => thing.clientWidth;

/** How far down a thing sits inside the one holding it, in pixels. */
export const distanceFromTheTop = (thing) => thing.offsetTop;

/** Do something every time a thing's inside is scrolled. */
export const whenScrolled = (thing, doThis) => whenThisHappens('scroll', doThis, { on: thing });

/** Do something when the user starts to scroll or touch a thing themselves (to stop a glide that is moving it). */
export function whenTheUserTakesOver(thing, doThis) {
  thing.addEventListener('wheel', doThis, { passive: true });
  thing.addEventListener('touchstart', doThis, { passive: true });
  return () => {
    thing.removeEventListener('wheel', doThis);
    thing.removeEventListener('touchstart', doThis);
  };
}

/** Where the typing cursor is in a box: the letter it starts at and ends at (they differ when words are selected). */
export const whereTheCursorIs = (box) => ({ start: box.selectionStart, end: box.selectionEnd });

/** Type words in a box in place of the letters from `start` to `end`, as if the user typed them. */
export function typeInTheBox(box, words, start, end) {
  box.setRangeText(words, start, end, 'end');
  box.dispatchEvent(new Event('input'));
}

// ---------- dragging and dropping ----------

/** Let a thing be picked up and dragged. `whenPickedUp()` is told when the drag starts. */
export function letItBeDragged(thing, words, whenPickedUp) {
  thing.draggable = true;
  return whenThisHappens('dragstart', (drag) => {
    whenPickedUp();
    drag.dataTransfer.setData('text/plain', words);
    drag.dataTransfer.effectAllowed = 'copyMove';
  }, { on: thing });
}

/**
 * Let dragged things be dropped on a thing. While something is over it, it has the look 'over'.
 * `whenDropped({ y })` is told how far down the screen the drop was. Gives back a function that stops it.
 */
export function letThingsBeDroppedOn(thing, whenDropped) {
  const stops = [
    whenThisHappens('dragover', (drag) => {
      drag.preventDefault();
      thing.classList.add('over');
    }, { on: thing }),
    whenThisHappens('dragleave', () => thing.classList.remove('over'), { on: thing }),
    whenThisHappens('drop', (drop) => {
      drop.preventDefault();
      thing.classList.remove('over');
      whenDropped({ y: drop.clientY });
    }, { on: thing }),
  ];
  return () => stops.forEach((stop) => stop());
}

/** Which place in a list a drop at screen height `y` goes: before the first item whose middle is below it. */
export function placeInTheListAt(items, y) {
  const place = items.findIndex((item) => {
    const box = item.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });
  return place < 0 ? items.length : place;
}

// ---------- pointing ----------

/**
 * Follow a mouse, pen or finger over a thing. Each of these is told about a point in plain words:
 *   press   a button or finger goes down    move   it moves    lift   it comes up (or is lost)
 *   leave   the mouse leaves the thing      wheel  the mouse wheel turns (or a touchpad pinch)
 * A point is { x, y, finger, time, isTheMainButton, isAMouse, isALift }: x and y are pixels from
 * the thing's top-left corner, finger tells two fingers apart, time is in milliseconds, isALift is
 * false when the point was lost rather than lifted. A wheel turn is { x, y, amount, sideways,
 * inLines, withControl, stopTheUsualAction() } (inLines: a mouse wheel that turns in whole lines,
 * not a touchpad). The thing also takes over touches, so a
 * finger dragging it does not scroll the page. Gives back a function that stops following.
 */
export function whenPointed(thing, { press, move, lift, leave, wheel }) {
  const pointFrom = (event) => {
    const corner = thing.getBoundingClientRect();
    return { x: event.clientX - corner.left, y: event.clientY - corner.top, finger: event.pointerId, time: event.timeStamp, isTheMainButton: event.button <= 0, isAMouse: event.pointerType === 'mouse', isALift: event.type === 'pointerup', withShift: event.shiftKey };
  };
  const pressed = (event) => {
    if (event.button > 0) return;
    thing.setPointerCapture(event.pointerId); // keep following it even off the thing
    press(pointFrom(event));
  };
  const turned = (event) => wheel({ ...pointFrom(event), amount: event.deltaY, sideways: event.deltaX, inLines: event.deltaMode !== 0, withControl: event.ctrlKey, stopTheUsualAction: () => event.preventDefault() });
  thing.style.touchAction = 'none';
  const stops = [
    press && whenThisHappens('pointerdown', pressed, { on: thing }),
    move && whenThisHappens('pointermove', (event) => move(pointFrom(event)), { on: thing }),
    lift && whenThisHappens('pointerup', (event) => lift(pointFrom(event)), { on: thing }),
    lift && whenThisHappens('pointercancel', (event) => lift(pointFrom(event)), { on: thing }),
    leave && whenThisHappens('pointerleave', () => leave(), { on: thing }),
    wheel && whenThisHappens('wheel', turned, { on: thing }),
  ];
  return () => stops.forEach((stop) => stop?.());
}

/**
 * Do something each time a piece scrolls into the upper part of the screen (its top edge passes
 * the line `share` of the way down), not when the page first opens with it already there. Works
 * for pieces taller than the screen. Gives back a function that stops watching.
 */
export function whenScrolledIntoSight(thing, doThis, share = 0.6) {
  if (!globalThis.IntersectionObserver) return () => {};
  let isTheFirstLook = true;
  const watcher = new IntersectionObserver((seen) => {
    if (!isTheFirstLook && seen.some((one) => one.isIntersecting)) doThis();
    isTheFirstLook = false;
  }, { rootMargin: `0px 0px -${Math.round((1 - share) * 100)}% 0px`, threshold: 0 });
  watcher.observe(thing);
  return () => watcher.disconnect();
}
