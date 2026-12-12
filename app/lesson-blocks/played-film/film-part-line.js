// The slim line under a film: one piece per part, each as long as its part, with a small gap
// between them. Parts already watched are filled, the part playing now fills as it plays.
// Pointing at a piece shows the part's name above it; pressing or dragging jumps there.

import { make } from '../../shared/page-pieces.js';
import { setText, switchLook, setSetting, setLookSetting } from '../../shared/browser-words.js';
import { whenPointed, sizeOf, moveSmoothlyTo } from '../../shared/screen-words.js';

const share = (part, whole) => `${((part / whole) * 100).toFixed(3)}%`;
const between0And1 = (amount) => Math.max(0, Math.min(1, amount));

/** `jumpTo(seconds)` moves the film. Gives back { piece, show(T, b), stop }. */
export function makeThePartLine(timeline, words, jumpTo) {
  const { beats, total } = timeline;
  const pieces = beats.map((beat) => make('div', { class: 'film-part', style: { left: share(beat.start, total), width: share(beat.length, total) } }, make('i', { class: 'film-part-fill' })));
  const knobRail = make('div', { class: 'film-knob-rail' }, make('div', { class: 'film-knob' }));
  const nameAbove = make('div', { class: 'film-part-tip', 'aria-hidden': 'true' });
  const piece = make('div', { class: 'film-track', role: 'slider', 'aria-label': 'Film position', 'aria-valuemin': '0', 'aria-valuemax': String(Math.round(total)), tabindex: '0' },
    make('div', { class: 'film-parts' }, ...pieces), knobRail, nameAbove);

  const secondsAt = (x) => between0And1(x / sizeOf(piece).width) * total;
  function showTheNameOfThePartAt(x) {
    const b = timeline.beatAt(secondsAt(x));
    setText(nameAbove, `${words.part} ${b + 1} · ${beats[b].title}`);
    const width = sizeOf(piece).width;
    const half = sizeOf(nameAbove).width / 2;
    moveSmoothlyTo(nameAbove, Math.max(half, Math.min(width - half, x)) - half, 0);
    switchLook(nameAbove, 'shown', true);
  }

  let dragging = false;
  const stopFollowing = whenPointed(piece, {
    press: (point) => {
      dragging = true;
      jumpTo(secondsAt(point.x));
    },
    move: (point) => {
      showTheNameOfThePartAt(point.x);
      if (dragging) jumpTo(secondsAt(point.x));
    },
    lift: () => (dragging = false),
    leave: () => switchLook(nameAbove, 'shown', false),
  });

  let shownBeat = -1;
  function show(T, b) {
    setLookSetting(knobRail, '--along', between0And1(T / total).toFixed(4));   // a share of the bar, so a resize keeps it right
    setSetting(piece, 'aria-valuenow', Math.round(T));
    setLookSetting(pieces[b], '--filled', between0And1((T - beats[b].start) / beats[b].length).toFixed(4));
    if (b === shownBeat) return;
    shownBeat = b;
    pieces.forEach((part, i) => {
      if (i !== b) setLookSetting(part, '--filled', i < b ? '1' : '0');
      switchLook(part, 'on', i === b);
    });
  }
  return { piece, show, stop: stopFollowing };
}
