// The Live Lab: Python on the right, and on the left a 3D picture of what it does to memory.
//   lab     the code can be changed; after each pause in typing it runs again, and the picture
//           moves to the new result
//   watch   the code is fixed; the student clicks "Next step" to run one line at a time, and the
//           code's # comments narrate each line
// Nothing plays by itself: a pulsing button and a caption say what to click. Both share the step
// buttons (first, back, next, play, last) and the "what just happened" caption.
//
//   ```kv-lab            or   ```kv-watch
//   #! title: Your first variable
//   #! inputs: Ravi | 20
//   age = 20   # Python makes the value 20 and sticks the name age on it
//   ```

import { thisScreenCanDraw3D } from '../../shared/screen-words.js';
import { make, showInside, makeIcon, makeSafeForThePage, whenItComesIntoView, whenTheUserReachesFor } from '../../shared/page-pieces.js';
import { addLook, removeLook, setText, setTheLooks, removeFromPage, showPageCodeInside, switchLook, setHoverText, setTheValue, findOnPage, afterWaiting } from '../../shared/browser-words.js';
import { makeACodeEditor } from '../python-runner/code-editor.js';
import { runStepByStep, downloadPython, pythonIsDownloaded } from '../python-runner/run-python-step-by-step.js';
import { readTheCodeBlock, inputsFrom } from '../python-runner/read-a-code-block.js';
import { WHAT_THE_ERROR_MEANS, whatJustHappened } from './explain-each-line.js';

const PAUSE_BEFORE_RUNNING = 650; // milliseconds after the last key press
const withBold = (text) => text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const isATypingMistake = (error) => error?.type === 'SyntaxError' || error?.type === 'IndentationError';

/** The error box's page code: the kind of error, the line, the message and what it means. */
const errorPageCode = (error) =>
  `<b>${error.type}</b>${error.line ? ` on line ${error.line}` : ''}: ${makeSafeForThePage(error.message)}<span>${WHAT_THE_ERROR_MEANS[error.type] || ''}</span>`;

const stepButton = (icon, label, whenClicked) => make('button', { class: 'kv-ctl', type: 'button', title: label, 'aria-label': label, onclick: whenClicked }, makeIcon(icon));

export function openTheLab(where, blockText, { mode = 'lab' } = {}) {
  const { settings, code: firstCode } = readTheCodeBlock(blockText);
  const isWatch = mode === 'watch';
  let run = null; // { steps, error } from runStepByStep
  let stepShown = 0;
  let stopPlaying = null;
  let stopWaitingToRun = () => {};
  let scene = null;
  let closed = false;
  let codeThatRan = null;

  const status = make('span', { class: 'kv-status' }, 'Python not loaded');
  const printed = make('pre', { class: 'kv-console-out' });
  const errorBox = make('div', { class: 'kv-console-err' });
  const caption = make('div', { class: 'kv-caption', 'aria-live': 'polite' });
  const stepCount = make('span', { class: 'kv-steplabel' });
  const slider = make('input', { type: 'range', min: '0', max: '0', value: '0', 'aria-label': 'Step', oninput: (moved) => goToStep(+moved.target.value) });
  const playButton = stepButton('play', 'Play all the steps', () => (stopPlaying ? pause() : play()));
  const nextWords = make('span', {}, 'Next step');
  const nextButton = make('button', { class: 'kv-next guide', type: 'button', title: 'Run the next line', onclick: () => {
    removeLook(nextButton, 'guide');
    if (!run) return;
    if (stepShown >= run.steps.length - 1) startAgain();
    else goToStep(stepShown + 1);
  } }, nextWords, makeIcon('chevron'));
  const changeItHint = !isWatch && make('div', { class: 'kv-edit-hint', title: 'This code is yours to change' }, makeIcon('edit'), 'Change this code. The picture updates.');
  const picture = make('div', { class: 'kv-stage-canvas' });
  // Until the student reaches for the lab it is 'waiting': no spinner, because nothing is loading yet.
  const cover = make('div', { class: `kv-overlay ${pythonIsDownloaded() ? '' : 'waiting'}` }, make('div', { class: 'orbit' }), make('p', {}, pythonIsDownloaded() ? 'Getting Python ready…' : 'Point here to start. Python downloads once (about 10 MB).'));
  const coverWords = findOnPage('p', cover);

  const editor = makeACodeEditor({
    code: firstCode,
    readOnly: isWatch,
    whenChanged: (code) => {
      if (changeItHint) removeFromPage(changeItHint);
      stopWaitingToRun();
      stopWaitingToRun = afterWaiting(PAUSE_BEFORE_RUNNING, () => runTheCode(code, { live: true }));
    },
  });
  const resetButton = !isWatch && make('button', { class: 'btn ghost small-btn', type: 'button', title: 'Put the original code back', onclick: () => {
    editor.changeTheCode(firstCode);
    runTheCode(firstCode, { live: true });
  } }, makeIcon('undo'), 'Reset');

  addLook(where, 'kv-lab');
  addLook(where, isWatch ? 'is-watch' : 'is-lab');
  showInside(where,
    make('div', { class: 'kv-lab-code' },
      make('div', { class: 'kv-lab-head' }, make('span', { class: 'kv-lab-title' }, makeIcon(isWatch ? 'eye' : 'code'), settings.title || (isWatch ? 'Watch it run' : 'Live Lab')), status, resetButton),
      editor.piece,
      changeItHint,
      make('div', { class: 'kv-console', title: 'Everything your program prints appears here' }, make('div', { class: 'kv-console-head' }, 'Output'), printed, errorBox)),
    make('div', { class: 'kv-lab-stage' },
      picture,
      cover,
      make('div', { class: 'kv-hud' },
        stepButton('minus', 'Zoom out', () => scene?.zoomBy(0.85)),
        stepButton('plus', 'Zoom in', () => scene?.zoomBy(1.18)),
        stepButton('fit', 'Reset view', () => scene?.resetView())),
      caption,
      make('div', { class: 'kv-controls' },
        stepButton('undo', 'First step', () => goToStep(0)),
        stepButton('chevronLeft', 'Back one step', () => goToStep(stepShown - 1)),
        nextButton,
        playButton,
        stepButton('skip', 'Last step', () => goToStep((run?.steps.length || 1) - 1)),
        slider,
        stepCount)),
  );

  function showStatus(words, kind = '') {
    setText(status, words);
    setTheLooks(status, `kv-status ${kind}`);
  }

  /** Show the step the lab is on: the line, the picture, the output, the caption and the buttons. */
  function showTheStep(moveThePicture = true) {
    if (!run?.steps.length) return;
    const step = run.steps[stepShown];
    const isTheLast = stepShown === run.steps.length - 1;
    editor.markTheLineRunning(step.line || null);
    scene?.show(step, { instant: !moveThePicture });
    setText(printed, step.out || '');
    switchLook(printed, 'empty', !step.out);
    if (isTheLast && run.error) {
      showPageCodeInside(errorBox, errorPageCode(run.error));
      editor.markTheBrokenLine(run.error.line);
    } else setText(errorBox, '');
    showPageCodeInside(caption, withBold(whatJustHappened(run.steps[stepShown - 1], step, codeThatRan)) || '&nbsp;');
    slider.max = String(run.steps.length - 1);
    setTheValue(slider, String(stepShown));
    setText(nextWords, isTheLast ? 'Start again' : stepShown === 0 ? `Run line ${step.line ?? 1}` : 'Next step');
    setHoverText(nextButton, isTheLast ? 'Go back to the first line' : 'Run the next line');
    setText(stepCount, step.event === 'end' ? `Done · ${run.steps.length - 1} steps` : `Step ${stepShown + 1}/${run.steps.length} · line ${step.line}`);
  }

  function goToStep(number) {
    if (!run) return;
    pause();
    stepShown = Math.max(0, Math.min(run.steps.length - 1, number));
    showTheStep();
  }

  function startAgain() {
    pause();
    scene?.clear();
    stepShown = 0;
    showTheStep(false);
  }

  function play() {
    if (!run) return;
    removeLook(nextButton, 'guide');
    if (stepShown >= run.steps.length - 1) startAgain();
    showInside(playButton, makeIcon('pause'));
    setHoverText(playButton, 'Pause');
    const showTheNextStep = () => {
      if (closed) return;
      if (stepShown >= run.steps.length - 1) return pause();
      stepShown++;
      showTheStep();
      stopPlaying = afterWaiting(isWatch ? 1500 : 850, showTheNextStep);
    };
    stopPlaying = afterWaiting(400, showTheNextStep);
  }

  function pause() {
    stopPlaying?.();
    stopPlaying = null;
    showInside(playButton, makeIcon('play'));
    setHoverText(playButton, 'Play all the steps');
  }

  /** Run the code. While typing (live), a line Python cannot read only marks that line, keeping the last good picture. */
  async function runTheCode(code, { live = false } = {}) {
    if (closed) return;
    try {
      const result = await runStepByStep(code, { inputs: inputsFrom(settings), whenLoading: (words) => showStatus(words) });
      if (closed) return;
      showStatus('Python ready', 'ok');
      addLook(cover, 'hidden');
      if (isATypingMistake(result.error)) {
        editor.markTheBrokenLine(result.error.line);
        showPageCodeInside(errorBox, errorPageCode(result.error));
        return;
      }
      codeThatRan = code;
      run = result;
      pause();
      if (isWatch) startAgain(); // wait at the first line: the student runs it with "Next step"
      else {
        stepShown = run.steps.length - 1; // live: the picture moves from the old result to the new one
        showTheStep(live);
      }
    } catch (error) {
      showStatus('Python failed to load', 'warn');
      setText(coverWords, `Couldn’t start Python: ${error.message}. Check your internet connection and reload.`);
    }
  }

  async function start() {
    removeLook(cover, 'waiting');
    const { makeTheMemoryPicture } = await import('../memory-picture/memory-picture.js');
    if (closed) return;
    scene = thisScreenCanDraw3D() ? makeTheMemoryPicture(picture) : null; // without 3D the code and output still work
    setText(coverWords, pythonIsDownloaded() ? 'Running…' : 'Loading Python (one-time download, about 10 MB)…');
    try {
      await downloadPython((words) => showStatus(words));
    } catch {
      /* runTheCode() reports the failure */
    }
    runTheCode(editor.code());
  }

  // Python and the 3D picture are large: start them only when the student reaches for the lab
  // (or at once when Python is already downloaded).
  const stopWaiting = (pythonIsDownloaded() ? whenItComesIntoView : whenTheUserReachesFor)(where, start);

  return () => {
    closed = true;
    stopWaiting();
    pause();
    stopWaitingToRun();
    scene?.throwAway();
  };
}
