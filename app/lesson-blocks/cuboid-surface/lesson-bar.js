// The lesson's player bar, under the box with the other words, laid out like a video player's:
//   [ the line of time, the chapter's parts in it, the student's turns marked          ]
//   [ ⏮ ▶ ⏭  0:42 / 3:37   what is happening now   Show me · Continue   CC  ⚙  × ]
//   [ the settings row, when ⚙ is pressed: speed and the voice's language              ]
// "What is happening now" is the chapter's name, or at a stop "Your turn: tap all 6 faces".
// It only shows and reports; lesson-player.js decides.

import { make, makeIcon, showInside } from '../../shared/page-pieces.js';
import { switchLook, setSetting, setText, setHoverText } from '../../shared/browser-words.js';
import { chosenLanguage } from '../../shared/language.js';
import { makeTheProgressBar } from './lesson-progress-bar.js';
import { makeTheLessonSettings, rememberTheVoice } from './lesson-settings.js';

const BACK_TO_THE_START_OF_A_PART = 3; // seconds: "previous" past this goes back to the start of the same part, as in players

/**
 * `chapterLine` is the chapter laid out in time (lesson-timeline.js); `chosen` { speed, voice };
 * `when` holds what each control does: playOrPause, showMe, carryOn, seek(place, seconds),
 * captions(on), speed(times), voice(language), leave.
 * Gives back { bar, showState(state), showMoment(place, seconds), stop }.
 */
export function makeTheLessonBar({ t, chapter, chapterNumber, chapterLine, chosen, when }) {
  let captionsOn = true;
  let now = { place: 0, seconds: 0 };
  const button = (look, label, icon, doThis) => {
    const piece = make('button', { type: 'button', class: `kvc-lesson-button ${look}`, 'aria-label': label, onclick: doThis }, icon);
    setHoverText(piece, label);
    return piece;
  };
  const progress = makeTheProgressBar({ t, chapterLine, whenSeeking: when.seek });
  const settings = makeTheLessonSettings({ t, chosen, when });
  const previous = button('is-previous', t('previous'), makeIcon('skip'), () => when.seek(now.seconds > BACK_TO_THE_START_OF_A_PART ? now.place : Math.max(0, now.place - 1), 0));
  const next = button('', t('next'), makeIcon('skip'), () => when.seek(Math.min(chapter.items.length - 1, now.place + 1), 0));
  const play = button('is-main', t('playOrPause'), makeIcon('pause'), when.playOrPause);
  const words = make('span', { class: 'kvc-lesson-words', 'aria-live': 'polite' });
  const showMe = make('button', { type: 'button', class: 'kvc-lesson-action', onclick: when.showMe }, t('showMe'));
  const carryOn = make('button', { type: 'button', class: 'kvc-lesson-action is-go', onclick: when.carryOn }, makeIcon('play'), t('carryOn'));
  const captions = button('is-captions is-on', t('captions'), make('span', { class: 'kvc-lesson-cc' }, 'CC'), () => {
    captionsOn = !captionsOn;
    switchLook(captions, 'is-on', captionsOn);
    when.captions(captionsOn);
  });
  // the voice's language, one tap away like CC: shows the language it speaks now
  const otherVoice = chosen.voice === 'te' ? 'en' : 'te';
  const voice = button('is-voice', t('voiceSwitch', t('languageNames')[chosen.voice], t('languageNames')[otherVoice]), make('span', { class: 'kvc-lesson-cc' }, chosen.voice.toUpperCase()),
    () => { rememberTheVoice(otherVoice); when.voice(otherVoice); });
  const gear = button('is-settings', t('settings'), makeIcon('settings'), () => {
    const isOpen = settings.flip();
    switchLook(gear, 'is-on', isOpen);
    setSetting(gear, 'aria-expanded', String(isOpen));
  });
  setSetting(gear, 'aria-expanded', 'false');
  const leave = button('', t('leave'), makeIcon('x'), when.leave);
  const bar = make('div', { class: 'kvc-lesson-bar', role: 'group', 'aria-label': t('watch') },
    progress.bar,
    make('div', { class: 'kvc-lesson-row' }, make('span', { class: 'kvc-lesson-moves' }, previous, play, next), progress.time, words, showMe, carryOn, captions, voice, gear, leave),
    settings.row);

  const title = t('chapter', chapterNumber, chapter.title[chosenLanguage()] || chapter.title.en);

  /** Show where the lesson is: { place, paused, takenOver, waitingFor, finished, elsewhere (the lesson's task, when the lab is on another) }. */
  function showState({ place = now.place, paused, takenOver, waitingFor, finished, elsewhere }) {
    now = { ...now, place };
    showInside(play, makeIcon(paused || finished || elsewhere ? 'play' : 'pause'));
    setSetting(play, 'aria-pressed', String(!paused && !elsewhere));
    setText(carryOn.lastChild, t(elsewhere ? 'backToTheLesson' : 'carryOn'));
    if (finished) setText(words, t('done'));
    else if (elsewhere) setText(words, t('elsewhere', elsewhere));
    else if (takenOver) setText(words, t('tookOver'));
    else if (waitingFor) showInside(words, make('strong', {}, `${t('yourTurn')}: `), t(waitingFor.bar));
    else setText(words, title);
    switchLook(bar, 'is-waiting', Boolean(waitingFor) && !finished);
    switchLook(showMe, 'is-shown', Boolean(waitingFor?.showMe) && !takenOver && !finished && !elsewhere);
    switchLook(carryOn, 'is-shown', Boolean(takenOver || elsewhere));
  }

  return {
    bar,
    showState,
    showMoment(place, seconds) {
      now = { place, seconds };
      progress.showMoment(place, seconds);
    },
    stop: progress.stop,
  };
}
