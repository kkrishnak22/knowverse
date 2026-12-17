// The bar along the top of the cuboid lab: its name and how many of the six tasks are done, the
// six tasks in the middle, and the buttons a game has: Guide (a walk round every part), Options
// (the settings panel), Big view and Full screen.
// Big view fills the browser window with the lab, over the page's header and side panels; Full
// screen fills the whole screen. Esc brings the page back. Where the browser says no to the whole
// screen (an iPhone, or the page shown inside an app), Full screen fills the window instead.
// Scrolling the note down to the lab glides the page to it and opens Big view, each time.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { setText, switchLook, setHoverText, setLookSetting, glideUpToTheTop, afterWaiting } from '../../shared/browser-words.js';
import { whenScrolledIntoSight, whereOnScreen, theUserWantsLessMotion } from '../../shared/screen-words.js';
import { showOnTheWholeScreen, leaveTheWholeScreen, whatFillsTheWholeScreen, whenTheWholeScreenChanges, layOverTheWholeWindow, changeSmoothly } from '../../shared/whole-screen-and-sound-words.js';

const GLIDE_TIME = 550; // milliseconds the page takes to glide to the lab before it grows into Big view
// The lab opens when its top rises past this share of the screen. High enough that scrolling back to
// the top of the note takes the lab out of sight again, so the next scroll down opens it again.
const TRIGGER_LINE = 0.4;

/** Make the bar. Gives back the bar, its `middle` (for the tasks), its `buttons` row, `flipTheWholeScreen()`, `leaveIt()`, `showTasksDone(done, of)` and `stop()`. */
export function makeTheLabTopBar({ t, block, openOptions, openGuide }) {
  const doneWords = make('span', { class: 'kvc-done-count' });
  const doneBar = make('span', { class: 'kvc-done-bar-fill' });
  const wholeScreenWords = make('span', {}, t('wholeScreen'));
  const wholeScreenButton = make('button', { type: 'button', class: 'kvc-bar-button', onclick: flipTheWholeScreen }, makeIcon('fit'), wholeScreenWords);
  let fillsTheWindow = false;
  const bigWords = make('span', {}, t('bigView'));
  const bigButton = make('button', { type: 'button', class: 'kvc-bar-button kvc-big-button', title: t('bigViewHint'), onclick: flipTheBigView }, makeIcon('unfold'), bigWords);

  const middle = make('div', { class: 'kvc-bar-middle' }); // the six tasks go here (lab-layout.js)
  const bar = make('div', { class: 'kvc-top-bar' },
    make('div', { class: 'kvc-lab-name' },
      make('strong', {}, t('labTitle')),
      make('span', { class: 'kvc-done-bar', 'aria-hidden': 'true' }, doneBar),
      doneWords),
    middle,
    make('div', { class: 'kvc-bar-buttons' },
      make('button', { type: 'button', class: 'kvc-bar-button', onclick: openGuide, title: t('guideButtonHint') }, makeIcon('info'), make('span', {}, t('guideButton'))),
      make('button', { type: 'button', class: 'kvc-bar-button', title: t('optionsTitle'), onclick: openOptions }, makeIcon('settings'), make('span', {}, t('optionsTitle'))),
      bigButton,
      wholeScreenButton));

  const isOnTheWholeScreen = () => whatFillsTheWholeScreen() === block || fillsTheWindow;

  function showWhetherItIsWhole() {
    const isWhole = isOnTheWholeScreen();
    switchLook(block, 'is-whole-screen', isWhole);
    switchLook(block, 'fills-the-window', fillsTheWindow);
    layOverTheWholeWindow(block, fillsTheWindow);
    const isTheRealWholeScreen = whatFillsTheWholeScreen() === block;
    setText(wholeScreenWords, isTheRealWholeScreen ? t('leaveWholeScreen') : t('wholeScreen'));
    setText(bigWords, fillsTheWindow ? t('leaveBigView') : t('bigView'));
    switchLook(bigButton, 'is-on', fillsTheWindow);
    setHoverText(wholeScreenButton, isTheRealWholeScreen ? t('leaveWholeScreenHint') : t('wholeScreenHint'));
  }

  function leaveIt() {
    const wasBig = fillsTheWindow;
    fillsTheWindow = false;
    if (whatFillsTheWholeScreen() === block) leaveTheWholeScreen();
    if (wasBig) changeSmoothly([block], showWhetherItIsWhole);
    else showWhetherItIsWhole();
  }

  /** Big view: the lab fills the browser window, over the page's header and side panels. */
  function flipTheBigView() {
    if (whatFillsTheWholeScreen() === block) leaveTheWholeScreen();
    fillsTheWindow = !fillsTheWindow;
    changeSmoothly([block], showWhetherItIsWhole); // the lab grows out of its place in the note (and shrinks back)
  }

  function flipTheWholeScreen() {
    if (whatFillsTheWholeScreen() === block) return leaveIt();
    fillsTheWindow = false;
    showOnTheWholeScreen(block).then((itWorked) => {
      fillsTheWindow = !itWorked;
      showWhetherItIsWhole();
    });
  }

  const stopListening = whenTheWholeScreenChanges(showWhetherItIsWhole);
  // Each time the student scrolls down to the lab, the page glides to it and then it opens in Big
  // view. Only on the way down: scrolling up past it from below leaves it in the page.
  let stopTheGlide = () => {};
  const stopWatchingTheScroll = whenScrolledIntoSight(block, () => {
    const cameFromAbove = whereOnScreen(block).top > 0;
    if (!cameFromAbove || isOnTheWholeScreen()) return;
    const smoothly = !theUserWantsLessMotion();
    glideUpToTheTop(block, smoothly);
    stopTheGlide();
    stopTheGlide = afterWaiting(smoothly ? GLIDE_TIME : 0, () => { if (!isOnTheWholeScreen()) flipTheBigView(); });
  }, TRIGGER_LINE);

  return {
    bar,
    middle,
    flipTheWholeScreen,
    leaveIt,
    /** Big view, unless the lab already fills the window or the screen (the lesson opens it). */
    openTheBigView: () => { if (!isOnTheWholeScreen()) flipTheBigView(); },
    showTasksDone(done, of) {
      setText(doneWords, t('tasksDone', done, of));
      setLookSetting(doneBar, '--share', String(done / of));
    },
    buttons: bar.lastChild,
    stop() {
      stopTheGlide();
      stopWatchingTheScroll();
      stopListening();
      leaveIt();
    },
  };
}
