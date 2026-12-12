// The bar under a film: the slim line of parts on top, and one row below it with previous, play or
// pause, next and the time on the left, the name of the part playing now in the middle, and
// captions and language on the right. While the film waits to look closer, the middle shows that
// instead (film-look-closer.js). It only shows and reports; the player decides.

import { make } from '../../shared/page-pieces.js';
import { setText, switchLook, putInside } from '../../shared/browser-words.js';
import { makeThePartLine } from './film-part-line.js';

const clockText = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** `when` holds what each control does: playOrPause, previous, next, captions, language, voice, jumpTo(seconds). */
export function makeTheControls(timeline, words, otherLanguage, when) {
  const button = (look, label, icon, doThis) => make('button', { class: `film-button ${look}`, title: label, 'aria-label': label, onclick: doThis }, icon);
  const play = button('film-main', words.play, '▶', when.playOrPause);
  const captions = button('on', words.captions, 'CC', () => switchLook(captions, 'on', when.captions()));
  const language = button('film-language', words.switchLanguage, otherLanguage.toUpperCase(), when.language);
  const voiceSelect = (when.voiceChoices?.length > 1)
    ? make('select', { class: 'film-voice-select', 'aria-label': 'Voice', onchange: (event) => when.voice?.(event.target.value) },
      ...when.voiceChoices.map((choice) => make('option', { value: choice.id, selected: choice.id === when.selectedVoice }, choice.label)))
    : null;
  const time = make('div', { class: 'film-time' });
  const partName = make('div', { class: 'film-part-name' });
  const middle = make('div', { class: 'film-bar-middle' }, partName);
  const partLine = makeThePartLine(timeline, words, when.jumpTo);
  const piece = make('div', { class: 'film-bar' },
    partLine.piece,
    make('div', { class: 'film-bar-row' },
      make('div', { class: 'film-buttons' }, button('', words.previous, '⏮', when.previous), play, button('', words.next, '⏭', when.next), time),
      middle,
      make('div', { class: 'film-buttons' }, ...(voiceSelect ? [voiceSelect] : []), captions, language)));

  let shownBeat = -1;
  function show(T, b, playing) {
    partLine.show(T, b);
    setText(time, `${clockText(T)} / ${clockText(timeline.total)}`);
    setText(play, playing ? '❚❚' : '▶');
    if (b === shownBeat) return;
    shownBeat = b;
    setText(partName, words.partOf(b + 1, timeline.beats.length, timeline.beats[b].title));
  }
  /** While a look-closer moment plays: its own time and whether it plays. */
  function showAMoment(t, length, playing) {
    setText(time, `${clockText(t)} / ${clockText(length)}`);
    setText(play, playing ? '❚❚' : '▶');
  }
  return { piece, show, showAMoment, putInTheMiddle: (thing) => putInside(middle, thing), stop: partLine.stop };
}
