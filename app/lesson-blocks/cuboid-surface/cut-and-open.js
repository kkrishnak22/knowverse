// Step 3 of the cuboid block: the book's scissors. The student cuts along CD, around ADHE and
// around BCGF by tapping those edges. Tapping one of the five folds explains why it stays. When
// all seven cuts are made, the box opens flat into the book's net while the view turns to face
// it, and a slider lets the student fold it back and open it again at their own pace. On the flat
// net each face can be tapped to fill with 1 cm squares, showing why its area is l × b
// (explain-the-area.js); the task is done once all six are explained.

import { make, showInside } from '../../shared/page-pieces.js';
import { setTheValue, valueOf } from '../../shared/browser-words.js';
import { theUserWantsLessMotion } from '../../shared/screen-words.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';
import { CUT_GROUPS, EDGES, FACES } from './box-shape.js';
import { shortestTurnToSee } from './which-way-to-turn.js';
import { makeTheAreaExplainer } from './explain-the-area.js';

const OPENING_TIME = 1800; // milliseconds for the whole box to open
const FACING_THE_NET = { turn: 0, tilt: 0 };
const ALL_CUTS = CUT_GROUPS.flatMap((group) => group.edges);

/** The face that swings open around this fold: of the two faces it joins, the one farther from EFGH. */
function faceThatSwingsAround(edge) {
  const [one, other] = edge.faces.map((id) => FACES.find((face) => face.id === id));
  return one.folds.length > other.folds.length ? one : other;
}

/** Step 3: cut the box open and lay it flat. Gives back what the block needs to show it. */
export function startCuttingOpen({ box, t, redraw, dotted = (words) => words }) {
  const cut = new Set();
  let foldMessage = '';
  let stopMoving = () => {};
  const panel = make('div', { class: 'kvc-step-words' });
  const sayLine = make('p', { class: 'kvc-say', 'aria-live': 'polite' });
  const openSlider = make('input', { type: 'range', min: 0, max: 1, step: 0.01, value: 0, 'aria-label': t('howOpen'), oninput: (change) => { stopMoving(); box.opened = Number(valueOf(change.target)); hasBeenOpened ||= box.opened >= 1; redraw(); showTheWords(); } });

  const allCut = () => cut.size === ALL_CUTS.length;
  const isFlat = () => box.opened >= 1;
  const area = makeTheAreaExplainer({ t, box, redraw: () => { redraw(); sayInTheColumn(); } });
  let hasBeenOpened = false; // the net has lain flat at least once
  let openButton = null; // "Open the box" over the box once every cut is made

  const looks = {
    face: (face) => ({ look: box.opened > 0 ? 'is-coloured' : '', label: box.opened > 0.6 ? `(${face.number})` : '', tiles: area.tilesOn(face), tappable: isFlat() }),
    edge: (edge) => {
      if (!edge.isACut) return { look: 'is-fold', tappable: !edge.isBehind };
      if (cut.has(edge.name)) return { look: 'is-cut' };
      return { look: 'is-to-cut', tappable: !edge.isBehind };
    },
  };

  const onlyHiddenCutsAreLeft = () => !allCut() && box.drawn?.edges.filter((edge) => edge.isACut && !cut.has(edge.name)).every((edge) => edge.isBehind);

  function whatToSayNow() {
    if (isFlat()) return `${t('netMeaning')} ${area.words()}`;
    if (box.opened > 0) return t('opened');
    if (allCut()) return t('allCut');
    if (foldMessage) return foldMessage;
    if (onlyHiddenCutsAreLeft()) return t('cutHiding');
    return cut.size ? t('cutsDone', cut.size) : t('cutIntro');
  }

  /** Open the box all the way, or fold it shut, turning the view to face the net on the way out. */
  function openOrFold(goal) {
    stopMoving();
    const from = { opened: box.opened, ...box.view };
    const to = goal === 1 ? FACING_THE_NET : box.view;
    const moveTo = (share) => {
      box.opened = from.opened + (goal - from.opened) * share;
      if (box.opened >= 1) hasBeenOpened = true;
      box.view = { turn: from.turn + (to.turn - from.turn) * share, tilt: from.tilt + (to.tilt - from.tilt) * share };
      setTheValue(openSlider, box.opened);
      redraw();
    };
    if (theUserWantsLessMotion()) return (moveTo(1), showTheWords());
    stopMoving = playOverTime(OPENING_TIME * Math.abs(goal - from.opened), (share) => moveTo(slowInSlowOut(share)), { whenDone: showTheWords });
  }

  const cutChip = (name) => make('span', { class: `kvc-chip ${cut.has(name) ? 'is-done' : ''}` }, name);
  const groupRow = (group, place) => make('li', { class: group.edges.every((name) => cut.has(name)) ? 'is-done' : '' },
    make('span', {}, place === 0 ? t('cutAlong', group.name) : t('cutAround', group.name)), ' ', group.edges.map(cutChip));

  let saidInTheColumn = '';
  function sayInTheColumn() {
    const words = whatToSayNow();
    if (words !== saidInTheColumn) showInside(sayLine, dotted((saidInTheColumn = words)));
  }

  function showTheWords() {
    saidInTheColumn = '';
    sayInTheColumn();
    showInside(panel,
      sayLine,
      make('ul', { class: 'kvc-cuts' }, CUT_GROUPS.map(groupRow)),
      !allCut() && make('button', { type: 'button', class: 'kvc-quiet', onclick: () => { ALL_CUTS.forEach((name) => cut.add(name)); redraw(); showTheWords(); } }, t('cutAll')),
      allCut() && make('div', { class: 'kvc-done' },
        make('div', { class: 'kvc-choices' },
          make('button', { type: 'button', class: 'kvc-next', onclick: () => openOrFold(1) }, t('openIt')),
          make('button', { type: 'button', class: 'kvc-quiet', onclick: () => openOrFold(0) }, t('foldIt'))),
        make('label', { class: 'kvc-slider' }, make('span', {}, t('howOpen')), openSlider)),
    );
  }

  /** The next edge to cut that faces the student, a drag when the rest are at the back, or nothing once all are cut. */
  function nextMove() {
    if (isFlat()) return area.isBusy() || !area.nextFace() ? null : { kind: 'tap', piece: `face:${area.nextFace().id}` };
    if (allCut() || !box.drawn?.edges) return null;
    const edge = box.drawn.edges.find((one) => one.isACut && !cut.has(one.name) && !one.isBehind);
    if (edge) return { kind: 'tap', piece: `edge:${edge.name}` };
    const uncut = box.drawn.edges.filter((one) => one.isACut && !cut.has(one.name)).map((one) => one.name);
    const turn = shortestTurnToSee(box, 'edges', uncut);
    return { kind: 'drag', way: turn?.way, view: turn?.view };
  }

  function hints() {
    if (!allCut()) return t('cutHints').cutting;
    return box.opened >= 1 ? t('cutHints').net : t('cutHints').opening;
  }

  function whenTapped(pieceKind, name) {
    if (pieceKind === 'face' && isFlat()) return area.whenAFaceIsTapped(name);
    if (pieceKind !== 'edge') return;
    const edge = EDGES.find((one) => one.name === name);
    foldMessage = edge.isACut ? '' : t('keepFold', name, faceThatSwingsAround(edge).name);
    if (edge.isACut) cut.add(name);
    redraw();
    showTheWords();
  }

  showTheWords();
  return {
    panel,
    looks,
    whenTapped,
    whenShown: () => { box.opened = Number(valueOf(openSlider)); showTheWords(); },
    whenTurned: sayInTheColumn,
    waitingFor: () => (isFlat() ? area.words() : null),
    nextMove,
    hints,
    progress: () => (cut.size + (hasBeenOpened ? 3 : 0) + area.explainedCount()) / (ALL_CUTS.length + 3 + FACES.length),
    tallyOverTheBox: () => (isFlat() ? { count: area.explainedCount(), of: FACES.length, what: 'area' } : { count: cut.size, of: ALL_CUTS.length, what: 'cut' }),
    saysWhenStill: () => (allCut() && box.opened < 1 ? t('stageAllCut', ALL_CUTS.length) : null),
    choicesOverTheBox: () => (allCut() && box.opened < 1 ? (openButton ||= make('button', { type: 'button', class: 'kvc-next kvc-go-on', onclick: () => openOrFold(1) }, t('openIt'))) : null),
    stop: () => { stopMoving(); area.stop(); },
  };
}
