// The screen around a story's film: black bars that slide in, a veil that fades to black (or to
// the glow of the clouds), a big word that punches in, the subtitle, the little program the rover
// is given (one line lit at a time), a dot for each beat, and Pause, Replay and Skip.
//
//   const screen = makeTheStoryScreen(root, { words, beatCount, whenPausePressed, whenReplayPressed, whenSkipPressed })

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { putInside, removeFromPage, showWithAFade, removeLook, addLook, setTheLooks, setSetting, setHoverText, setLookSetting } from '../../shared/browser-words.js';
import { setSeeThrough } from '../../shared/screen-words.js';

const pictureOnly = { 'aria-hidden': 'true' };

/** A big word, letter by letter, each letter with its place (the punch-in animation staggers them). */
function lettersOf(text) {
  let place = 0;
  return String(text).split(' ').flatMap((word, number) => [
    number ? ' ' : null,
    make('span', { class: 'w' }, [...word].map((letter) => make('span', { class: 'c', style: `--i:${place++}` }, letter))),
  ]).filter(Boolean);
}

export function makeTheStoryScreen(root, { words, beatCount, whenPausePressed, whenReplayPressed, whenSkipPressed }) {
  const veil = make('div', { class: 'jst-veil', ...pictureOnly });
  const bigWord = make('div', { class: 'jst-big', ...pictureOnly });
  const starBurst = make('div', { class: 'jst-burst', ...pictureOnly });
  const subtitle = make('p', { class: 'jst-sub', 'aria-live': 'polite' });
  const programLines = make('ol', {});
  const program = make('div', { class: 'jst-prog', ...pictureOnly }, make('small', {}, words('storyProgram')), programLines);
  const dots = make('span', { class: 'jst-dots', ...pictureOnly }, Array.from({ length: beatCount }, () => make('i')));
  const pauseButton = make('button', { class: 'jst-btn', type: 'button', onclick: whenPausePressed });
  const replayButton = make('button', { class: 'jst-btn', type: 'button', 'aria-label': words('storyReplay'), title: words('storyReplay'), onclick: whenReplayPressed }, makeIcon('reset'));
  const skipButton = make('button', { class: 'jst-btn skip', type: 'button', onclick: whenSkipPressed }, words('storySkip'), makeIcon('x'));
  const area = make('div', { class: 'jst', role: 'region', 'aria-label': words('storyLabel') },
    veil,
    make('div', { class: 'jst-bar top', ...pictureOnly }), make('div', { class: 'jst-bar bottom', ...pictureOnly }),
    make('div', { class: 'jst-shout' }, starBurst, bigWord),
    make('div', { class: 'jst-foot' }, program, subtitle),
    make('div', { class: 'jst-ctl' }, dots, pauseButton, replayButton, skipButton));
  putInside(root, area);
  showWithAFade(area, 'on'); // the bars slide in

  let veilNow = 0;
  const screen = {
    showPaused(paused) {
      showInside(pauseButton, makeIcon(paused ? 'play' : 'pause'));
      const label = paused ? words('storyPlay') : words('storyPause');
      setSetting(pauseButton, 'aria-label', label);
      setHoverText(pauseButton, label);
    },
    /** Punch a big word in (tone: '', 'hot' or 'code'). */
    shout(text, tone = '') {
      setTheLooks(bigWord, 'jst-big');
      setTheLooks(starBurst, 'jst-burst');
      showInside(bigWord, ...lettersOf(text));
      showWithAFade(bigWord, 'go'); // drawn once without it first, so the punch-in starts over
      if (tone) addLook(bigWord, tone);
      setTheLooks(starBurst, `jst-burst go ${tone}`);
    },
    markTheBeat(number) {
      [...dots.children].forEach((dot, place) => setTheLooks(dot, place < number ? 'done' : place === number ? 'on' : ''));
    },
    showTheLine: (line) => showInside(subtitle, line),
    showTheProgram: () => addLook(program, 'on'),
    addAProgramLine: (code) => putInside(programLines, make('li', {}, make('code', {}, code))),
    lightTheProgramLine(number) {
      [...programLines.children].forEach((line, place) => setTheLooks(line, place < number ? 'done' : place === number ? 'on' : ''));
    },
    allProgramLinesDone: () => [...programLines.children].forEach((line) => setTheLooks(line, 'done')),
    /** Back to a clean screen, for the start of a run. */
    clear() {
      showInside(programLines);
      showInside(subtitle);
      removeLook(program, 'on');
      setTheLooks(bigWord, 'jst-big');
      setTheLooks(starBurst, 'jst-burst');
    },
    /** The veil: how dark (0 to 1), and in what colour. */
    setTheVeil(darkness, colour = null) {
      if (colour) setLookSetting(veil, 'background', colour);
      veilNow = darkness;
      setSeeThrough(veil, darkness);
    },
    howDarkTheVeilIs: () => veilNow,
    slideOut: () => removeLook(area, 'on'),
    remove: () => removeFromPage(area),
  };
  screen.showPaused(false);
  return screen;
}
