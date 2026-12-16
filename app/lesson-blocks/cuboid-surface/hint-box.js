// "Need a hint?" for the cuboid block. Each press gives the next of three hints for what the
// student is doing now, from a gentle nudge to nearly the answer, and plays the pointing hand
// again. The hint slides open under the picture and closes with "Got it".

import { make, makeIcon, showInside } from '../../shared/page-pieces.js';
import { setText, switchLook, letItBeUsed } from '../../shared/browser-words.js';

/**
 * Make the hint button and box. `hintsNow()` gives the three hints for this moment, and
 * `whenAsked()` runs on every press (to play the hand again).
 */
export function makeTheHintBox({ t, hintsNow, whenAsked, dotted = (words) => words }) {
  let hintsGiven = 0;
  const words = make('p', { class: 'kvc-hint-words', 'aria-live': 'polite' });
  const counter = make('span', { class: 'kvc-hint-count' });
  const box = make('div', { class: 'kvc-hint' },
    make('div', { class: 'kvc-hint-inner' },
      makeIcon('info', 'kvc-hint-icon'),
      make('div', {}, counter, words),
      make('button', { type: 'button', class: 'kvc-quiet', onclick: closeIt }, t('hintClose'))));
  const buttonWords = make('span', {}, t('hintAsk'));
  const button = make('button', { type: 'button', class: 'kvc-quiet kvc-hint-button', onclick: giveAHint }, makeIcon('sparkles'), buttonWords);

  function showTheHint() {
    const hints = hintsNow();
    if (!hintsGiven || !hints.length) return;
    const place = Math.min(hintsGiven, hints.length) - 1;
    setText(counter, t('hintCount', place + 1, hints.length));
    showInside(words, dotted(hints[place]));
    setText(buttonWords, place + 1 < hints.length ? t('hintMore') : t('hintAsk'));
    letItBeUsed(button, place + 1 < hints.length);
  }

  function giveAHint() {
    hintsGiven += 1;
    switchLook(box, 'is-open', true);
    showTheHint();
    whenAsked();
  }

  function closeIt() {
    hintsGiven = 0;
    switchLook(box, 'is-open', false);
    setText(buttonWords, t('hintAsk'));
    letItBeUsed(button, true);
  }

  return { button, box, startAgain: closeIt, keepUpToDate: showTheHint };
}
