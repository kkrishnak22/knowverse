// The film's full sentences, beside the picture: one line per part, the part playing now is lit,
// and inside it the word being spoken. Clicking a line jumps the film there.

import { make } from '../../shared/page-pieces.js';
import { switchLook, findAllOnPage, scrollIntoSight } from '../../shared/browser-words.js';

/** Gives back { piece, show(b, t) }: show part b, t seconds into it. */
export function makeTheSentences(title, timeline, jumpTo) {
  const lines = timeline.beats.map((beat, b) => make('button', { class: 'film-line', onclick: () => jumpTo(beat.start + 0.01) },
    make('span', { class: 'film-line-number' }, `${String(b + 1).padStart(2, '0')} · ${beat.title.toUpperCase()}`),
    ...beat.captionWords.map((word) => make('span', { class: 'film-word' }, word.text + (word.space ? ' ' : '')))));
  const piece = make('div', { class: 'film-sentences' }, make('h2', { class: 'film-sentences-title' }, title), ...lines);
  const wordsOfEachLine = lines.map((line) => findAllOnPage('.film-word', line));
  let shownBeat = -1;

  function show(b, t) {
    if (b !== shownBeat) {
      lines.forEach((line, i) => switchLook(line, 'on', i === b));
      if (shownBeat >= 0) wordsOfEachLine[shownBeat].forEach((word) => switchLook(word, 'now', false));
      shownBeat = b;
      scrollIntoSight(lines[b]);
    }
    const words = timeline.beats[b].captionWords;
    wordsOfEachLine[b].forEach((span, i) => {
      const next = words[i + 1];
      switchLook(span, 'said', t >= words[i].s);
      switchLook(span, 'now', t >= words[i].s && t < (next ? next.s : words[i].e + 0.35));
    });
  }
  return { piece, show };
}
