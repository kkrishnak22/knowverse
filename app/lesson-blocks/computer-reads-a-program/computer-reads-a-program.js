// "The computer reads your program": a flat picture of a computer that takes one line at a time.
// Each click of "Next step" does one small thing — read a line, show words on the screen, or
// write a value in memory — so the student sees the read → do → next rhythm of every program.
// The steps come from really running the code (app/lesson-blocks/python-runner/run-python-step-by-step.js), so any simple program works.
//
//   ```kv-machine
//   #! title: The computer reads one line at a time
//   print("Boil water")
//   price = 40
//   ```

import { make, showInside, makeIcon, makeSafeForThePage, whenItComesIntoView, whenTheUserReachesFor } from '../../shared/page-pieces.js';
import { addLook, removeLook, switchLook, setText, showPageCodeInside, setHoverText, letItBeUsed, findOnPage } from '../../shared/browser-words.js';
import { whereOnScreen } from '../../shared/screen-words.js';
import { createFlights } from '../../shared/motion/flying-copies.js';
import { colourThePythonLine } from '../python-runner/code-editor.js';
import { runStepByStep, pythonIsDownloaded } from '../python-runner/run-python-step-by-step.js';
import { readTheCodeBlock, inputsFrom } from '../python-runner/read-a-code-block.js';
import { smallStepsOf, captionForTheStep, wordsForTheNextButton } from './steps.js';

/** One part of the computer (processor, memory, screen): a label with smaller words, then what it shows. */
const partOfTheComputer = (look, hoverText, icon, name, smaller, ...inside) =>
  make('div', { class: `kvm-part ${look}`, title: hoverText }, make('div', { class: 'kvm-label' }, makeIcon(icon), name, make('span', {}, smaller)), ...inside);

/** Everything the computer holds after the small steps up to `shown`: the line it reads, memory and screen. */
function whatTheComputerHolds(steps, shown) {
  const memory = new Map();
  const screen = [];
  const linesDone = new Set();
  let line = null;
  let reading = '';
  for (const step of steps.slice(0, shown + 1)) {
    if (step.type === 'read') {
      if (line) linesDone.add(line);
      line = step.line;
      reading = step.text;
    } else if (step.type === 'store') memory.set(step.name, step.value);
    else if (step.type === 'print') screen.push(...step.text.split('\n'));
    else if (step.type === 'end') {
      if (line) linesDone.add(line);
      line = null;
      reading = '';
    }
  }
  return { memory, screen, linesDone, line, reading };
}

export function openTheComputer(where, blockText) {
  const { settings, code } = readTheCodeBlock(blockText);
  const lines = code.split('\n');
  let steps = null;
  let shown = -1; // the last small step shown
  let busy = false;
  let closed = false;

  const readingNow = make('div', { class: 'kvm-reader-text' });
  const processor = partOfTheComputer('kvm-cpu', 'Processor: the part of the computer that reads one line and does it', 'cpu', 'Processor', 'reads one line, then does it', readingNow);
  const memoryList = make('div', { class: 'kvm-mem-list' });
  const memory = partOfTheComputer('kvm-mem', 'Memory: where the computer remembers values while the program runs', 'layers', 'Memory', 'remembers values', memoryList);
  const screenWords = make('div', { class: 'kvm-screen-out' });
  const screen = partOfTheComputer('kvm-screen', 'Screen: where the computer shows things to you', 'panel', 'Screen', 'shows output', make('div', { class: 'kvm-monitor' }, screenWords), make('div', { class: 'kvm-stand' }));
  const caption = make('div', { class: 'kvm-caption', 'aria-live': 'polite' }, pythonIsDownloaded() ? 'Getting Python ready…' : 'Point here to start. Python downloads once (about 10 MB).');
  const nextWords = make('span', {}, 'Next step');
  const nextButton = make('button', { class: 'kv-next guide', type: 'button', disabled: true, onclick: () => doTheNextStep() }, nextWords, makeIcon('chevron'));
  const backButton = make('button', { class: 'kv-ctl', type: 'button', title: 'Back one step', 'aria-label': 'Back one step', onclick: () => showStep(shown - 1) }, makeIcon('chevronLeft'));
  const startAgainButton = make('button', { class: 'kv-ctl', type: 'button', title: 'Start again', 'aria-label': 'Start again', onclick: () => showStep(-1) }, makeIcon('undo'));
  const stepCount = make('span', { class: 'kv-steplabel' });
  const codeLines = lines.map((line, place) => make('div', { class: 'kvm-line', html: `<span class="kvm-num">${place + 1}</span><span class="kvm-src">${colourThePythonLine(line) || ' '}</span>` }));
  const flights = createFlights(where, { look: 'kvm-flying' });

  addLook(where, 'kv-machine');
  showInside(where,
    make('div', { class: 'kvm-stage' },
      make('div', { class: 'kvm-computer' }, processor, make('div', { class: 'kvm-row' }, memory, screen)),
      caption,
      make('div', { class: 'kv-controls' }, startAgainButton, backButton, nextButton, stepCount)),
    make('div', { class: 'kvm-code' },
      make('div', { class: 'kv-lab-head' }, make('span', { class: 'kv-lab-title' }, makeIcon('code'), settings.title || 'The program')),
      make('div', { class: 'kvm-lines' }, codeLines),
      make('p', { class: 'kvm-note' }, 'The computer takes the lines from here, one at a time, top to bottom.')),
  );

  /** A small chip with `words` glides from one part to another. Finishes when it lands. */
  function flyAChip(from, to, words, look = '') {
    if (closed) return Promise.resolve();
    const chip = make('div', { class: `kvm-fly ${look}` }, words);
    return new Promise((landed) => flights.fly(whereOnScreen(from), to, { look: chip, onLand: landed }));
  }

  /** Draw the computer as it is after small step `upTo`, lighting up the part the last step used. */
  function drawTheComputer(upTo) {
    const holds = whatTheComputerHolds(steps, upTo);
    const step = steps[upTo];
    const justDid = (type) => step?.type === type;
    codeLines.forEach((line, place) => {
      const number = place + 1;
      switchLook(line, 'active', number === holds.line);
      switchLook(line, 'done', holds.linesDone.has(number) && number !== holds.line);
      switchLook(line, 'error', justDid('error') && number === step.line);
    });
    showPageCodeInside(readingNow, holds.reading ? colourThePythonLine(holds.reading) : '<span class="kvm-idle">waiting for a line</span>');
    switchLook(processor, 'busy', Boolean(holds.reading));
    showInside(memoryList, ...(holds.memory.size
      ? [...holds.memory].map(([name, value]) => make('div', { class: `kvm-slot ${justDid('store') && step.name === name ? 'flash' : ''}`, title: `The name ${name} points to the value ${value}` }, make('span', { class: 'kvm-name' }, name), make('span', { class: 'kvm-val' }, value)))
      : [make('div', { class: 'kvm-empty' }, 'empty')]));
    const newOnTheScreen = justDid('print') ? step.text.split('\n').length : 0;
    showInside(screenWords, ...(holds.screen.length
      ? holds.screen.map((words, place) => make('div', { class: place >= holds.screen.length - newOnTheScreen ? 'flash' : '' }, words || ' '))
      : [make('div', { class: 'kvm-empty' }, 'nothing yet')]));
    for (const [part, type] of [[processor, 'read'], [memory, 'store'], [screen, 'print']]) switchLook(part, 'lit', justDid(type));
    drawTheButtons(upTo);
  }

  function drawTheButtons(upTo) {
    const theEnd = upTo >= steps.length - 1;
    setText(nextWords, wordsForTheNextButton(steps, upTo));
    showPageCodeInside(caption, upTo < 0 ? `Click <b>${makeSafeForThePage(wordsForTheNextButton(steps, upTo))}</b>. The computer will read the first line.` : captionForTheStep(steps[upTo]));
    setHoverText(nextButton, theEnd ? 'Go back to the start' : 'Do the next small step');
    letItBeUsed(backButton, upTo >= 0);
    letItBeUsed(startAgainButton, upTo >= 0);
    setText(stepCount, upTo < 0 ? `${lines.filter((line) => line.trim()).length} lines` : `Step ${upTo + 1} of ${steps.length}`);
  }

  function showStep(number) {
    if (!steps || busy) return;
    shown = Math.max(-1, Math.min(steps.length - 1, number));
    drawTheComputer(shown);
  }

  async function doTheNextStep() {
    if (!steps || busy) return;
    removeLook(nextButton, 'guide');
    if (shown >= steps.length - 1) return showStep(-1);
    busy = true;
    const next = steps[shown + 1];
    if (next.type === 'read') await flyAChip(findOnPage('.kvm-src', codeLines[next.line - 1]), readingNow, next.text);
    else if (next.type === 'print') await flyAChip(readingNow, screenWords, next.text, 'out');
    else if (next.type === 'store') await flyAChip(readingNow, memoryList, `${next.name} = ${next.value}`, 'mem');
    busy = false;
    if (closed) return;
    shown++;
    drawTheComputer(shown);
  }

  async function start() {
    try {
      const run = await runStepByStep(code, { inputs: inputsFrom(settings), whenLoading: (words) => setText(caption, words) });
      if (closed) return;
      steps = smallStepsOf(run, code);
      letItBeUsed(nextButton, true);
      drawTheComputer(-1);
    } catch (error) {
      setText(caption, `Couldn’t start Python: ${error.message}. Check your internet connection and reload.`);
    }
  }

  // Python is a large download: start it only when the student reaches for this block (or at once
  // when it is already downloaded).
  const stopWaiting = (pythonIsDownloaded() ? whenItComesIntoView : whenTheUserReachesFor)(where, start);

  return () => {
    closed = true;
    stopWaiting();
    flights.finishAll();
  };
}
