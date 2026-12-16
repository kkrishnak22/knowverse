// Step 6 of the cuboid block: compare boxes, to break the idea that a box that holds more always
// needs more paper. Two questions, each with two boxes the student can flip between in the
// picture (drawn at one scale, the box stretching from one shape to the other):
//   1. 2 × 3 × 4 and 1 × 2 × 8 need the same paper (52 cm²) but hold different amounts.
//   2. 2 × 3 × 4 and 1 × 4 × 6 hold the same (24 cm³) but need different paper.
// Under them, "Real boxes" loads a few everyday boxes and works out their surface area.

import { make, showInside } from '../../shared/page-pieces.js';
import { setLookSetting } from '../../shared/browser-words.js';
import { theUserWantsLessMotion } from '../../shared/screen-words.js';
import { playOverTime, slowInSlowOut } from '../../shared/motion/change-over-time.js';
import { reachOfABox } from './box-drawing.js';
import { makeAFoldingSection } from './folding-section.js';

export const BOXES_TO_COMPARE = { A: { l: 2, b: 3, h: 4 }, B: { l: 1, b: 2, h: 8 }, C: { l: 1, b: 4, h: 6 } };
export const QUESTIONS = [
  { boxes: ['A', 'B'], ask: 'compareAskPaper', answer: 'same', lesson: 'compareLessonPaper' },
  { boxes: ['A', 'C'], ask: 'compareAskSpace', answer: 'C', lesson: 'compareLessonSpace' },
];
// The brick is the standard modular size in IS 1077 (190 × 90 × 90 mm); the others are examples.
export const REAL_BOXES = {
  book: { l: 5, b: 3, h: 2 },
  brick: { l: 19, b: 9, h: 9 },
  cube: { l: 4, b: 4, h: 4 },
  shoebox: { l: 30, b: 20, h: 12 },
};
const STRETCH_TIME = 700;

export const surfaceAreaOf = ({ l, b, h }) => 2 * (l * b + b * h + h * l);
export const spaceInsideOf = ({ l, b, h }) => l * b * h;
const sizeWords = ({ l, b, h }) => `${l} × ${b} × ${h} cm`;

/** Step 6: compare boxes. Gives back what the block needs to show it. */
export function startComparing({ box, t, redraw, dotted = (words) => words }) {
  const answers = {};
  let shownBox = 'A';
  let shownQuestion = QUESTIONS[0];
  let sizeBefore = null;
  let stopStretching = () => {};
  const panel = make('div', { class: 'kvc-step-words' });
  const questionsArea = make('div', { class: 'kvc-compare' });
  const realArea = make('div', { class: 'kvc-real' });

  /** Stretch the box in the picture from its size now to this one. */
  function stretchTo(size, sameReachAs = null) {
    stopStretching();
    const from = { ...box.size };
    box.sameReachAs = sameReachAs;
    const moveTo = (share) => {
      const between = (letter) => from[letter] + (size[letter] - from[letter]) * share;
      box.size = share >= 1 ? { ...size } : { l: between('l'), b: between('b'), h: between('h') };
      redraw();
    };
    if (theUserWantsLessMotion()) return moveTo(1);
    stopStretching = playOverTime(STRETCH_TIME, (share) => moveTo(slowInSlowOut(share)));
  }

  function showABox(name, question) {
    shownBox = name;
    shownQuestion = question;
    const [one, other] = question.boxes.map((letter) => BOXES_TO_COMPARE[letter]);
    stretchTo(BOXES_TO_COMPARE[name], Math.max(reachOfABox(one), reachOfABox(other)));
    showTheWords();
  }

  /** Two bars side by side for one measure of the two boxes, longest bar full width. */
  function bars(question, measure, unit) {
    const values = question.boxes.map((letter) => measure(BOXES_TO_COMPARE[letter]));
    const longest = Math.max(...values);
    return make('div', { class: 'kvc-bars' }, question.boxes.map((letter, place) => {
      const fill = make('span', { class: `kvc-bar-fill is-box-${letter}` });
      setLookSetting(fill, '--share', String(values[place] / longest));
      return make('div', { class: 'kvc-bar' }, make('span', { class: 'kvc-bar-name' }, t('boxName', letter)), make('span', { class: 'kvc-bar-track' }, fill), make('span', { class: 'kvc-tally' }, `${values[place]} ${unit}`));
    }));
  }

  function questionCard(question, place) {
    const answered = answers[place];
    const choices = [...question.boxes, 'same'];
    return make('div', { class: `kvc-question ${answered ? 'is-answered' : ''}` },
      make('p', {}, make('strong', {}, t('compareRound', place + 1)), ' ', dotted(t(question.ask))),
      make('p', { class: 'kvc-explain kvc-small-heading' }, t('compareShow')),
      make('div', { class: 'kvc-choices' }, question.boxes.map((letter) => make('button', {
        type: 'button', class: `kvc-choice kvc-box-pick ${shownBox === letter ? 'is-chosen' : ''}`, onclick: () => showABox(letter, question),
      }, t('boxName', letter), make('span', { class: 'kvc-tally' }, sizeWords(BOXES_TO_COMPARE[letter]))))),
      make('p', { class: 'kvc-explain kvc-small-heading' }, t('compareYourAnswer')),
      make('div', { class: 'kvc-choices' }, choices.map((choice) => make('button', {
        type: 'button', class: `kvc-choice ${answered === choice ? 'is-chosen' : ''} ${answered && choice === question.answer ? 'is-done' : ''}`,
        onclick: () => answer(place, choice),
      }, t('compareChoices')[choice] || t('boxName', choice)))),
      answered && make('div', { class: 'kvc-reveal' },
        make('p', { class: `kvc-say ${answered === question.answer ? 'is-good' : ''}` }, t(answered === question.answer ? 'compareRight' : 'compareNotQuite'), ' ', dotted(t(question.lesson))),
        make('p', { class: 'kvc-explain' }, t('comparePaper')), bars(question, surfaceAreaOf, 'cm²'),
        make('p', { class: 'kvc-explain' }, t('compareSpace')), bars(question, spaceInsideOf, 'cm³')));
  }

  function realBoxLine(name) {
    const size = REAL_BOXES[name];
    const { l, b, h } = size;
    return make('div', { class: 'kvc-real-box' },
      make('button', { type: 'button', class: 'kvc-choice', onclick: () => stretchTo(size) }, t('realNames')[name]),
      make('span', { class: 'kvc-explain' }, t('realSum', sizeWords(size), l * b, b * h, h * l, surfaceAreaOf(size))));
  }

  /** The question being worked on: the first one not answered yet, or the last. */
  let justAnswered = null; // the answer stays over the box, with its "why", until the student goes on
  function questionNow() {
    if (justAnswered !== null) return justAnswered;
    const next = QUESTIONS.findIndex((_, place) => !answers[place]);
    return next === -1 ? QUESTIONS.length - 1 : next;
  }
  const answer = (place, choice) => { answers[place] = choice; justAnswered = place; showTheWords(); redraw(); };
  const goOn = () => { justAnswered = null; const next = QUESTIONS[questionNow()]; showABox(next.boxes[0], next); redraw(); };
  const madeOverTheBox = {};
  function choicesOverTheBox() {
    const place = questionNow();
    const question = QUESTIONS[place];
    const key = `${place}:${shownBox}:${answers[place] || ''}`;
    const hasMore = answers[place] && QUESTIONS.some((_, other) => !answers[other]);
    return (madeOverTheBox[key] ||= make('div', { class: 'kvc-compare-over-the-box' },
      make('div', { class: 'kvc-choices' }, make('span', { class: 'kvc-explain' }, t('compareShow')), question.boxes.map((letter) => make('button', {
        type: 'button', class: `kvc-choice ${shownBox === letter ? 'is-chosen' : ''}`, onclick: () => showABox(letter, question) }, t('boxName', letter)))),
      make('div', { class: 'kvc-choices' }, make('span', { class: 'kvc-explain' }, t('compareYourAnswer')), [...question.boxes, 'same'].map((choice) => make('button', {
        type: 'button', class: `kvc-choice ${answers[place] === choice ? 'is-chosen' : ''}`, onclick: () => answer(place, choice),
      }, t('compareChoices')[choice] || t('boxName', choice)))),
      hasMore && make('button', { type: 'button', class: 'kvc-next kvc-go-on', onclick: goOn }, t('compareNextQuestion'))));
  }
  function waitingFor() {
    const place = questionNow();
    const question = QUESTIONS[place];
    if (!answers[place]) return t(question.ask);
    return `${t(answers[place] === question.answer ? 'compareRight' : 'compareNotQuite')} ${t(question.lesson)}`;
  }

  function showTheWords() {
    const reached = QUESTIONS.filter((_, place) => place === 0 || answers[place - 1]);
    showInside(questionsArea, reached.map((question, place) => questionCard(question, place)));
  }

  showInside(realArea, Object.keys(REAL_BOXES).map(realBoxLine));
  showInside(panel,
    make('p', {}, dotted(t('compareIntro'))),
    questionsArea,
    makeAFoldingSection({ heading: t('realHeading'), inside: [make('p', { class: 'kvc-explain' }, t('realIntro')), realArea], rememberAs: 'realBoxes', startsOpen: false }).section);
  showTheWords();

  return {
    panel,
    looks: {},
    whenTapped: () => {},
    whenShown: () => {
      sizeBefore = { ...box.size };
      box.opened = 0;
      showABox(shownBox, shownQuestion);
    },
    stop: () => {
      stopStretching();
      box.sameReachAs = null;
      if (sizeBefore) box.size = sizeBefore;
    },
    hints: () => t('compareHints'),
    progress: () => Object.keys(answers).length / QUESTIONS.length,
    choicesOverTheBox,
    waitingFor,
    tallyOverTheBox: () => ({ count: Object.keys(answers).length, of: QUESTIONS.length, what: 'compare' }),
  };
}
