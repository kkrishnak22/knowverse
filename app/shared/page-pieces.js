// Building the pieces of a page: buttons, boxes, icons, messages, windows on top.
//
//   make('button', { class: 'btn', onclick: save }, 'Save')   a new piece, with its settings and what goes inside
//   makeDrawingPiece('circle', { r: 30 })   a new piece of a drawing (SVG)
//   showInside(panel, title, text)    replace what a piece shows with these things
//   emptyOut(panel)                   take everything out of a piece
//   makeIcon('search')                a small drawing (the drawings are listed below)
//   showAMessage('Saved', 'success')  a message that slides in at the corner, then goes away
//   openAWindowOnTop({ title, body, footer })   a window over the page; Esc or the cover closes it
//   whenItComesIntoView(piece, start)  start something only once the user scrolls to it
//   whenTheUserReachesFor(piece, start)  start something only once the user points at, touches or tabs to it
//   onlyAfterAPause(doThis, 200)      a version of doThis that waits until calls stop for 200 ms
//   howMany(3, 'note')                '3 notes' ('1 note' for one)
//
// Words the browser uses here: a "class" is a look (styles in the app/ files); "html" is page code.

import { findOnPage, putInside, removeFromPage, removeLook, showWithAFade, afterWaiting, whenKeyPressed } from './browser-words.js';

/** Text made safe to put inside page code: < > & " are written as codes, so they show as themselves. */
export const makeSafeForThePage = (text) =>
  String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Words and pieces to put inside a piece: nothing (null or false) is skipped, words become text. */
const asPieces = (things) => things.flat(Infinity).filter((thing) => thing != null && thing !== false).map((thing) => (thing.nodeType ? thing : document.createTextNode(String(thing))));

/**
 * A new piece of the page: make('button', { class: 'btn', onclick: save }, 'Save').
 * Settings: `onclick`, `oninput`… run when that happens; `html` is page code to show inside;
 * `style` can be { color: 'red' }; anything else becomes an attribute (class, title, aria-label…).
 */
export function make(kind, settings, ...inside) {
  const piece = document.createElement(kind);
  for (const [name, value] of Object.entries(settings || {})) {
    if (value == null || value === false) continue;
    const isAWhenSomethingHappens = name.startsWith('on') && typeof value === 'function';
    if (isAWhenSomethingHappens) piece.addEventListener(name.slice(2), value);
    else if (name === 'html') piece.innerHTML = value;
    else if (name === 'style' && typeof value === 'object') {
      for (const [style, setting] of Object.entries(value)) style.startsWith('--') ? piece.style.setProperty(style, setting) : (piece.style[style] = setting);
    } else if (name in piece && name !== 'list' && typeof value !== 'string') piece[name] = value;
    else piece.setAttribute(name, value === true ? '' : value);
  }
  piece.append(...asPieces(inside));
  return piece;
}

/**
 * A new piece of a drawing (SVG): makeDrawingPiece('circle', { r: 30, class: 'dot' }).
 * Every setting becomes an attribute; nothing (null or false) is skipped.
 */
export function makeDrawingPiece(kind, settings, ...inside) {
  const piece = document.createElementNS('http://www.w3.org/2000/svg', kind);
  for (const [name, value] of Object.entries(settings || {})) if (value != null && value !== false) piece.setAttribute(name, value);
  piece.append(...asPieces(inside));
  return piece;
}

/** Replace what a piece shows with these things (words or pieces). */
export function showInside(piece, ...things) {
  piece.replaceChildren(...asPieces(things));
  return piece;
}

/** Take everything out of a piece. */
export const emptyOut = (piece) => showInside(piece);

/** Add things at the end of a piece, after what it already shows. */
export const addAtTheEnd = (piece, ...things) => piece.append(...asPieces(things));
/** Put things inside a piece, before what is already there. */
export const addAtTheStart = (piece, ...things) => piece.prepend(...asPieces(things));

// ---------- icons ----------

const stroke = (shape) => `<path d="${shape}"/>`;
const drawing = (inner) =>
  `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

/** Every icon's drawing, by name. */
export const ICON_DRAWINGS = {
  graph: drawing('<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="12" cy="18" r="2.5"/>' + stroke('M8.3 7l7.3.7M7.2 8.2l3.7 7.6M16.8 10.2l-3.6 5.6')),
  book: drawing(stroke('M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z') + stroke('M4 20.5A2.5 2.5 0 0 0 6.5 21H20') + stroke('M9 8h7M9 12h5')),
  palette: drawing(stroke('M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.6-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z') + '<circle cx="7.5" cy="10.5" r="1.3"/><circle cx="10.5" cy="7" r="1.3"/><circle cx="15" cy="7.5" r="1.3"/>'),
  sparkles: drawing(stroke('M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z') + stroke('M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z')),
  search: drawing('<circle cx="11" cy="11" r="6.5"/>' + stroke('M20 20l-4.2-4.2')),
  settings: drawing('<circle cx="12" cy="12" r="3"/>' + stroke('M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z')),
  plus: drawing(stroke('M12 5v14M5 12h14')),
  minus: drawing(stroke('M5 12h14')),
  x: drawing(stroke('M6 6l12 12M18 6L6 18')),
  chevron: drawing(stroke('M9 6l6 6-6 6')),
  chevronLeft: drawing(stroke('M15 6l-6 6 6 6')),
  skip: drawing(stroke('M6 6l8 6-8 6zM18 6v12')),
  learn: drawing(stroke('M2 9l10-5 10 5-10 5z') + stroke('M6 11v5c3 2.5 9 2.5 12 0v-5') + stroke('M22 9v6')),
  users: drawing('<circle cx="9" cy="8" r="3.2"/>' + stroke('M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6') + '<circle cx="17" cy="9" r="2.4"/>' + stroke('M16 14.2c3 .2 5 2.6 5 5.8')),
  message: drawing(stroke('M4 5h16v11H9l-5 4z')),
  target: drawing('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>'),
  lock: drawing('<rect x="5" y="11" width="14" height="9" rx="2"/>' + stroke('M8 11V8a4 4 0 0 1 8 0v3')),
  globe: drawing('<circle cx="12" cy="12" r="8.5"/>' + stroke('M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17')),
  arrowRight: drawing(stroke('M5 12h14M13 6l6 6-6 6')),
  send: drawing(stroke('M5 12l14-7-5 14-3-6z')),
  stop: drawing('<rect x="7" y="7" width="10" height="10" rx="1.5"/>'),
  check: drawing(stroke('M5 12.5l4.5 4.5L19 7.5')),
  github: drawing(stroke('M9 19c-4.5 1.4-4.5-2.3-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21')),
  download: drawing(stroke('M12 4v11M7 10.5l5 5 5-5M5 20h14')),
  edit: drawing(stroke('M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z') + stroke('M14.5 7.5l3 3')),
  trash: drawing(stroke('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3')),
  undo: drawing(stroke('M9 14L4 9l5-5') + stroke('M4 9h10a6 6 0 0 1 0 12h-3')),
  reset: drawing(stroke('M3 12a9 9 0 1 0 3-6.7') + stroke('M3 4v5h5')),
  fit: drawing(stroke('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')),
  link: drawing(stroke('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1') + stroke('M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1')),
  file: drawing(stroke('M6 3h8l5 5v13H6z') + stroke('M14 3v5h5')),
  eye: drawing(stroke('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z') + '<circle cx="12" cy="12" r="3"/>'),
  code: drawing(stroke('M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14')),
  sliders: drawing(stroke('M4 7h10M18 7h2M4 17h4M12 17h8') + '<circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  tag: drawing(stroke('M3 12V4h8l10 10-8 8z') + '<circle cx="7.5" cy="8.5" r="1.2"/>'),
  menu: drawing(stroke('M4 7h16M4 12h16M4 17h16')),
  panelLeft: drawing('<rect x="3" y="4" width="18" height="16" rx="2"/>' + stroke('M9 4v16')),
  unfold: drawing(stroke('M8 9l4-4 4 4M8 15l4 4 4-4')),
  fold: drawing(stroke('M8 4l4 4 4-4M8 20l4-4 4 4')),
  grip: drawing('<circle cx="9" cy="7" r="1"/><circle cx="15" cy="7" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="17" r="1"/><circle cx="15" cy="17" r="1"/>'),
  turnLeft: drawing(stroke('M9 14L4 9l5-5') + stroke('M4 9h9a6 6 0 0 1 6 6v5')),
  turnRight: drawing(stroke('M15 14l5-5-5-5') + stroke('M20 9h-9a6 6 0 0 0-6 6v5')),
  arrowUp: drawing(stroke('M12 19V5M6 11l6-6 6 6')),
  panel: drawing('<rect x="3" y="4" width="18" height="16" rx="2"/>' + stroke('M15 4v16')),
  clock: drawing('<circle cx="12" cy="12" r="8.5"/>' + stroke('M12 7.5V12l3 2')),
  upload: drawing(stroke('M12 20V9M7 13.5l5-5 5 5M5 4h14')),
  home: drawing(stroke('M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z')),
  orbit: drawing('<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-28 12 12)"/>'),
  layers: drawing(stroke('M12 3l9 5-9 5-9-5z') + stroke('M3 12.5l9 5 9-5') + stroke('M3 16.5l9 5 9-5')),
  brain: drawing(stroke('M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 0V7a3 3 0 0 0-3-3z') + stroke('M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 0')),
  briefcase: drawing('<rect x="3" y="7" width="18" height="13" rx="2"/>' + stroke('M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18')),
  chart: drawing(stroke('M4 20V10M10 20V4M16 20v-7M21 20H3')),
  cloud: drawing(stroke('M7 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1.2A3.5 3.5 0 0 1 17 18z')),
  atom: drawing('<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>'),
  pi: drawing(stroke('M4 7h16M9 7v11M15 7v8a3 3 0 0 0 3 3')),
  cpu: drawing('<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/>' + stroke('M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3')),
  play: drawing(stroke('M7 5l12 7-12 7z')),
  pause: drawing(stroke('M8 5v14M16 5v14')),
  info: drawing('<circle cx="12" cy="12" r="8.5"/>' + stroke('M12 11v5M12 7.8v.2')),
  star: drawing(stroke('M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z')),
};

/** A small drawing by name, such as makeIcon('search'). `look` adds extra styles. */
export const makeIcon = (name, look = '') => make('span', { class: `ico ${look}`, html: ICON_DRAWINGS[name] || '' });

/** Draw the icons written straight into index.html as <span data-icon="name">. */
export function fillInTheIcons(inside = document) {
  for (const spot of inside.querySelectorAll('[data-icon]')) spot.innerHTML = ICON_DRAWINGS[spot.dataset.icon] || '';
}

// ---------- messages and windows ----------

/** A message that slides in at the corner for a few seconds. kind: 'info', 'success' or 'error'. */
export function showAMessage(words, kind = 'info', milliseconds = 3800) {
  const message = make('div', { class: `toast ${kind}` }, makeIcon(kind === 'success' ? 'check' : 'info'), make('span', {}, words));
  putInside(findOnPage('#toasts'), message);
  showWithAFade(message);
  afterWaiting(milliseconds, () => {
    removeLook(message, 'in');
    afterWaiting(300, () => removeFromPage(message)); // let it slide out first
  });
}

/** '5m ago', '2h ago', '3d ago' or 'just now', for a moment in time (in milliseconds). */
export function howLongAgo(moment) {
  if (!moment) return '';
  const seconds = Math.max(0, (Date.now() - moment) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

/**
 * A window over the page, with a title, its contents and buttons at the foot. Esc, the close
 * button or pressing the dark cover around it closes it. Gives back { close, el } (el is the window).
 */
export function openAWindowOnTop({ title, body, footer, wide = false, onClose }) {
  const theWindow = make('div', { class: `modal ${wide ? 'wide' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    make('header', { class: 'modal-head' }, make('h2', {}, title), make('button', { class: 'icon-btn', onclick: () => close(), 'aria-label': 'Close' }, makeIcon('x'))),
    make('div', { class: 'modal-body' }, body),
    footer && make('footer', { class: 'modal-foot' }, footer),
  );
  const theDarkCover = make('div', { class: 'backdrop', onmousedown: (press) => press.target === theDarkCover && close() }, theWindow);
  const stopListeningForEsc = whenKeyPressed((key) => key.name === 'Escape' && close());
  function close() {
    removeLook(theDarkCover, 'in');
    stopListeningForEsc();
    afterWaiting(180, () => removeFromPage(theDarkCover)); // let it fade out first
    onClose?.();
  }
  putInside(findOnPage('#overlays'), theDarkCover);
  showWithAFade(theDarkCover);
  return { close, el: theWindow };
}

/** Save text as a file on the user's computer (their browser asks where, or puts it in Downloads). */
export function saveAsAFile(fileName, text) {
  const fileAddress = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
  const link = make('a', { href: fileAddress, download: fileName });
  putInside(document.body, link);
  link.click();
  afterWaiting(500, () => {
    URL.revokeObjectURL(fileAddress); // the browser can let go of the file now
    removeFromPage(link);
  });
}

// ---------- starting heavy things late ----------

/**
 * Start something the first time the user shows they want this piece: they point at it, touch it
 * or tab to it. For heavy things (Python, 3D worlds), so they never download just because a page
 * was opened or scrolled past. Gives back a function that cancels the wait.
 */
export function whenTheUserReachesFor(piece, start) {
  const stopWaiting = new AbortController();
  // A finger "enters" only as it taps, a moment before the press itself: wait for the press, so
  // the tap counts as the request (a mouse or pen pointing at it still starts early).
  const reached = (event) => {
    const isAFingerArriving = event.type === 'pointerenter' && event.pointerType === 'touch';
    if (isAFingerArriving) return;
    stopWaiting.abort();
    start();
  };
  for (const happening of ['pointerenter', 'pointerdown', 'focusin', 'touchstart']) piece.addEventListener(happening, reached, { signal: stopWaiting.signal, passive: true });
  return () => stopWaiting.abort();
}

/** Start something the first time this piece comes near the screen (200 pixels early). Gives back a cancel. */
export function whenItComesIntoView(piece, start) {
  const watcher = new IntersectionObserver((sightings) => {
    if (!sightings.some((sighting) => sighting.isIntersecting)) return;
    watcher.disconnect();
    start();
  }, { rootMargin: '200px' });
  watcher.observe(piece);
  return () => watcher.disconnect();
}

/** A version of doThis that waits until it has not been called for a while, then runs once. */
export function onlyAfterAPause(doThis, milliseconds = 200) {
  let cancelTheWait = () => {};
  return (...details) => {
    cancelTheWait();
    cancelTheWait = afterWaiting(milliseconds, () => doThis(...details));
  };
}

/** '1 note', '3 notes': a number with its word in the right form. */
export const howMany = (number, one, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;
