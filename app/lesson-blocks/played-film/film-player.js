// The film player: the full sentences on the left, the picture on the right with its bar right
// under it, exactly as wide as the picture.
// One clock runs the film. While a part's voice is playing the film follows the voice (never the
// other way round), so no word is ever out of step; between voices it runs on the frame loop.
// When the film is paused, nothing runs at all.

import { make, showInside } from '../../shared/page-pieces.js';
import { whenKeyPressed, whenClicked, addLook, putInside, announce } from '../../shared/browser-words.js';
import { sizeOf } from '../../shared/screen-words.js';
import { frameLoop, MOVING, RESTING } from '../../shared/motion/frame-loop.js';
import { getTheFilmReady } from './film-loading.js';
import { makeTheStage } from './film-stage.js';
import { makeTheSentences } from './film-sentences.js';
import { makeTheControls } from './film-controls.js';
import { makeAPanelDivider } from '../../shared/panel-divider.js';
import { FILM_WORDS } from './film-words.js';
import { makeTheLookCloser } from './film-look-closer.js';

/**
 * Play film `name` inside `where`, from part `from` (1 is the start). `switchLanguage(language, part)`
 * is called when the learner asks for the other language. Gives back a function that stops everything.
 */
export function openThePlayer(where, name, { from = 1, language = 'en', voice = '', switchLanguage }) {
  const words = FILM_WORDS[language] || FILM_WORDS.en;
  let stop = () => {};
  let closed = false;
  showInside(where, make('div', { class: 'film-waiting' }, words.loading));
  getTheFilmReady(name, language, { withVoices: true, voice }).then((ready) => {
    if (closed) return ready?.voices.forEach((v) => v.forget());
    stop = playTheFilm(where, ready, words, { from, switchLanguage });
  });
  return () => {
    closed = true;
    stop();
  };
}

function playTheFilm(where, { film, title, timeline, voices, language, voice, voiceChoices }, words, { from, switchLanguage }) {
  const beats = timeline.beats;
  let T = Math.max(0, beats[Math.min(beats.length, from) - 1].start + 0.01);
  let playing = false;
  let lastVoiceTime = -1;
  let captionsOn = true;

  function jumpTo(seconds) {
    voices.forEach((voice) => voice.pause());
    T = Math.max(0, Math.min(timeline.total, seconds));
    lookCloser.jumpedTo(T);
    draw();
  }
  const { previous, next } = jumpsBetweenParts(timeline, () => T, jumpTo);
  const otherLanguage = language === 'en' ? 'te' : 'en';

  const stage = makeTheStage(film, timeline);
  const sentences = makeTheSentences(title, timeline, jumpTo);
  const controls = makeTheControls(timeline, words, otherLanguage, {
    playOrPause: () => setPlaying(!playing), previous, next,
    captions: () => stage.showTheCaptions((captionsOn = !captionsOn)),
    language: () => switchLanguage?.(otherLanguage, timeline.beatAt(T) + 1),
    voice: (picked) => switchLanguage?.(language, timeline.beatAt(T) + 1, picked),
    voiceChoices, selectedVoice: voice, jumpTo,
  });
  const lookCloser = makeTheLookCloser({ film, stage, timeline, language, words, whenCarriedOn: (goOn) => (goOn ? setPlaying(true) : draw()), whenAMomentMoves: controls.showAMoment });
  controls.putInTheMiddle(lookCloser.row);
  const { bigPlay, divider } = putThePlayerTogether(where, stage, sentences, controls, words);

  function draw() {
    if (lookCloser.isOpen()) return;   // a moment is painting the picture
    const b = stage.paintTheMoment(T);
    sentences.show(b, T - beats[b].start);
    controls.show(T, b, playing);
    keepTheVoiceInStep(b, T - beats[b].start);
  }
  function keepTheVoiceInStep(b, t) {
    voices.forEach((voice, i) => {
      const hasMoreToSay = voice.exists && t >= 0 && (voice.length() === 0 || t < voice.length());
      if (!(playing && i === b && hasMoreToSay)) return voice.isPlaying() && voice.pause();
      if (voice.isPlaying()) return;
      if (Math.abs(voice.timeNow() - t) > 0.05) voice.jumpTo(t);
      voice.play();
    });
  }
  const clock = frameLoop.add((timePassed) => {
    if (!playing) return RESTING;
    const b = timeline.beatAt(T);
    const voice = voices[b];
    const voiceIsMoving = voice?.isPlaying() && voice.timeNow() > 0 && voice.timeNow() !== lastVoiceTime;
    lastVoiceTime = voice?.timeNow() ?? -1;
    const before = T;
    T = Math.min(timeline.total, voiceIsMoving ? beats[b].start + voice.timeNow() : T + Math.min(0.1, timePassed / 1000));
    const wait = lookCloser.waitBetween(before, T);
    if (wait) return stopToLookCloser(wait);
    if (T >= timeline.total) {
      playing = false;
      announce('kv-film-ended', { title });
    }
    draw();
    return playing ? MOVING : RESTING;
  });
  function stopToLookCloser(wait) {
    T = wait.start;
    playing = false;
    draw();
    lookCloser.arrive(wait);
    return RESTING;
  }
  function setPlaying(on) {
    if (lookCloser.isOpen()) return lookCloser.playOrPause();
    if (on && lookCloser.isWaiting()) return lookCloser.leave(true);
    playing = on;
    addLook(bigPlay, 'gone');
    if (on && T >= timeline.total - 0.05) T = 0;
    if (on) clock.wake();
    draw();
  }

  const stops = [
    whenClicked(bigPlay, () => setPlaying(true)),
    listenToTheKeys({ playOrPause: () => setPlaying(!playing), previous, next, back: () => lookCloser.isOpen() && lookCloser.goBack() }),
    film.startYourTurn(stage.stage, language),
  ];
  draw();
  setPlaying(true);
  return () => {
    playing = false;
    clock.remove();
    voices.forEach((voice) => voice.forget());
    stage.stop();
    controls.stop();
    lookCloser.stop();
    divider.stop();
    stops.forEach((stopIt) => stopIt());
  };
}

/** Going to the part before (or the start of this one, once it has played a while) and the part after. */
function jumpsBetweenParts(timeline, now, jumpTo) {
  const beats = timeline.beats;
  const startOfPart = (b) => beats[Math.max(0, Math.min(beats.length - 1, b))].start + 0.01;
  const previous = () => {
    const b = timeline.beatAt(now());
    jumpTo(now() - beats[b].start > 1.5 ? startOfPart(b) : startOfPart(b - 1));
  };
  const next = () => jumpTo(startOfPart(timeline.beatAt(now()) + 1));
  return { previous, next };
}

/** Sentences left, a line to drag between them, the picture right with its bar under it, and a big ▶ on the picture. */
function putThePlayerTogether(where, stage, sentences, controls, words) {
  const bigPlay = make('button', { class: 'film-big-play', 'aria-label': words.play }, make('i', {}, '▶'));
  putInside(stage.stage, bigPlay);
  const body = make('div', { class: 'film-body' });
  const divider = makeAPanelDivider({ page: body, panel: sentences.piece, side: 'left', lookSetting: '--film-sentences-width', narrowest: 200,
    widest: () => sizeOf(body).width - 420, rememberAs: 'filmSentencesWidth', label: words.dragToResize, look: 'film-divider' });
  const pictureWithItsBar = make('div', { class: 'film-frame' }, stage.room, controls.piece);
  putInside(body, sentences.piece, divider.piece, make('div', { class: 'film-picture-side' }, pictureWithItsBar));
  showInside(where, make('div', { class: 'film-player' }, body));
  return { bigPlay, divider };
}

/** Space plays or pauses, the arrows go to the part before or after (not while choosing in a menu), Esc goes back out of a look-closer moment. */
function listenToTheKeys({ playOrPause, previous, next, back }) {
  return whenKeyPressed((key) => {
    if (key.cameFrom('select, input, textarea, .panel-divider')) return;
    if (key.name === ' ') {
      key.stopTheUsualAction();
      playOrPause();
    }
    if (key.name === 'ArrowRight') next();
    if (key.name === 'ArrowLeft') previous();
    if (key.name === 'Escape') back();
  });
}
