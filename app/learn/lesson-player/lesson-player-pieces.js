// Pieces of a level (app/learn/lesson-player/lesson-player.js) that stand on their own:
//   chaptersOfTheLesson   the lesson's chapters (the idea, try it, remember, explain it, exam)
//   countDownOn           a ring that fills on a button, then does something (anything the user does stops it)
//   listenButton          the Listen button that plays a chapter's recorded voice
//   showTheLevelComplete  the "Level complete" card with its stars and the next level

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { addLook, removeLook, setLookSetting, setSetting, findOnPage, putOnTopOfThePage, removeFromPage, putTheCursorIn, whenTheUserDoesAnything } from '../../shared/browser-words.js';
import { makeASound } from '../../shared/play-recordings.js';
import { colorOfNote } from '../../notes/all-notes.js';
import { noteInChosenLanguage } from '../../shared/language.js';
import { splitIntoSections, whatTheNarratorSays, fingerprintOf } from '../../notes/lesson-parts.js';
import { readProgress, starsFor } from '../learner-progress.js';
import { playOverTime } from '../../shared/motion/change-over-time.js';

/** The chapters of a lesson, in order, from its ## sections (the intro belongs to the idea). */
export function chaptersOfTheLesson(lesson, words) {
  const sections = splitIntoSections(lesson.body);
  const chapters = [
    { key: 'see', star: 'idea', title: words('chIdea'), text: [sections.intro, sections.see].filter(Boolean).join('\n\n') },
    { key: 'play', star: 'try', title: words('chTry'), text: sections.play },
    { key: 'remember', title: words('chRemember'), text: sections.remember },
    { key: 'explain', title: words('chExplain'), text: sections.explain },
    { key: 'exam', title: words('chExam'), text: sections.exam },
  ].filter((chapter) => chapter.text && chapter.text.trim());
  if (chapters.length) chapters[chapters.length - 1].star ??= 'quiz';
  return chapters;
}

/** Fill a ring on `button` over `duration` milliseconds, then whenDone(). Anything the user does stops it. Gives back stop(). */
export function countDownOn(button, duration, whenDone) {
  addLook(button, 'counting');
  const stop = () => {
    stopTheRing();
    stopListening();
    removeLook(button, 'counting');
    setLookSetting(button, '--k', ''); // nothing: the look's own value again
  };
  const stopTheRing = playOverTime(duration, (share) => setLookSetting(button, '--k', share.toFixed(3)), { whenDone: () => {
    stop();
    whenDone();
  } });
  const stopListening = whenTheUserDoesAnything(stop);
  return stop;
}

/** The recordings that say exactly this chapter's words (none if the words changed since recording). */
function clipsFor(chapter, lesson, voice) {
  const sections = splitIntoSections(lesson.body);
  const keys = chapter.key === 'see' ? ['intro', 'see'] : [chapter.key];
  return keys
    .map((key) => [key, voice?.parts?.[key]])
    .filter(([key, clip]) => clip && clip.key === fingerprintOf(whatTheNarratorSays(sections[key] || '')))
    .map(([, clip]) => `notes/${voice.dir ? `${voice.dir}/` : ''}${clip.file}`);
}

/**
 * A Listen button that plays the chapter's recordings one after another, or null when there are
 * none. whenFinished() runs after the last one. Gives back { button, stop } .
 */
export function listenButton(chapter, lesson, voice, words, whenFinished) {
  const addresses = clipsFor(chapter, lesson, voice);
  if (!addresses.length) return null;
  const button = make('button', { class: 'btn small lv-listen', type: 'button', 'aria-pressed': 'false', onclick: () => whenClicked() });
  const showPlaying = (playing) => {
    setSetting(button, 'aria-pressed', String(playing));
    showInside(button, makeIcon(playing ? 'pause' : 'play'), playing ? words('listenPause') : words('listen'));
  };
  let playingNow = null;
  let place = 0;
  const playClip = () => {
    playingNow = makeASound(addresses[place], { whenItEnds: () => {
      if (++place < addresses.length) return playClip();
      playingNow = null;
      showPlaying(false);
      whenFinished();
    } });
    playingNow.play().then((plays) => showPlaying(plays));
  };
  const whenClicked = () => {
    if (playingNow?.isPlaying()) return void (playingNow.pause(), showPlaying(false));
    if (playingNow) return void (playingNow.play(), showPlaying(true));
    place = 0;
    playClip();
  };
  showPlaying(false);
  return { button, stop: () => playingNow?.pause() };
}

/**
 * Show the "Level complete" card. `next` is the next level's note (or null), `kicker` the small
 * words above the title. With a next level, it starts by itself after `waitBeforeNext` ms.
 * Gives back a function that takes the card away.
 */
export function showTheLevelComplete(lesson, { next, kicker, mapAddress, words, waitBeforeNext, goTo }) {
  const stars = starsFor(readProgress().levels[lesson.id]);
  const nextButton = next && make('a', { class: 'btn primary lv-next', href: `#/learn/${next.id}` }, makeIcon('play'), words('nextLevel', noteInChosenLanguage(next).title));
  const card = make('div', { class: 'lv-done', role: 'dialog', 'aria-modal': 'true', 'aria-label': words('levelComplete') },
    make('div', { class: 'lv-done-card', style: { '--c': colorOfNote(lesson) } },
      make('span', { class: 'lv-done-kicker' }, kicker),
      make('h2', {}, words('levelComplete')),
      make('div', { class: 'lv-done-stars', 'aria-label': words('starsOf', stars) }, [0, 1, 2].map((star) => make('span', { class: `lv-star ${star < stars ? 'on' : ''}`, style: { '--i': star } }, makeIcon('star')))),
      make('p', { class: 'lv-done-title' }, noteInChosenLanguage(lesson).title),
      make('div', { class: 'lv-done-actions' },
        nextButton || make('a', { class: 'btn primary', href: mapAddress }, makeIcon('star'), words('allDone')),
        make('a', { class: 'btn', href: mapAddress }, makeIcon('graph'), words('backToMap')))));
  putOnTopOfThePage(card);
  putTheCursorIn(nextButton || findOnPage('.btn.primary', card));
  const stopTheCountdown = nextButton ? countDownOn(nextButton, waitBeforeNext, () => goTo(`#/learn/${next.id}`)) : () => {};
  return () => {
    stopTheCountdown();
    removeFromPage(card);
  };
}
