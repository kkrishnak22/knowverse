// The theatre: the film player grows out of the card or chip that was clicked and fills the room
// under the site's top bar. Esc or ✕ shrinks it back into where it came from. Switching the
// language starts the player again in the other language, at the same part. When the window
// changes size while it is open, the theatre changes with it.

import { make } from '../../shared/page-pieces.js';
import { findOnPage, putOnTopOfThePage, removeFromPage, whenClicked, whenKeyPressed, addLook, removeLook, putTheCursorIn, afterWaiting } from '../../shared/browser-words.js';
import { whereOnScreen, moveAndStretch, theWindowSize, placeAndSize, whenTheWindowSizeChanges } from '../../shared/screen-words.js';
import { openThePlayer } from './film-player.js';
import { FILM_WORDS } from './film-words.js';

const GROW_TIME = 420; // milliseconds, as in played-film.css
const MARGIN = 12;

/** Where the theatre goes: everything under the top bar, with a small margin. */
function theRoomUnderTheTopBar() {
  const topBar = findOnPage('.topbar');
  const top = (topBar ? whereOnScreen(topBar).bottom : 0) + MARGIN;
  const window = theWindowSize();
  return { left: MARGIN, top, width: window.width - MARGIN * 2, height: window.height - top - MARGIN };
}

/** Shrink (or grow) the theatre so it sits exactly over `thing`. */
function sitOver(theatre, thing, room) {
  const spot = whereOnScreen(thing);
  moveAndStretch(theatre, spot.left - room.left, spot.top - room.top, spot.width / room.width, spot.height / room.height);
}

/**
 * Open film `name` in a theatre grown from `cameFrom`, at part `from`. `heading` is the line at
 * the top. Gives back a function that closes it (it shrinks back first).
 */
export function openTheTheatre(cameFrom, name, { from = 1, language = 'en', heading }) {
  const words = FILM_WORDS[language] || FILM_WORDS.en;
  let room = theRoomUnderTheTopBar();
  const closeButton = make('button', { class: 'film-close', title: words.close, 'aria-label': words.close }, '✕');
  const body = make('div', { class: 'film-theatre-body' });
  const theatre = make('div', { class: 'film-theatre', role: 'dialog', 'aria-label': heading },
  make('header', { class: 'film-theatre-head' }, make('b', {}, heading), closeButton), body);
  placeAndSize(theatre, room);
  sitOver(theatre, cameFrom, room);
  putOnTopOfThePage(theatre);
  whereOnScreen(theatre); // the browser places it over the card first, so the growing shows
  moveAndStretch(theatre, 0, 0, 1, 1);
  addLook(theatre, 'open');

  let stopThePlayer = () => {};
  const startThePlayer = (chosenLanguage, part, voice = '') => {
    stopThePlayer();
    stopThePlayer = openThePlayer(body, name, { from: part, language: chosenLanguage, voice, switchLanguage: startThePlayer });
  };
  startThePlayer(language, from);
  putTheCursorIn(closeButton);

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    stopThePlayer();
    stops.forEach((stop) => stop());
    removeLook(theatre, 'open');
    if (cameFrom.isConnected) sitOver(theatre, cameFrom, room);
    afterWaiting(GROW_TIME, () => removeFromPage(theatre));
    if (cameFrom.isConnected) putTheCursorIn(cameFrom);
  };
  const stops = [
    whenClicked(closeButton, close),
    whenKeyPressed((key) => key.name === 'Escape' && !findOnPage('.film-stage.looking-closer') && close()),   // inside a look-closer moment, Esc is Back
    whenTheWindowSizeChanges(() => {
      room = theRoomUnderTheTopBar();
      placeAndSize(theatre, room);
    }),
  ];
  return close;
}

