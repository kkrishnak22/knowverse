// Step 1 of the cuboid block, the book's first question: how many faces, corners and edges does
// a cuboid have? The student picks one kind, guesses first, then taps each one on the box. Parts
// at the back can't be tapped until the box is turned round, so the student finds out for
// themselves that some faces always hide behind the others.
// The words face, corner and edge are dotted and can be pressed: one part of that kind (or all of
// them) is pulled out of the box with a note saying what it is. A tapped part lifts towards the
// student and settles back as its number appears. Until the student guesses, the guess buttons
// sit right over the box and the box waits; when only parts at the back are left, the box says which way to drag (the
// shortest turn) and offers to turn itself; after each kind, a button leads on to the next.

import { make, showInside } from '../../shared/page-pieces.js';
import { shortestTurnToSee } from './which-way-to-turn.js';
import { EVERY_ONE, PIECE_NAME, makeTheLightUpChoice } from './parts-to-show.js';
import { FACES, EDGES, CORNER_LETTERS } from './box-shape.js';

const KINDS = ['faces', 'corners', 'edges'];
const HOW_MANY = { faces: FACES.length, corners: CORNER_LETTERS.length, edges: EDGES.length };
const GUESSES = { faces: [4, 5, 6, 8], corners: [4, 6, 8, 12], edges: [6, 8, 12, 16] };
const PIECE_KIND = { face: 'faces', corner: 'corners', edge: 'edges' };
const ALL_PARTS = FACES.length + CORNER_LETTERS.length + EDGES.length;
const A_SMALL_LIFT = 0.3; // how far a tapped part lifts out, as a share of a full pull

/** The guess buttons for one kind; the chosen one stays marked and all lock once a guess is made. */
function guessButtonsFor(kind, guess, pick) {
  return make('div', { class: 'kvc-choices' }, GUESSES[kind].map((number) => make('button', {
    type: 'button', class: `kvc-choice ${guess === number ? 'is-chosen' : ''}`, disabled: Boolean(guess), onclick: () => pick(number),
  }, String(number))));
}

/** A big "go on" button, like "Now count the corners →". */
const goOnButton = (words, goOn) => make('button', { type: 'button', class: 'kvc-next kvc-go-on', onclick: goOn }, words);

/** What counting shows right over and under the box: the guess, then the next kind to count, and how many are counted so far. */
function whatCountingShowsOverTheBox({ t, kindNow, guessed, found, isDone, guessButtons, countNext }) {
  const madeOnce = {}; // made once each, so a redraw never restarts their glow
  const nextKindButton = (which) => goOnButton(t('countNextKind', t(which).toLowerCase()), () => countNext(which));
  const kindToCountNext = () => isDone(kindNow()) && KINDS.find((which) => !isDone(which));
  function choicesOverTheBox() {
    const kind = kindNow();
    if (!guessed[kind]) return (madeOnce[`guess:${kind}`] ||= guessButtons());
    const nextKind = kindToCountNext();
    return nextKind ? (madeOnce[`next:${nextKind}`] ||= nextKindButton(nextKind)) : null;
  }
  /** How many are counted so far; the total shows only once all are found, so it is not given away. */
  function tallyOverTheBox() {
    const kind = kindNow();
    return guessed[kind] ? { count: found[kind].length, of: isDone(kind) ? HOW_MANY[kind] : undefined, what: kind } : null;
  }
  return { nextKindButton, kindToCountNext, choicesOverTheBox, tallyOverTheBox };
}

/** For the lesson (lesson-remote.js): what the student has done so far, and the moves "Show me" makes for them. */
function whatTheLessonCanDo({ kindNow, guessed, found, onlyHiddenOnesAreLeft, countNext, afterAGuess }) {
  return {
    stateNow: () => ({ kind: kindNow(), guessed: { ...guessed }, found: { faces: [...found.faces], corners: [...found.corners], edges: [...found.edges] }, onlyHiddenOnesAreLeft: onlyHiddenOnesAreLeft() }),
    /** Count this kind next; `withoutAGuess` takes the right number as the guess, so tapping can start at once. */
    getReady(which, { withoutAGuess = false } = {}) {
      if (withoutAGuess && !guessed[which]) guessed[which] = HOW_MANY[which];
      countNext(which);
    },
    guess(which, number) {
      if (guessed[which]) return;
      guessed[which] = number;
      afterAGuess();
    },
  };
}

/** Step 1: count the faces, corners and edges. Gives back what the block needs to show it. */
export function startCounting({ box, t, redraw, goToStep, pullOut, partWords }) {
  let kind = 'faces';
  const guessed = {};
  const found = { faces: [], corners: [], edges: [] };
  const panel = make('div', { class: 'kvc-step-words' });
  let sayLine = null;

  const isDone = (which) => found[which].length === HOW_MANY[which];
  const canTap = (which, name, isBehind) => which === kind && guessed[which] && !isBehind && !found[which].includes(name);

  const isShownOff = (which, name) => Boolean(box.pulledOut?.pieces.has(`${PIECE_NAME[which]}:${name}`));
  const lookOf = (which, name) => `${found[which].includes(name) ? 'is-counted' : ''} ${isShownOff(which, name) ? 'is-shown-off' : ''}`;
  const looks = {
    face: (face) => {
      const place = found.faces.indexOf(face.id);
      return { look: lookOf('faces', face.id), label: place >= 0 ? String(place + 1) : '', tappable: canTap('faces', face.id, face.isBehind) };
    },
    edge: (edge) => ({ look: lookOf('edges', edge.name), tappable: canTap('edges', edge.name, edge.isBehind) }),
    corner: (letter, isBehind) => ({ dot: kind === 'corners' || found.corners.includes(letter) || isShownOff('corners', letter), look: lookOf('corners', letter), tappable: canTap('corners', letter, isBehind) }),
  };

  const clickable = partWords.dotted; // face, corner and edge are dotted: pressing one pulls that part out of the box

  /** The parts of this kind that face the student (in this drawing) and are not counted yet. */
  function visibleButNotCounted(drawn = box.drawn) {
    if (!drawn?.faces || drawn.isUnrolled) return [];
    const visible = {
      faces: drawn.faces.filter((face) => !face.isBehind).map((face) => face.id),
      edges: drawn.edges.filter((edge) => !edge.isBehind).map((edge) => edge.name),
      corners: CORNER_LETTERS.filter((letter) => !drawn.cornerIsBehind(letter)),
    }[kind];
    return visible.filter((name) => !found[kind].includes(name));
  }

  /** True when every part of this kind that faces the student has been counted, but some at the back have not. */
  const onlyHiddenOnesAreLeft = () => Boolean(box.drawn) && !isDone(kind) && visibleButNotCounted().length === 0;

  /** The move the pointing hand shows: the next part to tap, or a drag when the rest are at the back. */
  function nextMove() {
    if (!guessed[kind] || isDone(kind)) return null;
    if (onlyHiddenOnesAreLeft()) {
      const turn = turnToTheHiddenOnes();
      return { kind: 'drag', way: turn?.way, view: turn?.view };
    }
    const [first] = visibleButNotCounted();
    return first ? { kind: 'tap', piece: `${PIECE_NAME[kind]}:${first}` } : null;
  }

  /** The shortest turn that brings an uncounted part round to the front. */
  const turnToTheHiddenOnes = () => shortestTurnToSee(box, kind, EVERY_ONE[kind].filter((name) => !found[kind].includes(name)));

  function hints() {
    if (!guessed[kind]) return t('countHints').guess[kind];
    if (isDone(kind)) return t('countHints').done;
    if (onlyHiddenOnesAreLeft()) return t('countHints').hidden;
    return t('countHints').tap;
  }

  /** The short line over the box saying what the box is waiting for, or nothing. */
  function waitingFor() {
    if (!guessed[kind]) return t('stageGuessFirst', t(kind).toLowerCase());
    if (isDone(kind)) return t('allFound', HOW_MANY[kind], t(kind).toLowerCase(), guessed[kind]);
    if (onlyHiddenOnesAreLeft()) return t('stageTurnIt', t('dragWays')[turnToTheHiddenOnes()?.way || 'right']);
    return t('stageTapThe', t(kind).toLowerCase());
  }

  function whatToSayNow() {
    if (!guessed[kind]) return t('guessAsk', t(kind).toLowerCase());
    if (isDone(kind)) return t('allFound', HOW_MANY[kind], t(kind).toLowerCase(), guessed[kind]);
    if (onlyHiddenOnesAreLeft()) return t('hiding', t(kind).toLowerCase());
    if (found[kind].length === 0) return t('tapNow', t('one')[kind]);
    return t('countedSoFar', found[kind].length, t(kind).toLowerCase(), t('one')[kind]);
  }

  const countNext = (which) => { kind = which; showTheWords(); redraw(); };
  const kindButton = (which) => make('button', {
    type: 'button',
    class: `kvc-choice is-kind-${which} ${which === kind ? 'is-chosen' : ''} ${isDone(which) ? 'is-done' : ''}`,
    onclick: () => countNext(which),
  }, t(which), make('span', { class: 'kvc-tally' }, String(found[which].length)));

  const guessButtons = () => guessButtonsFor(kind, guessed[kind], (number) => { guessed[kind] = number; showTheWords(); redraw(); });
  const overTheBox = whatCountingShowsOverTheBox({ t, kindNow: () => kind, guessed, found, isDone, guessButtons, countNext });

  function showTheWords() {
    const everythingCounted = KINDS.every(isDone);
    const nextKind = overTheBox.kindToCountNext();
    showInside(panel,
      make('p', {}, clickable(t('countIntro'))),
      make('div', { class: 'kvc-choices' }, KINDS.map(kindButton)),
      make('p', { class: 'kvc-explain' }, clickable(t('whatIs')[kind])),
      makeTheLightUpChoice(t, partWords.howTheyLightUp(), (choice) => { partWords.chooseHowTheyLightUp(choice); showTheWords(); partWords.showMe(kind); }),
      make('div', { class: `kvc-guess-area ${guessed[kind] ? '' : 'needs-you'}` },
        sayLine = make('p', { class: `kvc-say ${isDone(kind) ? 'is-good' : ''}`, 'aria-live': 'polite' }, clickable(whatToSayNow())),
        guessed[kind] ? guessButtons() : make('p', { class: 'kvc-guess-pointer' }, t('guessOverTheBox'))),
      nextKind && overTheBox.nextKindButton(nextKind),
      everythingCounted && make('div', { class: 'kvc-done' },
        make('p', {}, make('strong', {}, t('countSummary'))),
        make('p', {}, t('bookQuestion')),
        make('button', { type: 'button', class: 'kvc-next', onclick: () => goToStep('twins') }, t('nextTwins'))),
    );
  }

  function whenTapped(pieceKind, name) {
    const which = PIECE_KIND[pieceKind];
    if (which !== kind || found[which].includes(name)) return;
    found[which].push(name);
    box.justTapped = null; // the lift shows the tap
    pullOut([`${pieceKind}:${name}`], null, { howFar: A_SMALL_LIFT, stay: 0 });
    showTheWords();
  }

  const forTheLesson = whatTheLessonCanDo({ kindNow: () => kind, guessed, found, onlyHiddenOnesAreLeft, countNext, afterAGuess: () => { showTheWords(); redraw(); } });
  showTheWords();
  return {
    ...forTheLesson,
    panel,
    looks,
    whenTapped,
    whenShown: () => { box.opened = 0; showTheWords(); },
    whenTurned: () => showInside(sayLine, clickable(whatToSayNow())),
    waitingFor,
    choicesOverTheBox: overTheBox.choicesOverTheBox,
    tallyOverTheBox: overTheBox.tallyOverTheBox,
    nextMove,
    hints,
    progress: () => KINDS.reduce((sum, which) => sum + found[which].length, 0) / ALL_PARTS,
  };
}
