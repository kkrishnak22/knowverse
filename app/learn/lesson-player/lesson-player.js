// A level: one lesson, played like a guided episode instead of a page of tabs.
//
//   openTheLevel(where, lesson, { words, course }) → close
//
// Rover levels (`level: rover`) open the rover game on their mission in level mode: Explain plays,
// the student drives the rover, answers the checkpoint and finishes the level.
// Every other lesson plays chapter by chapter (the idea → try it → remember → explain it → exam,
// from its ## sections): one chapter on screen at a time, one big Next, the recorded voice where
// there is one, and the next chapter comes by itself after the voice when there is nothing to do.
// Stars: the idea (first chapter), trying it (the Play chapter or the game), the last chapter (or
// the game's checkpoint). Finishing shows "Level complete" and offers the next level.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { findOnPage, letItBeUsed, setTheTabTitle, changeTheAddress, whenKeyPressed } from '../../shared/browser-words.js';
import { scrollDownTo } from '../../shared/screen-words.js';
import { rememberChoices } from '../../shared/saved-in-this-browser.js';
import { colorOfNote } from '../../notes/all-notes.js';
import { noteInChosenLanguage, chosenLanguage } from '../../shared/language.js';
import { markdownToPage } from '../../notes/markdown-to-page.js';
import { markPartDone, markLevelDone, rememberLastLevel } from '../learner-progress.js';
import { bringTheBlocksToLife } from '../../lesson-blocks/lesson-blocks-list.js';
import { termifyProse } from '../../notes/underlined-words.js';
import { chaptersOfTheLesson, countDownOn, listenButton, showTheLevelComplete } from './lesson-player-pieces.js';

const WAIT_BEFORE_THE_NEXT_CHAPTER = 3200; // ms after the voice ends (unless the student does something)
const WAIT_BEFORE_THE_NEXT_LEVEL = 6000; // ms on "Level complete" (unless the student does something)

/** A rover level: the rover game on its mission. Gives back close(). */
function openTheRoverLevel(where, lesson, { finish, mapAddress }) {
  showInside(where, make('div', { class: 'lv-loading' }, make('div', { class: 'orbit' }), make('p', {}, noteInChosenLanguage(lesson).title)));
  const gameArea = make('div', { class: 'lv-rover' });
  where.append(gameArea);
  let closeTheGame = null;
  let closed = false;
  import('../../lesson-blocks/rover-game/rover-game.js').then(({ mountRover }) => {
    if (closed) return;
    closeTheGame = mountRover(gameArea, '', {
      mission: lesson.mission - 1,
      onProgress: (part) => {
        markPartDone(lesson.id, part);
        if (part === 'try') markLevelDone(lesson.id, true); // the mission is done; the checkpoint earns the third star
      },
      onFinish: finish,
      onExit: () => changeTheAddress(mapAddress),
    });
  });
  return () => {
    closed = true;
    closeTheGame?.();
  };
}

export function openTheLevel(where, lesson, { words, course }) {
  const levels = course.lessons.filter((one) => !one.placeholder);
  const next = levels[levels.indexOf(lesson) + 1] || null;
  const mapAddress = `#/learn/${course.course.id}`;
  const chapterNote = course.modules.find((chapter) => chapter.lessons.includes(lesson))?.module;
  const kicker = `${words('levelN', levels.indexOf(lesson) + 1)} · ${noteInChosenLanguage(chapterNote)?.title || ''}`;
  rememberLastLevel(lesson.id);
  rememberChoices({ lastLesson: lesson.id });
  setTheTabTitle(`${noteInChosenLanguage(lesson).title} · ${noteInChosenLanguage(course.course).title}`);
  let finished = false;
  let takeAwayTheCard = () => {};

  function finish() {
    if (finished) return;
    finished = true;
    markLevelDone(lesson.id, true);
    takeAwayTheCard = showTheLevelComplete(lesson, { next, kicker, mapAddress, words, waitBeforeNext: WAIT_BEFORE_THE_NEXT_LEVEL, goTo: changeTheAddress });
  }

  const closeTheLevel = lesson.level === 'rover' && lesson.mission
    ? openTheRoverLevel(where, lesson, { finish, mapAddress })
    : openTheChapters(where, lesson, { words, kicker, mapAddress, finish, isFinished: () => finished });
  return () => {
    finished = true;
    closeTheLevel();
    takeAwayTheCard();
  };
}

/** Every other lesson: chapter by chapter. Gives back close(). */
function openTheChapters(where, lesson, { words, kicker, mapAddress, finish, isFinished }) {
  const shown = noteInChosenLanguage(lesson);
  const chapters = chaptersOfTheLesson(shown, words);
  const voice = chosenLanguage() === 'te' ? lesson.voiceTe : lesson.voice;
  let place = 0;
  let stopTheVoice = () => {};
  let stopTheCountdown = () => {};
  let closeTheBlocks = () => {};

  const dots = make('ol', { class: 'lv-dots', 'aria-label': words('chapters') });
  const stage = make('div', { class: 'lv-stage' });
  const backButton = make('button', { class: 'btn lv-back', type: 'button', onclick: () => showChapter(place - 1) }, makeIcon('chevronLeft'), words('prevChapter'));
  const nextButton = make('button', { class: 'btn primary lv-continue', type: 'button', onclick: () => goOn() });
  showInside(where, make('div', { class: 'lv', style: { '--c': colorOfNote(lesson) } },
    make('header', { class: 'lv-top' },
      make('a', { class: 'icon-btn lv-close', href: mapAddress, title: words('backToMap'), 'aria-label': words('backToMap') }, makeIcon('x')),
      make('div', { class: 'lv-titles' }, make('span', { class: 'lv-kicker' }, kicker), make('strong', {}, shown.title)),
      dots,
      make('a', { class: 'btn ghost lv-notes', href: `#/note/${lesson.id}`, title: words('docViewTitle') }, makeIcon('book'), make('span', {}, words('docView')))),
    chosenLanguage() === 'te' && !lesson.te && make('p', { class: 'lv-lang' }, makeIcon('globe'), words('noTelugish')),
    stage,
    make('footer', { class: 'lv-bottom' }, backButton, nextButton)));

  function stopSpeaking() {
    stopTheVoice();
    stopTheCountdown();
  }

  /** After the voice: when there is nothing to do in this chapter, the next one comes by itself. */
  function whenTheVoiceFinished() {
    if (!findOnPage('.kv-block', stage)) stopTheCountdown = countDownOn(nextButton, WAIT_BEFORE_THE_NEXT_CHAPTER, goOn);
  }

  function drawTheDots() {
    showInside(dots, chapters.map((chapter, number) => make('li', { class: number < place ? 'done' : number === place ? 'now' : '' },
      make('button', { type: 'button', onclick: () => showChapter(number), 'aria-current': number === place ? 'step' : null },
        make('b', {}, number < place ? makeIcon('check') : String(number + 1)), make('span', {}, chapter.title)))));
  }

  function showChapter(number) {
    if (number < 0 || number >= chapters.length) return;
    stopSpeaking();
    closeTheBlocks();
    place = number;
    const chapter = chapters[number];
    const listen = listenButton(chapter, shown, voice, words, whenTheVoiceFinished);
    stopTheVoice = listen?.stop || (() => {});
    const text = make('div', { class: 'prose lv-prose', html: markdownToPage(chapter.text).html });
    showInside(stage, make('section', { class: 'lv-chapter', 'aria-labelledby': 'lv-ch-title' },
      make('div', { class: 'lv-chapter-head' }, make('span', { class: 'lv-chapter-n' }, words('chapterOf', number + 1, chapters.length)), make('h2', { id: 'lv-ch-title' }, chapter.title), listen?.button),
      text));
    termifyProse(text, new Set());
    closeTheBlocks = bringTheBlocksToLife(stage);
    letItBeUsed(backButton, number > 0);
    const isTheLast = number === chapters.length - 1;
    showInside(nextButton, isTheLast ? [makeIcon('star'), words('finishLevel')] : [words('nextChapter', chapters[number + 1].title), makeIcon('arrowRight')]);
    drawTheDots();
    scrollDownTo(stage, 0);
    scrollDownTo(where, 0);
  }

  /** Next: the chapter just finished earns its star; after the last one, the level is complete. */
  function goOn() {
    const chapter = chapters[place];
    if (chapter?.star) markPartDone(lesson.id, chapter.star);
    if (place >= chapters.length - 1) return finish();
    showChapter(place + 1);
  }

  function keyOnTheLevel(key) {
    if (isFinished() || key.withControl || key.cameFrom('input, textarea, [contenteditable]')) return;
    if (key.name === 'ArrowRight') {
      key.stopTheUsualAction();
      goOn();
    }
    if (key.name === 'ArrowLeft') {
      key.stopTheUsualAction();
      showChapter(place - 1);
    }
  }

  const stopListening = whenKeyPressed(keyOnTheLevel);
  if (chapters.length) showChapter(0);
  else showInside(stage, make('div', { class: 'soon-panel big' }, makeIcon('lock'), make('p', {}, words('building'))));
  return () => {
    stopSpeaking();
    closeTheBlocks();
    stopListening();
  };
}
