// The tea game: the steps for making tea are given, but in the wrong order. The student drags them
// into order and runs them one at a time. The kitchen robot does each step literally (see
// app/lesson-blocks/tea-steps-game/kitchen.js), so the student sees why the order of a program matters and that a
// computer never fixes your steps for you.
//
//   ```kv-tea
//   ```

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { addLook, switchLook, setText, setTheLooks, showPageCodeInside, setDetail, letItBeUsed, findAllOnPage, afterWaiting } from '../../shared/browser-words.js';
import { letItBeDragged, letThingsBeDroppedOn, placeInTheListAt } from '../../shared/screen-words.js';
import { TEA_STEPS, TEA_LEVELS, anEmptyKitchen, doTheTeaStep, lookAtTheCup, KITCHEN_DRAWING } from './kitchen.js';

const TIME_FOR_A_STEP = 1300; // milliseconds: one step's little animation
const TIME_FOR_AN_ACTION = 1100;

/** Show what is in the kettle and the cup on the drawing, as details app/learn/learn.css styles. */
function showTheKitchen(picture, kitchen, state) {
  const { kettle, cup } = kitchen;
  setDetail(picture, 'kwater', kettle.water ? (kettle.hot ? 'hot' : 'cold') : 'none');
  setDetail(picture, 'cwater', cup.water ? (cup.water === 'hot' && cup.leaves ? 'tea' : cup.water) : 'none');
  setDetail(picture, 'leaves', cup.leaves ? (cup.water ? 'wet' : 'dry') : 'none');
  setDetail(picture, 'sugar', cup.sugar && !cup.mixed ? 'yes' : 'no');
  setDetail(picture, 'csteam', cup.water === 'hot' ? 'yes' : 'no');
  setDetail(picture, 'end', state === 'won' ? 'won' : state === 'lost' ? 'lost' : '');
}

/** The caption for where the game is, as page code. */
function captionFor(game) {
  if (game.state === 'won' || game.state === 'lost') return `${lookAtTheCup(game.kitchen, game.level).text}${game.state === 'lost' ? ' Click <b>Start again</b> and change the order.' : ''}`;
  if (game.stepsDone > 0) return `Step ${game.stepsDone}: ${game.lastStep.text}`;
  return game.orderChanged
    ? 'Now click <b>Run one step</b>. The robot will do step 1, exactly as written.'
    : 'These steps are in the <b>wrong order</b>. Drag them into the right order, or run them as they are and see what happens.';
}

export function openTheTeaGame(where) {
  const game = { level: 0, program: [], stepsDone: 0, kitchen: anEmptyKitchen(), state: 'build', orderChanged: false, lastStep: null }; // state: build | running | won | lost
  let stopTheRun = () => {};
  let stopTheAction = () => {};
  let pickedPlace = null;

  const picture = make('div', { class: 'kvt-scene', html: KITCHEN_DRAWING });
  const caption = make('div', { class: 'kvr-caption', 'aria-live': 'polite' });
  const programList = make('ol', { class: 'kvr-program kvt-program' });
  const title = make('span', { class: 'kvr-title' });
  const levelWords = make('span', { class: 'kvr-level' });
  const stepButton = make('button', { class: 'kv-next', type: 'button', title: 'Do the next step, exactly as written', onclick: () => runOneStep() }, make('span', {}, 'Run one step'), makeIcon('chevron'));
  const runAllButton = make('button', { class: 'btn small-btn', type: 'button', title: 'Run every step, one after another', onclick: () => runAll() }, makeIcon('play'), 'Run all');
  const startAgainButton = make('button', { class: 'btn ghost small-btn', type: 'button', title: 'Empty the kettle and the cup. Your order stays', onclick: () => backToTheStart() }, makeIcon('undo'), 'Start again');
  const nextLevelButton = make('button', { class: 'btn primary small-btn hidden', type: 'button', onclick: () => openLevel(game.level + 1) }, 'Next level', makeIcon('arrowRight'));

  letThingsBeDroppedOn(programList, ({ y }) => {
    if (pickedPlace == null) return;
    const place = placeInTheListAt(findAllOnPage('li.kvr-step', programList), y);
    moveStep(pickedPlace, place > pickedPlace ? place - 1 : place);
    pickedPlace = null;
  });

  addLook(where, 'kv-robot');
  addLook(where, 'kv-tea');
  showInside(where,
    make('div', { class: 'kvr-stage' },
      make('div', { class: 'kvr-head' }, make('span', { class: 'kv-lab-title' }, makeIcon('target'), title), levelWords),
      picture,
      caption),
    make('div', { class: 'kvr-side' },
      make('div', { class: 'kvr-side-head' }, 'The program', make('span', {}, 'runs top to bottom')),
      programList,
      make('div', { class: 'kvr-actions' }, stepButton, runAllButton),
      make('div', { class: 'kvr-actions' }, startAgainButton, nextLevelButton)),
  );

  function moveStep(from, to) {
    if (from === to || to < 0 || to >= game.program.length) return;
    const [step] = game.program.splice(from, 1);
    game.program.splice(to, 0, step);
    game.orderChanged = true;
    backToTheStart();
  }

  function openLevel(number) {
    game.level = (number + TEA_LEVELS.length) % TEA_LEVELS.length;
    game.program = [...TEA_LEVELS[game.level].start];
    game.orderChanged = false;
    setText(title, TEA_LEVELS[game.level].title);
    setText(levelWords, `Level ${game.level + 1} of ${TEA_LEVELS.length}`);
    backToTheStart();
  }

  function backToTheStart() {
    stopTheRun();
    game.kitchen = anEmptyKitchen();
    game.stepsDone = 0;
    game.state = 'build';
    game.lastStep = null;
    playTheAction(null);
    drawTheGame();
  }

  /** Play the short animation for one step (tap, flames, tilt, drop, stir), or stop it. */
  function playTheAction(step) {
    stopTheAction();
    setDetail(picture, 'act', '');
    if (!step) return;
    afterWaiting(0, () => setDetail(picture, 'act', step)); // a moment without it, so the same action plays again
    stopTheAction = afterWaiting(TIME_FOR_AN_ACTION, () => setDetail(picture, 'act', ''));
  }

  function programStep(step, place) {
    const { stepsDone, lastStep } = game;
    const isOver = game.state === 'won' || game.state === 'lost';
    const looks = `kvr-step ${place === stepsDone && stepsDone > 0 && !isOver ? 'next' : ''} ${place < stepsDone ? 'done' : ''} ${lastStep?.odd && place === stepsDone - 1 ? 'bad' : ''}`;
    const item = make('li', { class: looks, title: `${TEA_STEPS[step].tip}. Drag to move it` },
      makeIcon('grip', 'kvr-grip'), make('span', { class: 'kvr-n' }, place + 1), make('span', { class: 'kvr-t' }, TEA_STEPS[step].label),
      make('button', { class: 'kvr-x', type: 'button', title: 'Move up', 'aria-label': `Move step ${place + 1} up`, disabled: place === 0, onclick: () => moveStep(place, place - 1) }, makeIcon('arrowUp')),
      make('button', { class: 'kvr-x kvt-down', type: 'button', title: 'Move down', 'aria-label': `Move step ${place + 1} down`, disabled: place === game.program.length - 1, onclick: () => moveStep(place, place + 1) }, makeIcon('arrowUp')));
    letItBeDragged(item, step, () => (pickedPlace = place));
    return item;
  }

  function drawTheGame() {
    const { state, stepsDone, orderChanged, lastStep } = game;
    showTheKitchen(picture, game.kitchen, state);
    showInside(programList, ...game.program.map(programStep));
    const isOver = state === 'won' || state === 'lost';
    letItBeUsed(stepButton, !(isOver || state === 'running'));
    letItBeUsed(runAllButton, !(isOver || state === 'running'));
    letItBeUsed(startAgainButton, stepsDone !== 0);
    switchLook(programList, 'guide', !orderChanged && stepsDone === 0);
    switchLook(stepButton, 'guide', orderChanged && stepsDone === 0);
    switchLook(nextLevelButton, 'hidden', state !== 'won');
    showInside(nextLevelButton, game.level + 1 < TEA_LEVELS.length ? 'Next level' : 'Play level 1 again', makeIcon('arrowRight'));
    setTheLooks(caption, `kvr-caption ${state === 'won' ? 'won' : state === 'lost' ? 'bumped' : lastStep?.odd ? 'ended' : ''}`);
    showPageCodeInside(caption, captionFor(game));
  }

  /** Run the next step. Gives back false when there are no more. */
  function runOneStep() {
    const { program, kitchen } = game;
    if (game.stepsDone >= program.length || game.state === 'won' || game.state === 'lost') return false;
    const step = program[game.stepsDone++];
    setDetail(picture, 'stream', kitchen.kettle.water ? (kitchen.kettle.hot ? 'hot' : 'cold') : 'none');
    game.lastStep = doTheTeaStep(kitchen, step);
    playTheAction(step);
    const wasTheLast = game.stepsDone >= program.length;
    if (wasTheLast) {
      game.state = 'running'; // let the last animation finish, then judge the cup
      stopTheRun = afterWaiting(TIME_FOR_A_STEP, () => {
        game.state = lookAtTheCup(game.kitchen, game.level).win ? 'won' : 'lost';
        drawTheGame();
      });
    }
    drawTheGame();
    return !wasTheLast;
  }

  function runAll() {
    const runTheNextStep = () => {
      if (!runOneStep()) return;
      letItBeUsed(stepButton, false);
      letItBeUsed(runAllButton, false);
      stopTheRun = afterWaiting(TIME_FOR_A_STEP, runTheNextStep);
    };
    runTheNextStep();
  }

  openLevel(0);
  return () => {
    stopTheRun();
    stopTheAction();
  };
}
