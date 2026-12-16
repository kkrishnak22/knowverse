// A guide for every part of Box Lab. Each part (the top bar, the task buttons, the view and zoom
// bar, the box space, the look bar, the task's words) has a small "?" in its corner; pressing it
// opens a bubble next to that part saying what it does and one thing to try. "Guide" in the top bar
// walks through all six in order (Back, Next, Done). The part being explained gets a ring, and
// the × in its corner, Esc or Done closes the bubble. Nothing opens by itself.

import { make, makeIcon, showInside, addAtTheEnd } from '../../shared/page-pieces.js';
import { switchLook, setLookSetting, setSetting, putTheCursorIn } from '../../shared/browser-words.js';
import { whereOnScreen } from '../../shared/screen-words.js';

const GAP = 10; // pixels between a part and its bubble
const BUBBLE_ROOM = 190; // about how tall a bubble is, to choose above or below

/**
 * `sections` is [{ name, piece, dotGoesIn? }] in the order the tour goes (the "?" goes in `dotGoesIn`, or the piece); the words for each are in
 * t('guides')[name] = { title, says, tryThis }. Gives back the bubble, `startTheTour()`,
 * `openIt(yes)` and `isOpen()`.
 */
export function makeTheSectionGuides({ t, block, sections }) {
  const bubble = make('div', { class: 'kvc-guide-bubble', role: 'dialog', 'aria-live': 'polite' });
  let showing = -1; // which section is explained now; -1 for none
  let isATour = false;

  sections.forEach((section, place) => {
    switchLook(section.piece, 'has-a-guide', true);
    addAtTheEnd(section.dotGoesIn || section.piece, make('button', {
      type: 'button', class: 'kvc-guide-dot', 'aria-label': t('guideOpen', t('guides')[section.name].title),
      onclick: () => { isATour = false; explain(place); },
    }, '?'));
  });

  /** Put the bubble under the part (or over it when there is no room below, or inside a tall part). */
  function placeTheBubble(piece) {
    const part = whereOnScreen(piece);
    const lab = whereOnScreen(block);
    const isTall = part.height > lab.height * 0.5;
    const roomBelow = lab.bottom - part.bottom;
    const top = isTall ? part.top - lab.top + 64 : roomBelow > BUBBLE_ROOM ? part.bottom - lab.top + GAP : part.top - lab.top - GAP - BUBBLE_ROOM;
    const left = Math.min(Math.max(part.left - lab.left + 12, 12), lab.width - Math.min(340, lab.width - 24) - 12);
    setLookSetting(bubble, '--x', `${Math.round(left)}px`);
    setLookSetting(bubble, '--y', `${Math.round(Math.max(8, top))}px`);
  }

  function explain(place) {
    sections.forEach((section, at) => switchLook(section.piece, 'is-being-explained', at === place));
    showing = place;
    const { name, piece } = sections[place];
    const words = t('guides')[name];
    const isLast = place === sections.length - 1;
    const goOn = isATour && !isLast
      ? make('button', { type: 'button', class: 'kvc-next', onclick: () => explain(place + 1) }, t('guideNext'))
      : make('button', { type: 'button', class: 'kvc-next', onclick: () => openIt(false) }, t('guideDone'));
    showInside(bubble,
      make('div', { class: 'kvc-guide-head' }, makeIcon('info'), make('strong', {}, words.title),
        isATour && make('span', { class: 'kvc-guide-count' }, t('guideCount', place + 1, sections.length)),
        make('button', { type: 'button', class: 'kvc-guide-close', 'aria-label': t('guideClose'), onclick: () => openIt(false) }, makeIcon('x'))),
      make('p', {}, words.says),
      make('p', { class: 'kvc-guide-try' }, make('strong', {}, t('guideTry')), ' ', words.tryThis),
      make('div', { class: 'kvc-choices' },
        isATour && place > 0 && make('button', { type: 'button', class: 'kvc-quiet', onclick: () => explain(place - 1) }, t('guideBack')),
        goOn));
    placeTheBubble(piece);
    switchLook(bubble, 'is-open', true);
    switchLook(block, 'is-touring', true); // the ? dots show while touring
    setSetting(bubble, 'aria-label', words.title);
    putTheCursorIn(goOn);
  }

  function openIt(yes) {
    if (yes) return explain(Math.max(showing, 0));
    showing = -1;
    sections.forEach((section) => switchLook(section.piece, 'is-being-explained', false));
    switchLook(bubble, 'is-open', false);
    switchLook(block, 'is-touring', false);
  }

  return {
    bubble,
    startTheTour: () => { isATour = true; explain(0); },
    openIt,
    isOpen: () => showing >= 0,
  };
}
