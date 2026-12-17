// The browser's own words, in plain English.
//
// Browsers name their tools in programmer words: addEventListener, querySelector, setTimeout,
// classList, location.hash. This file (with app/shared/screen-words.js for the screen) is the only place
// that uses those words for everyday jobs.
// Every other file uses the plain names below, so the code reads like sentences:
//
//   whenClicked(theSearchButton, openTheSearchBox);
//   afterWaiting(160, () => removeFromPage(theDarkCover));
//
// Words used here:
//   a thing   any piece of the page: a button, a box, a line of text
//   a look    a named set of styles in the app/ files (the browser calls it a "class")
//   the address   what is in the browser's address bar; the part after # says which page to show
//
// Every helper that starts listening gives back a function that stops listening again.

// ---------- finding things on the page ----------

/** The first thing on the page that matches, such as '#view' (the thing named "view"). */
export const findOnPage = (what, inside = document) => inside.querySelector(what);

/** Every thing on the page that matches. */
export const findAllOnPage = (what, inside = document) => [...inside.querySelectorAll(what)];

/** The nearest thing around (or at) `thing` that matches, such as 'g[id]'. */
export const findAround = (thing, what) => thing.closest(what);

// ---------- changing things on the page ----------

/** Put things inside another thing, after what is already there. */
export const putInside = (container, ...things) => container.append(...things);

/** Take a thing off the page. */
/** Put a piece over the whole page (a window that covers everything). Take it away with removeFromPage. */
export const putOnTopOfThePage = (piece) => document.body.append(piece);
export const removeFromPage = (thing) => thing.remove();

/** Change the words a thing shows. */
export const setText = (thing, words) => (thing.textContent = words);

/** Change the name in the browser tab. */
export const setTheTabTitle = (words) => (document.title = words);

/** Give a thing a look (see "a look" above). */
export const addLook = (thing, look) => thing.classList.add(look);

/** Take a look off a thing. */
/** True if a thing has this look. */
export const hasLook = (thing, look) => thing.classList.contains(look);
export const removeLook = (thing, look) => thing.classList.remove(look);

/** Give a thing a look when `yes` is true, and take it off when it is false. */
export const switchLook = (thing, look, yes) => thing.classList.toggle(look, yes);

/** Take every look off a thing. */
export const removeAllLooks = (thing) => (thing.className = '');

/**
 * Give a thing a look so that it fades in. The browser has to draw the thing once without the
 * look first, or it would skip the fade; reading its width makes it do that straight away.
 */
export function showWithAFade(thing, look = 'in') {
  void thing.offsetWidth;
  thing.classList.add(look);
}

/** Change a thing's looks to exactly these, with a space between each: setTheLooks(caption, 'kvr-caption won'). */
export const setTheLooks = (thing, looks) => (thing.className = looks);

/** Play a look's animation again from the start, even if the thing has the look already. */
export function playTheLookAgain(thing, look) {
  thing.classList.remove(look);
  void thing.offsetWidth; // the browser draws it once without the look, so the animation starts over
  thing.classList.add(look);
}

/**
 * Show page code inside a thing, in place of what is there. Only for page code built here, with
 * every word from outside made safe first (makeSafeForThePage in app/shared/page-pieces.js).
 */
export const showPageCodeInside = (thing, pageCode) => (thing.innerHTML = pageCode);

/** A named detail on a thing that the app/ files can style by: setDetail(scene, 'act', 'boil') → data-act="boil". */
export const setDetail = (thing, name, value) => (thing.dataset[name] = value);
/** The named detail on a thing, or '' when it has none: detailOf(block, 'kv') → 'lab'. */
export const detailOf = (thing, name) => thing.dataset[name] || '';

/** The words shown when the pointer rests on a thing. */
export const setHoverText = (thing, words) => (thing.title = words);

/** Let a button (or box) be used, or grey it out. */
export const letItBeUsed = (thing, yes) => (thing.disabled = !yes);

/** Press a button, exactly as a click would. */
export const pressIt = (button) => button.click();

/** What is in a box, a slider or a list of choices, and changing it. */
export const valueOf = (box) => box.value;
export const setTheValue = (box, value) => (box.value = value);

export const scrollIntoSight /* scroll a list just enough that this thing in it can be seen */ = (thing) => thing?.scrollIntoView({ block: 'nearest' });
export const glideUpToTheTop /* glide the page till the thing's top is at the top of the view (a jump for less motion) */ = (thing, smoothly = true) => thing?.scrollIntoView({ block: 'start', behavior: smoothly ? 'smooth' : 'auto' });
export const scrollAcrossTo /* a sideways row, smoothly, so it starts `left` px along; the page stays put */ = (row, left) => row.scrollTo({ left, behavior: 'smooth' });

/** Put the typing cursor (the keyboard's place) in a box or button, without scrolling the page to it. */
export const putTheCursorIn = (box) => box?.focus({ preventScroll: true });

/** A named setting of a thing (for drawings: transform, width, viewBox…): setSetting(rover, 'transform', 'translate(4 2)'). */
export const setSetting = (thing, name, value) => thing.setAttribute(name, value);

/** A named setting of a thing, or null when it has none: settingOf(line, 'fill'). */
export const settingOf = (thing, name) => thing.getAttribute(name);

/** Take a setting off a thing. */
export const forgetSetting = (thing, name) => thing.removeAttribute(name);

/** The words a thing shows. */
export const textOf = (thing) => thing.textContent;

/** True when a thing holds other pieces (not only words). */
export const hasPiecesInside = (thing) => thing.children.length > 0;

/** A value the app/ files read with var(): setLookSetting(card, '--accent', '#ff8a4c'). */
export const setLookSetting = (thing, name, value) => thing.style.setProperty(name, value);

/** Hide a thing, or show it again. */
export const hideIt = (thing, hidden = true) => (thing.hidden = hidden);

/** True if the click landed on (or inside) a thing with this look: theClickWasOn(click, '.jr-stop'). */
export const theClickWasOn = (click, selector) => Boolean(click.target.closest?.(selector));

// ---------- the address ----------

/** What is in the address bar after the #, such as '#/learn/mission-1'. */
export const currentAddress = () => location.hash;

/** The whole address of this page, as it would be shared. */
export const currentAddressInFull = () => location.href;

/** Go to another address in place of this one (Back skips this page). */
export const goThereInstead = (address) => location.replace(address);

/** Go to another address in the app. */
export const changeTheAddress = (address) => (location.hash = address);

/** Change the address without going to it (the page already shows it), and without a step back. */
export const changeTheAddressQuietly = (address) => history.replaceState(null, '', address);

/**
 * Letters in an address that a browser had to write as codes ("%20" for a space) written back
 * as letters. A broken code is left as it is.
 */
export function plainTextFromAddress(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** The options written before the # in the address, such as ?dev or ?perf. Use .has('dev'). */
export const addressOptions = () => new URLSearchParams(location.search);

// ---------- downloading files from the website ----------

/** Download a data file (JSON) and read it. Fails with a message naming the file if it is missing. */
export async function downloadData(address) {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} → HTTP ${answer.status}`);
  return answer.json();
}

/** Download a text file; null if it is missing or the download fails. */
export async function downloadTextOrNothing(address) {
  try {
    const answer = await fetch(address);
    return answer.ok ? await answer.text() : null;
  } catch {
    return null;
  }
}

/** Write text so it can sit inside an address (spaces, slashes and other signs become codes such as %20). */
export const writeForAnAddress = (text) => encodeURIComponent(text);

/** Write a path such as 'programming/python/loops' for an address, keeping its slashes. */
export const writePathForAnAddress = (path) => encodeURI(path);

// ---------- remembering things in this browser ----------
// The browser keeps a small notebook for each website ("local storage"): names with text next to
// them, still there after a reload. If the browser refuses (private mode, full), the app still works
// for this visit; it just forgets on reload.

/** The text saved under this name in this browser, or null if there is none. */
export function readFromThisBrowser(name) {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

/** Save text under this name in this browser. */
export function writeToThisBrowser(name, text) {
  try {
    localStorage.setItem(name, text);
  } catch {
    /* refused: remembered for this visit only */
  }
}

// ---------- waiting ----------

/** Do something after a number of milliseconds. Gives back a function that cancels it. */
export function afterWaiting(milliseconds, doThis) {
  const timer = setTimeout(doThis, milliseconds);
  return () => clearTimeout(timer);
}

/**
 * Wait the shortest moment the browser allows, so every step already waiting (each `await` that
 * can go on) runs first. A message channel is used because the browser slows down repeated short
 * timers (4 ms at least, or once a second in a hidden tab). Outside a browser (the tests) a
 * timer is used, as an open channel would keep the tests from ending.
 */
const theShortestWait = globalThis.document && typeof MessageChannel === 'function' ? new MessageChannel() : null;
const waitingForTheShortestWait = [];
if (theShortestWait) theShortestWait.port1.onmessage = () => waitingForTheShortestWait.shift()?.();
/** Wait a moment, so the browser can draw and answer the user before a long job goes on. */
export const giveTheBrowserAMoment = () => new Promise((goOn) => setTimeout(goOn, 0));

export function afterTheWaitingStepsRun() {
  return new Promise((goOn) => {
    if (!theShortestWait) return setTimeout(goOn, 0);
    waitingForTheShortestWait.push(goOn);
    theShortestWait.port2.postMessage(0);
  });
}

// ---------- listening ----------

/** The whole browser window (some messages are sent to it rather than to the page). */
export const theWindow = globalThis;

let theVisitorHasActed = false;
for (const kind of ['pointerdown', 'keydown']) globalThis.addEventListener?.(kind, () => (theVisitorHasActed = true), { once: true, capture: true });

/** True once the visitor has clicked, touched or pressed a key on this page (so what opens next was asked for). */
export const theVisitorHasClickedOrTyped = () => theVisitorHasActed;

/** Do something every time a message with this name is sent, such as 'kv-lang-changed'. */
export function whenThisHappens(messageName, doThis, { on = document } = {}) {
  on.addEventListener(messageName, doThis);
  return () => on.removeEventListener(messageName, doThis);
}

/** Send a message with this name to the whole page, for whoever listens with whenThisHappens. */
export function announce(messageName, details = {}) {
  document.dispatchEvent(new CustomEvent(messageName, { detail: details }));
}

/**
 * Do something the moment the user does anything on the page (presses, types or scrolls), before
 * the page itself reacts. Gives back a function that stops listening.
 */
export function whenTheUserDoesAnything(doThis) {
  const kinds = ['pointerdown', 'keydown', 'wheel'];
  kinds.forEach((kind) => document.addEventListener(kind, doThis, true));
  return () => kinds.forEach((kind) => document.removeEventListener(kind, doThis, true));
}

/** Do something every time this thing is clicked. */
export const whenClicked = (thing, doThis) => whenThisHappens('click', doThis, { on: thing });

/** Do something every time the user types into this box. */
export const whenTypedInto = (box, doThis) => whenThisHappens('input', doThis, { on: box });

/** Do something every time the address after the # changes. */
export const whenTheAddressChanges = (doThis) => whenThisHappens('hashchange', doThis, { on: theWindow });

/**
 * Do something every time a key is pressed (on the whole page, or only inside `on`). It is given
 * the key in plain words:
 *   key.name          'Enter', 'Escape', 'ArrowDown', 'k' …
 *   key.withShift     true if Shift was held
 *   key.withControl   true if Ctrl (or Cmd on a Mac) was held
 *   key.stopTheUsualAction()   stop what the browser would normally do with this key
 *   key.cameFrom('a, button')  true if the key was pressed on (or inside) a thing like that
 */
export function whenKeyPressed(doThis, { on = document } = {}) {
  return whenThisHappens('keydown', (press) => doThis({
    name: press.key,
    withShift: press.shiftKey,
    withControl: press.ctrlKey || press.metaKey,
    stopTheUsualAction: () => press.preventDefault(),
    cameFrom: (selector) => Boolean(press.target.closest?.(selector)),
  }), { on });
}
