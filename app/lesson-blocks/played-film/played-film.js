// A ```kv-film block: a played film (a note told as a voiced film, docs/making-played-lessons.md)
// shown on a note page as a poster card or a small chip. Clicking either opens the theatre.
//
//   ```kv-film                      ```kv-film
//   before-you-script               before-you-script
//   look: card                      look: chip
//   length: 4 min                   from: 13
//   ```                             length: 0:30
//                                   ```
// `from` is the part the film starts at (1, the start, if left out). The card shows a still of the
// film, drawn only when it scrolls into view; nothing else loads before a click.

import { make, showInside, whenItComesIntoView } from '../../shared/page-pieces.js';
import { chosenLanguage } from '../../shared/language.js';
import { FILMS } from './all-films.js';
import { FILM_WORDS } from './film-words.js';
import { getTheFilmReady } from './film-loading.js';
import { makeTheStage } from './film-stage.js';
import { openTheTheatre } from './film-theatre.js';
import { readTheFilmBlock } from './film-block-text.js';

export function openTheFilm(where, blockText) {
  const { name, look, from, length } = readTheFilmBlock(blockText);
  const language = chosenLanguage();
  const words = FILM_WORDS[language] || FILM_WORDS.en;
  const known = FILMS[name];
  if (!known) {
    showInside(where, make('p', { class: 'film-missing' }, `There is no film called “${name}” yet.`));
    return () => {};
  }
  const title = known.title[language] || known.title.en;
  let closeTheTheatre = () => {};
  const open = (cameFrom) => {
    closeTheTheatre();
    const heading = from > 1 ? `${title} · ${words.part} ${from}` : title;
    closeTheTheatre = openTheTheatre(cameFrom, name, { from, language, heading });
  };
  const stops = [() => closeTheTheatre()];
  if (look === 'chip') showInside(where, theChip(words, title, from, length, open));
  else showInside(where, theCard(words, title, length, open, name, language, stops));
  return () => stops.forEach((stop) => stop());
}

function theChip(words, title, from, length, open) {
  const chip = make('button', { class: 'film-chip', onclick: () => open(chip) },
    make('i', { 'aria-hidden': 'true' }, '▶'),
    `${from > 1 ? words.watchPart : words.watchTopic}${length ? ` · ${length}` : ''}`,
    make('small', {}, words.fromTheFilm(title)));
  return chip;
}

function theCard(words, title, length, open, name, language, stops) {
  const still = make('div', { class: 'film-card-still', 'aria-hidden': 'true' });
  const card = make('figure', { class: 'film-card' }, still,
    make('span', { class: 'film-card-language' }, `${words.language} · CC`),
    make('button', { class: 'film-card-cover', onclick: () => open(card) },
      make('span', { class: 'film-card-play', 'aria-hidden': 'true' }, '▶'),
      make('span', { class: 'film-card-words' },
        make('b', {}, `${words.watchFirst} ${title}`),
        make('small', {}, [length, words.voiceAndPictures].filter(Boolean).join(' · ')))));
  stops.push(whenItComesIntoView(card, () => drawTheStill(still, name, language, stops)));
  return card;
}

async function drawTheStill(still, name, language, stops) {
  const ready = await getTheFilmReady(name, language);
  if (!ready || !still.isConnected) return;
  const stage = makeTheStage(ready.film, ready.timeline);
  stage.showTheCaptions(false);
  showInside(still, stage.room);
  const { beat, at } = ready.film.posterMoment;
  stage.paintTheMoment(ready.timeline.beats[beat - 1].start + at);
  stops.push(stage.stop);
}
