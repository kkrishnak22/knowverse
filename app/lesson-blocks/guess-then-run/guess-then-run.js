// Guess, then run: the student picks an answer before seeing it, then runs the real code.
//   ```kv-predict
//   x = 5
//   y = x
//   x = 7
//   print(y)
//   ---
//   ? What does this print?
//   - 7
//   + 5            (the right answer starts with +)
//   - An error
//   > Why: y was stuck on 5. Moving x to 7 doesn't move y.
//   ```
//
// And a plain quiz (questions and answers, no code):
//   ```kv-quiz
//   ? In what order does a computer run the steps of a program?
//   + From top to bottom, one at a time
//   - All at the same time
//   > Why: the computer finishes one step before it starts the next.
//
//   ? Next question…
//   ```

import { make, showInside, makeIcon, makeSafeForThePage } from '../../shared/page-pieces.js';
import { addLook, removeLook, setText, removeFromPage, putInside, showPageCodeInside, letItBeUsed } from '../../shared/browser-words.js';
import { colourThePython } from '../python-runner/code-editor.js';
import { runStepByStep } from '../python-runner/run-python-step-by-step.js';

/**
 * One line of a question block, if it is one: '?' a question, '+' a right answer, '-' a wrong one,
 * '>' the explanation.
 */
const readTheLine = (line) => line.match(/^([?+\->])\s?(.*)$/);

/** Add one line of a question block to the question it belongs to. */
function addToTheQuestion(question, [, sign, words]) {
  if (sign === '?') question.question = words;
  else if (sign === '>') question.explain += (question.explain ? ' ' : '') + words;
  else question.options.push({ text: words, correct: sign === '+' });
}

/** A guess block: the code above the --- line, and the question below it. */
export function readTheGuessBlock(blockText) {
  const [code, ...rest] = String(blockText).split(/^---\s*$/m);
  const question = { code: code.replace(/\s+$/, ''), question: 'What happens when this runs?', options: [], explain: '' };
  for (const line of rest.join('\n').split('\n')) {
    const read = readTheLine(line);
    if (read) addToTheQuestion(question, read);
  }
  return question;
}

/** A quiz block: each '?' line starts a new question. */
export function readTheQuizBlock(blockText) {
  const questions = [];
  for (const line of String(blockText).split('\n')) {
    const read = readTheLine(line);
    if (!read) continue;
    if (read[1] === '?') questions.push({ question: '', options: [], explain: '' });
    if (questions.length) addToTheQuestion(questions.at(-1), read);
  }
  return questions;
}

/** `code` and **bold** in an answer or explanation, as page code. */
const withCodeAndBold = (text) => makeSafeForThePage(text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

/** Grey out every answer, show the right one in green and the chosen wrong one in red. */
function showTheRightAnswer(question, buttons, chosen) {
  buttons.forEach((button, place) => {
    letItBeUsed(button, false);
    if (question.options[place].correct) addLook(button, 'correct');
  });
  if (!chosen.correct) addLook(buttons[question.options.indexOf(chosen)], 'wrong');
}

/** The verdict line and the explanation, as page code. */
const verdictAndWhy = (question, isRight, right, wrong) =>
  `<div class="kv-verdict ${isRight ? 'ok' : 'no'}">${isRight ? right : wrong}</div>${question.explain ? `<p>${withCodeAndBold(question.explain)}</p>` : ''}`;

const answerButtons = (question, whenChosen, hoverText) =>
  question.options.map((option) => make('button', { class: 'kv-option', type: 'button', title: hoverText, onclick: () => whenChosen(option) }, make('span', { html: withCodeAndBold(option.text) })));

/** A button that runs the code for real and shows what it prints. */
function runItForRealButton(code, output) {
  const button = make('button', { class: 'btn small-btn', type: 'button', onclick: async () => {
    letItBeUsed(button, false);
    setText(button, 'Running…');
    try {
      const run = await runStepByStep(code);
      const printed = run.steps.at(-1)?.out || '';
      setText(output, (printed || '(nothing printed)') + (run.error ? `\n${run.error.type}: ${run.error.message}` : ''));
    } catch (error) {
      setText(output, `Couldn’t start Python: ${error.message}`);
    }
    removeLook(output, 'hidden');
    removeFromPage(button);
  } }, makeIcon('play'), 'Run it for real');
  return button;
}

export function openTheGuess(where, blockText) {
  const question = readTheGuessBlock(blockText);
  let answered = false;
  const result = make('div', { class: 'kv-predict-result' });
  const output = make('pre', { class: 'kv-predict-out hidden' });
  const buttons = answerButtons(question, (chosen) => {
    if (answered) return;
    answered = true;
    showTheRightAnswer(question, buttons, chosen);
    showPageCodeInside(result, verdictAndWhy(question, chosen.correct, 'Nice — you predicted it.', 'Not quite — that’s a common guess.'));
    putInside(result, runItForRealButton(question.code, output), output);
  });

  addLook(where, 'kv-predict');
  showInside(where,
    make('div', { class: 'kv-predict-head' }, makeIcon('sparkles'), 'Predict, then run'),
    make('pre', { class: 'kv-static-code', html: colourThePython(question.code).map((line) => `<div>${line || ' '}</div>`).join('') }),
    make('p', { class: 'kv-question' }, question.question),
    make('div', { class: 'kv-options' }, buttons),
    result,
  );
  return () => {};
}

export function openTheQuiz(where, blockText) {
  const questions = readTheQuizBlock(blockText);
  let rightAnswers = 0;
  let answered = 0;
  const score = make('span', { class: 'kv-quiz-score' });
  const cards = questions.map((question, number) => {
    const result = make('div', { class: 'kv-predict-result' });
    const buttons = answerButtons(question, (chosen) => {
      showTheRightAnswer(question, buttons, chosen);
      if (chosen.correct) rightAnswers++;
      answered++;
      showPageCodeInside(result, verdictAndWhy(question, chosen.correct, 'Correct.', 'Not quite.'));
      setText(score, `${rightAnswers} of ${answered} correct`);
    }, 'Click to choose this answer');
    return make('div', { class: 'kv-quiz-q' },
      make('p', { class: 'kv-question' }, make('span', { class: 'kv-quiz-n' }, number + 1), question.question),
      make('div', { class: 'kv-options' }, buttons),
      result);
  });
  addLook(where, 'kv-predict');
  addLook(where, 'kv-quiz');
  showInside(where, make('div', { class: 'kv-predict-head' }, makeIcon('message'), 'Check yourself', score), ...cards);
  return () => {};
}
