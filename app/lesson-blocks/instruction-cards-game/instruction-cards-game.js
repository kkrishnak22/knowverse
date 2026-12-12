// The robot game: the student builds a program by dragging instruction cards into a list, then
// runs it one step at a time. The robot does exactly what each card says — nothing more — which
// is the whole idea of programming, learned by doing it.
//
//   ```kv-robot
//   title: Take the robot to the star
//   .....
//   .>.*.        . floor   # wall   * star   > < ^ v the robot (and the way it faces)
//   .....
//   ---
//   title: Go around the wall
//   ...
//   ```

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { addLook, removeLook, switchLook, setText, setTheLooks, showPageCodeInside, letItBeUsed, findOnPage, findAllOnPage, playTheLookAgain, afterWaiting } from '../../shared/browser-words.js';
import { moveAndTurn, arrangeInColumns, letItBeDragged, letThingsBeDroppedOn, placeInTheListAt } from '../../shared/screen-words.js';

const INSTRUCTIONS = {
  forward: { label: 'Move forward', icon: 'arrowUp', tip: 'The robot moves one square the way it is facing' },
  left: { label: 'Turn left', icon: 'turnLeft', tip: 'The robot turns left. It stays on the same square' },
  right: { label: 'Turn right', icon: 'turnRight', tip: 'The robot turns right. It stays on the same square' },
};
const ONE_SQUARE_FORWARD = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // facing up, right, down, left
const FACING = { '^': 0, '>': 1, v: 2, '<': 3 };
const SQUARE = 56; // pixels
const GAP = 4;
const TIME_BETWEEN_STEPS = 650; // milliseconds, for "Run all"

/** The levels of a robot block: each has a title, rows of floor and wall, where the robot starts, and the star. */
export function readTheRobotLevels(blockText) {
  return String(blockText).split(/^---\s*$/m).map((part) => {
    const level = { title: '', rows: [], start: { x: 0, y: 0, facing: 1 }, star: null };
    for (const line of part.split('\n').map((raw) => raw.trim()).filter(Boolean)) {
      const title = line.match(/^title:\s*(.*)$/i);
      if (title) {
        level.title = title[1];
        continue;
      }
      const y = level.rows.length;
      [...line].forEach((sign, x) => {
        if (sign in FACING) level.start = { x, y, facing: FACING[sign] };
        if (sign === '*') level.star = { x, y };
      });
      level.rows.push([...line].map((sign) => (sign === '#' ? '#' : '.')));
    }
    return level;
  }).filter((level) => level.rows.length);
}

const ROBOT_DRAWING = '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><path d="M24 3l7 9H17z" fill="#5eead4"/><rect x="9" y="13" width="30" height="27" rx="8" fill="#e7eaf3"/><rect x="14" y="19" width="20" height="10" rx="5" fill="#0b0e17"/><circle cx="19.5" cy="24" r="2.4" fill="#5eead4"/><circle cx="28.5" cy="24" r="2.4" fill="#5eead4"/><rect x="18" y="33" width="12" height="2.6" rx="1.3" fill="#8b93a7"/><rect x="4" y="21" width="5" height="11" rx="2.5" fill="#8b93a7"/><rect x="39" y="21" width="5" height="11" rx="2.5" fill="#8b93a7"/></svg>';
const STAR_DRAWING = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" fill="#fbbf24" stroke="#f59e0b" stroke-width="1"/></svg>';

/** The caption for where the game is, as page code. */
function captionFor(game) {
  const { program, stepsDone, state } = game;
  if (!program.length) return 'The robot is waiting. <b>Drag an instruction</b> into your program (or click it).';
  if (state === 'won') return '<b>You did it!</b> You wrote a program: exact steps, run one at a time.';
  if (state === 'bumped') return '<b>Bump!</b> The robot did exactly what you told it. Click <b>Start again</b> and change your program.';
  if (state === 'ended') return 'The program ended, but the robot is not on the star. It only does what you wrote. <b>Add more steps</b>, then start again.';
  if (stepsDone === 0) return 'Now click <b>Run one step</b>. The robot will do step 1 and nothing else.';
  return `The robot did step ${stepsDone}: <b>${INSTRUCTIONS[program[stepsDone - 1]].label}</b>. ${stepsDone < program.length ? 'Click again for the next step.' : ''}`;
}

/** Do one instruction. The robot turns, moves, or bumps into a wall or the edge. */
function doTheInstruction(game, level, instruction) {
  const robot = game.robot;
  if (instruction === 'left') robot.turns -= 1;
  else if (instruction === 'right') robot.turns += 1;
  else {
    const [across, down] = ONE_SQUARE_FORWARD[((robot.turns % 4) + 4) % 4];
    const isFloor = level.rows[robot.y + down]?.[robot.x + across] === '.';
    if (!isFloor) return 'bumped';
    robot.x += across;
    robot.y += down;
  }
  const isOnTheStar = level.star && robot.x === level.star.x && robot.y === level.star.y;
  if (isOnTheStar) return 'won';
  return game.stepsDone >= game.program.length ? 'ended' : 'stepping';
}

export function openTheRobotGame(where, blockText) {
  const levels = readTheRobotLevels(blockText);
  if (!levels.length) {
    setText(where, 'This game has no levels.');
    return () => {};
  }
  // robot.turns counts quarter turns and keeps growing, so a turn always goes the short way round.
  const game = { level: 0, program: [], stepsDone: 0, robot: null, state: 'build' }; // state: build | stepping | won | bumped | ended
  let stopTheRun = () => {};
  let picked = null; // { instruction } from the cards, or { place } from the program

  const board = make('div', { class: 'kvr-board' });
  const robot = make('div', { class: 'kvr-robot', title: 'The robot. The green tip shows which way it is facing', html: ROBOT_DRAWING });
  const caption = make('div', { class: 'kvr-caption', 'aria-live': 'polite' });
  const programList = make('ol', { class: 'kvr-program', title: 'Your program: the robot runs these steps from top to bottom' });
  const levelWords = make('span', { class: 'kvr-level' });
  const stepButton = make('button', { class: 'kv-next', type: 'button', onclick: () => runOneStep() }, make('span', {}, 'Run one step'), makeIcon('chevron'));
  const runAllButton = make('button', { class: 'btn small-btn', type: 'button', title: 'Run every step, one after another', onclick: () => runAll() }, makeIcon('play'), 'Run all');
  const startAgainButton = make('button', { class: 'btn ghost small-btn', type: 'button', title: 'Put the robot back at the start. Your program stays', onclick: () => backToTheStart() }, makeIcon('undo'), 'Start again');
  const clearButton = make('button', { class: 'btn ghost small-btn', type: 'button', title: 'Remove every step from your program', onclick: () => {
    game.program = [];
    backToTheStart();
  } }, makeIcon('trash'), 'Clear');
  const nextLevelButton = make('button', { class: 'btn primary small-btn hidden', type: 'button', onclick: () => openLevel(game.level + 1) }, 'Next level', makeIcon('arrowRight'));

  const cards = Object.entries(INSTRUCTIONS).map(([instruction, { label, icon, tip }]) => {
    const card = make('button', { class: 'kvr-card', type: 'button', title: `${tip}. Drag it into your program, or click it`, onclick: () => addStep(instruction, game.program.length) },
      makeIcon('grip', 'kvr-grip'), makeIcon(icon), label);
    letItBeDragged(card, instruction, () => (picked = { instruction }));
    return card;
  });
  const cardBox = make('div', { class: 'kvr-palette' }, cards);

  letThingsBeDroppedOn(programList, ({ y }) => {
    if (!picked) return;
    let place = placeInTheListAt(findAllOnPage('li.kvr-step', programList), y);
    if (picked.place == null) addStep(picked.instruction, place);
    else {
      const [moved] = game.program.splice(picked.place, 1);
      if (picked.place < place) place--;
      game.program.splice(place, 0, moved);
      backToTheStart();
    }
    picked = null;
  });

  addLook(where, 'kv-robot');
  showInside(where,
    make('div', { class: 'kvr-stage' },
      make('div', { class: 'kvr-head' }, make('span', { class: 'kv-lab-title' }, makeIcon('target'), make('span', { class: 'kvr-title' })), levelWords),
      make('div', { class: 'kvr-board-wrap' }, board),
      caption),
    make('div', { class: 'kvr-side' },
      make('div', { class: 'kvr-side-head' }, 'Instructions', make('span', {}, 'drag or click')),
      cardBox,
      make('div', { class: 'kvr-side-head' }, 'Your program', make('span', {}, 'runs top to bottom')),
      programList,
      make('div', { class: 'kvr-actions' }, stepButton, runAllButton),
      make('div', { class: 'kvr-actions' }, startAgainButton, clearButton, nextLevelButton)),
  );

  function addStep(instruction, place) {
    game.program.splice(place, 0, instruction);
    backToTheStart();
  }

  function openLevel(number) {
    game.level = (number + levels.length) % levels.length;
    game.program = [];
    const level = levels[game.level];
    setText(findOnPage('.kvr-title', where), level.title || 'Take the robot to the star');
    setText(levelWords, levels.length > 1 ? `Level ${game.level + 1} of ${levels.length}` : '');
    arrangeInColumns(board, level.rows[0].length, SQUARE);
    showInside(board, ...level.rows.flatMap((row, y) => row.map((square, x) => {
      const isTheStar = level.star && level.star.x === x && level.star.y === y;
      const hoverText = square === '#' ? 'A wall. The robot cannot go through it' : isTheStar ? 'The star. Get the robot here' : null;
      return make('div', { class: `kvr-cell ${square === '#' ? 'wall' : ''} ${isTheStar ? 'goal' : ''}`, title: hoverText, html: isTheStar ? STAR_DRAWING : '' });
    })), robot);
    backToTheStart();
  }

  /** The robot goes back to the start; the program stays. */
  function backToTheStart() {
    stopTheRun();
    const start = levels[game.level].start;
    game.robot = { x: start.x, y: start.y, turns: start.facing };
    game.stepsDone = 0;
    game.state = 'build';
    removeLook(robot, 'bump');
    removeLook(robot, 'win');
    drawTheGame();
  }

  function programStep(instruction, place) {
    const { state, stepsDone } = game;
    const looks = `kvr-step ${place === stepsDone && state !== 'build' && state !== 'won' ? 'next' : ''} ${place < stepsDone ? 'done' : ''} ${state === 'bumped' && place === stepsDone - 1 ? 'bad' : ''}`;
    const step = make('li', { class: looks, title: 'Drag to move this step. Click × to remove it' },
      make('span', { class: 'kvr-n' }, place + 1), makeIcon(INSTRUCTIONS[instruction].icon), make('span', { class: 'kvr-t' }, INSTRUCTIONS[instruction].label),
      make('button', { class: 'kvr-x', type: 'button', title: 'Remove this step', 'aria-label': 'Remove this step', onclick: () => {
        game.program.splice(place, 1);
        backToTheStart();
      } }, makeIcon('x')));
    letItBeDragged(step, instruction, () => (picked = { place }));
    return step;
  }

  function drawTheGame() {
    const { program, stepsDone, state, robot: position } = game;
    moveAndTurn(robot, position.x * (SQUARE + GAP) + GAP, position.y * (SQUARE + GAP) + GAP, position.turns * 90);
    showInside(programList, ...(program.length ? program.map(programStep) : [make('li', { class: 'kvr-drop' }, 'Drop instructions here')]));
    const isEmpty = !program.length;
    const isOver = state === 'won' || state === 'bumped' || state === 'ended';
    letItBeUsed(stepButton, !(isEmpty || isOver));
    letItBeUsed(runAllButton, !(isEmpty || isOver));
    letItBeUsed(startAgainButton, !(stepsDone === 0 && state === 'build'));
    letItBeUsed(clearButton, !isEmpty);
    switchLook(cardBox, 'guide', isEmpty);
    switchLook(stepButton, 'guide', !isEmpty && stepsDone === 0 && state === 'build');
    switchLook(nextLevelButton, 'hidden', !(state === 'won' && levels.length > 1));
    showInside(nextLevelButton, game.level + 1 < levels.length ? 'Next level' : 'Play level 1 again', makeIcon('arrowRight'));
    setTheLooks(caption, `kvr-caption ${state}`);
    showPageCodeInside(caption, captionFor(game));
  }

  /** Run the next step. Gives back false when the run is over. */
  function runOneStep() {
    const { program, state } = game;
    if (game.stepsDone >= program.length || state === 'won' || state === 'bumped') return false;
    const instruction = program[game.stepsDone++];
    game.state = doTheInstruction(game, levels[game.level], instruction);
    if (game.state === 'bumped') playTheLookAgain(robot, 'bump');
    if (game.state === 'won') addLook(robot, 'win');
    drawTheGame();
    return game.state === 'stepping';
  }

  function runAll() {
    if (game.state === 'build' && game.stepsDone !== 0) backToTheStart();
    const runTheNextStep = () => {
      if (!runOneStep()) return;
      letItBeUsed(runAllButton, false);
      letItBeUsed(stepButton, false);
      stopTheRun = afterWaiting(TIME_BETWEEN_STEPS, runTheNextStep);
    };
    runTheNextStep();
  }

  openLevel(0);
  return () => stopTheRun();
}
