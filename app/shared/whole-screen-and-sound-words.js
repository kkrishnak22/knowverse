// The browser's words for filling the whole screen and for short game sounds, in plain English.
// Like app/shared/browser-words.js and app/shared/screen-words.js, this is one of the few files
// that use the browser's programmer words; it sits apart so each of those stays short.

import { whenThisHappens } from './browser-words.js';

// ---------- the whole screen ----------

/**
 * Make a change to the page and let the browser morph the pieces from where they were to where
 * they end up (a view transition), so nothing jumps: a panel folding, the lab growing to fill the
 * window. Where the browser can't, or the person asks for less motion, the change just happens.
 */
export function changeSmoothly(pieces, change) {
  const canMorph = globalThis.document?.startViewTransition && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!canMorph) return change();
  pieces.forEach((piece, place) => { piece.style.viewTransitionName = `kv-smooth-${place}`; });
  // While it morphs, frosted-glass blurs are switched off and the rest of the page does not fade
  // (site-look.css, .kv-morphing): redrawing blurs every frame made opening and closing stutter.
  const page = document.documentElement;
  page.classList.add('kv-morphing');
  const morph = document.startViewTransition(change);
  morph.finished.finally(() => {
    pieces.forEach((piece) => { piece.style.viewTransitionName = ''; });
    page.classList.remove('kv-morphing');
  });
}

/**
 * Lay a piece over everything else in the window, or take it back into the page. It goes on the
 * browser's top layer, so nothing on the page (a header, a moving parent) can cover or hold it.
 */
export function layOverTheWholeWindow(thing, yes) {
  if (!thing.showPopover) return;
  if (yes && !thing.matches(':popover-open')) {
    thing.setAttribute('popover', 'manual');
    thing.showPopover();
  }
  if (!yes && thing.hasAttribute('popover')) {
    if (thing.matches(':popover-open')) thing.hidePopover();
    thing.removeAttribute('popover');
  }
}

/** True when this browser lets a page fill the whole screen. */
export const theWholeScreenCanBeUsed = () => Boolean(globalThis.document?.fullscreenEnabled);

/**
 * Show this thing on the whole screen, the way a game does; Esc brings the page back. Gives back
 * a promise of true, or of false when the browser said no (an iPhone, or a page shown inside an app).
 */
export const showOnTheWholeScreen = (thing) => (thing.requestFullscreen ? thing.requestFullscreen().then(() => true, () => false) : Promise.resolve(false));

/** Bring the page back from the whole screen. */
export const leaveTheWholeScreen = () => (document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : Promise.resolve());

/** The thing filling the whole screen now, or nothing. */
export const whatFillsTheWholeScreen = () => globalThis.document?.fullscreenElement || null;

/** Do something every time a thing goes on to or off the whole screen. Gives back a function that stops listening. */
export const whenTheWholeScreenChanges = (doThis) => whenThisHappens('fullscreenchange', doThis, { on: document });

// ---------- short sounds ----------

let soundMaker = null;

/**
 * Play one short soft tone: `pitch` in hertz, for `milliseconds`, starting `after` milliseconds
 * from now. For small game sounds (a tap, a "well done"), played only when the visitor turns sound on.
 */
export function playATone(pitch, milliseconds = 120, { after = 0, loudness = 0.05 } = {}) {
  const Maker = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Maker) return;
  soundMaker ||= new Maker();
  const start = soundMaker.currentTime + after / 1000;
  const end = start + milliseconds / 1000;
  const tone = soundMaker.createOscillator();
  const volume = soundMaker.createGain();
  tone.frequency.value = pitch;
  volume.gain.setValueAtTime(loudness, start);
  volume.gain.exponentialRampToValueAtTime(0.0001, end);
  tone.connect(volume).connect(soundMaker.destination);
  tone.start(start);
  tone.stop(end);
}
