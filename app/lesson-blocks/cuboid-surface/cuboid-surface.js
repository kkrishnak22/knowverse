// The cuboid surface-area block (```kv-cuboid-surface), played as "Box Lab": a short lab of six
// tasks a class can play together, with a goal at the start and "What we found out" at the end
// (no points or levels). The textbook's box, l = 5 cm, b = 3 cm, h = 2 cm, corners A to H, is on
// the left, to drag round, zoom and slide; the task's words are on the right.
//   1. Count: faces, corners and edges, guessing first               (count-the-parts.js)
//   2. Twins: the three pairs of equal faces                         (find-the-twins.js)
//   3. Cut open: the book's cuts, then the net lies flat             (cut-and-open.js)
//   4. Paint: paint every face and see how much paint it takes       (paint-the-box.js)
//   5. Formula: TSA, LSA and the open-top box                        (derive-the-formula.js)
//   6. Compare: same paper, different space, and real boxes          (compare-the-boxes.js)
// The pieces round them are made and laid out in lab-parts.js; the options are game-settings.js.
// Nothing moves until the student does something, and each task keeps its progress when the
// student switches between them.

import { switchLook, removeFromPage, whenKeyPressed, setLookSetting, playTheLookAgain, setSetting, setText, afterWaiting } from '../../shared/browser-words.js';
import { showInside } from '../../shared/page-pieces.js';
import { theUserWantsLessMotion } from '../../shared/screen-words.js';
import { playATone } from '../../shared/whole-screen-and-sound-words.js';
import { keepBetween } from '../../shared/motion/map-camera.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';
import { nextTaskAfter } from './parts-to-show.js';
import { translator } from '../../shared/language.js';
import { drawTheBox } from './box-drawing.js';
import { CUBOID_WORDS } from './cuboid-words.js';
import { READY_VIEWS } from './box-toolbar.js';
import { spotOfAPiece, middleOfThePicture } from './hand-pointer.js';
import { makeTheGameSettings, putTheSettingsOn } from './game-settings.js';
import { makeThePartsOfTheLab } from './lab-parts.js';
import { startCounting } from './count-the-parts.js';
import { startFindingTwins } from './find-the-twins.js';
import { startCuttingOpen } from './cut-and-open.js';
import { startPainting } from './paint-the-box.js';
import { startFormulaBuilder } from './derive-the-formula.js';
import { startComparing } from './compare-the-boxes.js';
import { listenForTurningKeys, followThePointer } from './turning-by-hand.js';

const TURN_PER_PIXEL = 0.01;
const TURNING_TIME = 650;
const STRAIGHT_UP = Math.PI / 2;
const SAYING_TIME = 1600; // how long a short note (like the colour set's name) stays over the box
const TAP_SOUND = 620;

const STEPS = [
  { name: 'count', title: 'stepCount', start: startCounting },
  { name: 'twins', title: 'stepTwins', start: startFindingTwins },
  { name: 'cut', title: 'stepCut', start: startCuttingOpen },
  { name: 'paint', title: 'stepPaint', start: startPainting },
  { name: 'formula', title: 'stepFormula', start: startFormulaBuilder },
  { name: 'compare', title: 'stepCompare', start: startComparing },
];
const FIRST_STEP_WITH_PAIR_COLOURS = 2; // from "Cut open" on, twin faces share a colour

/** The box as the lab starts: the book's size, seen the book's way, closed. */
const aFreshBox = () => ({ size: { l: 5, b: 3, h: 2 }, view: { ...READY_VIEWS.book }, opened: 0, unrollWalls: false, drawn: null, justTapped: null, twinsKnown: false, zoom: 1, shift: { x: 0, y: 0 } });

/** A short line over the box saying what it waits for ("Guess first…", "Tap the faces"), or none. */
function sayOverTheBox(lab, words) {
  if (words) setText(lab.stageMessage, words);
  switchLook(lab.stageMessage, 'is-shown', Boolean(words)); // the words' pill fades in and out
}

/** What the box waits for, said over it: the task's own words, or words made from its next move. */
function wordsOverTheBox(t, step, task) {
  if (task?.waitingFor) return task.waitingFor();
  const move = task?.nextMove?.();
  if (!move) return null;
  if (move.kind === 'drag') return t('stageTurnIt', t('dragWays')[move.way || 'right']);
  return t('stageTapNow')[step.name] || null;
}

/** A note said over the box for a moment, then back to what the box waits for. Gives back `sayForAMoment(words)` and `stop()`. */
function makeAShortNote(say, whatTheBoxWaitsFor) {
  let stopWaiting = () => {};
  return {
    sayForAMoment(words) {
      stopWaiting();
      say(words);
      stopWaiting = afterWaiting(SAYING_TIME, () => say(whatTheBoxWaitsFor()));
    },
    stop: () => stopWaiting(),
  };
}

/** A task's answers to pick (like a guess), under the line over the box, or none. */
function showTheChoicesOverTheBox(lab, task) {
  const choices = task?.choicesOverTheBox?.();
  if (lab.stageChoices.firstChild !== (choices || null)) showInside(lab.stageChoices, choices || []);
  switchLook(lab.stageChoices, 'is-shown', Boolean(choices));
}

/** "Turn it for me" by the line over the box, while the next move is a turn. */
function showTheTurnButton(lab, move, turnTheBoxTo) {
  lab.turnToTheNextPart = move?.view ? () => turnTheBoxTo(move.view) : null;
  switchLook(lab.stageTurnButton, 'is-shown', Boolean(move?.view));
}

/** Esc closes what is open; F flips the whole screen (not while typing). */
function whenALabKeyIsPressed(key, lab, whenEscIsPressed) {
  if (key.name === 'Escape') whenEscIsPressed();
  if ((key.name === 'f' || key.name === 'F') && !key.withControl && !key.cameFrom('input, textarea')) lab.topBar.flipTheWholeScreen();
}

/** The shortest way round from one turn to another, so the box never spins the long way. */
const shortestTurn = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** Open the cuboid lab inside `where`. Gives back a function that closes it. */
export function openTheCuboidSurface(where) {
  const t = translator(CUBOID_WORDS);
  const settings = makeTheGameSettings();
  const box = aFreshBox();
  const tasksDone = new Set();
  let started = {};
  let current = null;
  let currentPlace = 0;
  let isTurning = false;
  let stopTurning = () => {};

  const lab = makeThePartsOfTheLab({ t, box, settings, steps: STEPS, act: {
    goToStep, turnTheBoxTo, redraw, startAgain,
    sizeChanged: () => { redraw(); current?.whenSizeChanged?.(); },
    hintsNow: () => current?.hints?.() || [],
    tasksNow: () => STEPS.map((step) => ({ name: step.name, done: tasksDone.has(step.name) })),
  } });
  showInside(where, lab.block);

  function redraw() {
    box.drawn = drawTheBox(lab.picture, box, current?.looks);
    lab.readout.sayIt();
    lab.sizeCard.keepUpToDate();
    lab.pullOut.placeTheNote();
    lab.takeApart.keepUpToDate();
    showTheGuidance();
  }

  /** The progress bars, "tasks done", the pointing hand and the open hint, as things are now. */
  function showTheGuidance() {
    STEPS.forEach((step, place) => {
      const done = started[step.name]?.progress?.() ?? 0;
      setLookSetting(lab.stepButtons[place], '--done', String(done));
      switchLook(lab.stepButtons[place], 'is-done', done >= 1);
      if (done >= 1 && !tasksDone.has(step.name)) whenATaskIsDone(step.name);
    });
    lab.topBar.showTasksDone(tasksDone.size, STEPS.length);
    switchLook(lab.block, 'shows-pairs', box.twinsKnown || currentPlace >= FIRST_STEP_WITH_PAIR_COLOURS);
    lab.hint.keepUpToDate();
    sayOverTheBox(lab, wordsOverTheBox(t, STEPS[currentPlace], current));
    showTheChoicesOverTheBox(lab, current);
    const move = current?.nextMove?.();
    showTheTurnButton(lab, isTurning ? null : move, turnTheBoxTo);
    if (isTurning || !settings.value('hand')) return lab.hand.showTheNextMove(null);
    const spot = move && (move.kind === 'drag' ? middleOfThePicture() : spotOfAPiece(box.drawn, move.piece));
    lab.hand.showTheNextMove(spot ? { ...move, spot } : null);
  }


  function whenATaskIsDone(name) {
    tasksDone.add(name);
    const isLast = tasksDone.size === STEPS.length;
    const nextName = nextTaskAfter(STEPS.map((step) => step.name), tasksDone, name);
    const nextTask = STEPS.find((step) => step.name === nextName);
    lab.notes.celebrate({ name, isLast, nextTitle: nextTask && t(nextTask.title), goOn: () => (isLast ? lab.endCard.showIt() : goToStep(nextTask.name)) });
  }

  function goToStep(name) {
    current?.stop?.();
    const step = STEPS.find((one) => one.name === name);
    currentPlace = STEPS.indexOf(step);
    lab.pullOut.stop();
    started[name] ||= step.start({ box, t, redraw, goToStep, turnTheBoxTo, pullOut: lab.pullOut.pullOut });
    current = started[name];
    Object.assign(box, { unrollWalls: false, justTapped: null });
    lab.stepButtons.forEach((button, place) => {
      switchLook(button, 'is-chosen', place === currentPlace);
      setSetting(button, 'aria-pressed', String(place === currentPlace));
    });
    current.whenShown?.();
    showInside(lab.wordsSide, current.panel);
    lab.notes.showTheTask(currentPlace, name, STEPS.length);
    lab.notes.hideTheNote();
    playTheLookAgain(lab.wordsSide, 'is-arriving');
    lab.hint.startAgain();
    redraw();
  }

  /** Every task back to the start, the box too; the options stay as the student set them. */
  function startAgain() {
    current?.stop?.();
    Object.values(started).forEach((step) => step.stop?.());
    started = {};
    current = null;
    tasksDone.clear();
    Object.assign(box, aFreshBox());
    lab.endCard.openIt(false);
    goToStep('count');
  }

  /** Turn the box smoothly to this view, the short way round. */
  function turnTheBoxTo(view) {
    stopTurning();
    const from = { ...box.view };
    const to = { turn: shortestTurn(from.turn, view.turn), tilt: view.tilt };
    const moveTo = (share) => {
      box.view = { turn: from.turn + (to.turn - from.turn) * share, tilt: from.tilt + (to.tilt - from.tilt) * share };
      redraw();
    };
    if (theUserWantsLessMotion() || box.isCalm) return (moveTo(1), current.whenTurned?.());
    stopTurning = playOverTime(TURNING_TIME, (share) => moveTo(slowInSlowOut(share)), { whenDone: () => current.whenTurned?.() });
  }

  function turnByHand(sideways, upDown) {
    stopTurning();
    box.justTapped = null;
    lab.toolbar.forgetTheView();
    box.view = { turn: box.view.turn + sideways, tilt: keepBetween(box.view.tilt + upDown, -STRAIGHT_UP, STRAIGHT_UP) };
    redraw();
  }

  /** Esc closes what lies over the lab; with nothing open, it leaves the full screen. */
  function whenEscIsPressed() {
    const covers = [lab.guides, lab.options, lab.startCard, lab.endCard].filter((one) => one.isOpen());
    if (covers.length) return covers.forEach((one) => one.openIt(false));
    lab.topBar.leaveIt();
  }

  function showTheSettings(name) {
    putTheSettingsOn(lab.block, box, settings);
    lab.toolbar.showTheSwitches();
    lab.options.showTheOptions();
    if (current) redraw();
    if (name === 'colourSet') shortNote.sayForAMoment(t('colourSetNow', t('optionChoices')[settings.value('colourSet')]));
  }

  function whenAPieceIsTapped(pieceKind, name) {
    box.justTapped = new Set([`${pieceKind}:${name}`]);
    if (settings.value('sound')) playATone(TAP_SOUND, 70);
    current.whenTapped(pieceKind, name);
  }

  const shortNote = makeAShortNote((words) => sayOverTheBox(lab, words), () => wordsOverTheBox(t, STEPS[currentPlace], current));
  const stops = [
    settings.whenChanged(showTheSettings),
    followThePointer(lab.stageArea, {
      dragBy(sideways, upDown) {
        if (lab.stage.isMoving()) return lab.stage.slideBy(sideways, upDown);
        if (!isTurning) lab.hand.hideWhileTurning();
        isTurning = true;
        turnByHand(sideways * TURN_PER_PIXEL * box.turnSpeed, upDown * TURN_PER_PIXEL * box.turnSpeed);
      },
      dragEnded: () => { isTurning = false; current.whenTurned?.(); showTheGuidance(); },
      tapped: whenAPieceIsTapped,
    }),
    listenForTurningKeys(lab.picture, {
      turnBy: (sideways, upDown) => { turnByHand(sideways, upDown); current.whenTurned?.(); },
      turnToTheBooksView: () => turnTheBoxTo(READY_VIEWS.book),
    }),
    whenKeyPressed((key) => whenALabKeyIsPressed(key, lab, whenEscIsPressed), { on: lab.block }),
  ];

  putTheSettingsOn(lab.block, box, settings);
  goToStep('count');
  return () => {
    stopTurning();
    stops.forEach((stop) => stop());
    shortNote.stop();
    lab.stop();
    Object.values(started).forEach((step) => step.stop?.());
    removeFromPage(lab.block);
  };
}
