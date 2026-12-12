// The Live Lab's caption: what the last line did, in plain words, and what each Python error means.
// Steps come from app/lesson-blocks/python-runner/run-python-step-by-step.js; **words** are made bold by the lab.

import { makeSafeForThePage } from '../../shared/page-pieces.js';

/** What each kind of Python error means, and what to try. */
export const WHAT_THE_ERROR_MEANS = {
  NameError: 'Python doesn’t know this name yet. Check the spelling, and make sure the line that creates it runs first.',
  SyntaxError: 'Python couldn’t read this line. Look for a missing bracket, quote or colon.',
  IndentationError: 'The spaces at the start of the line don’t match. Lines inside the same block need the same indent.',
  TypeError: 'Two values of types that don’t mix, like adding text to a number. Convert one with int() or str().',
  ZeroDivisionError: 'Dividing by zero has no answer, so Python stops.',
  ValueError: 'The type is right but the value isn’t — for example int("hello").',
  IndexError: 'That position doesn’t exist in the list. Positions start at 0.',
  StepLimit: 'Your program ran for a very long time. A while loop whose condition never becomes False runs forever.',
};

const safe = makeSafeForThePage;

/** The comment at the end of a line of code (# like this), which the lesson uses to narrate it. */
function commentOnLine(code, number) {
  const line = code.split('\n')[number - 1] || '';
  const comment = line.match(/#\s*(.+)$/);
  return comment && !/^\s*#!/.test(line) ? comment[1].trim() : '';
}

const withoutTheComment = (line) => line.replace(/#.*$/, '').trim();

/** The names in the function running now, as a map of name → the value it points to. */
const namesNow = (step) => new Map(step.frames.at(-1)?.vars || []);

/** What happened to the names: new ones, ones pointing somewhere new, values changed, values left behind. */
function whatHappenedToTheNames(before, now) {
  const said = [];
  const valueOf = (step, id) => safe(step.heap[id]?.repr ?? '?');
  const namesBefore = namesNow(before);
  const namesAfter = namesNow(now);
  for (const [name, id] of namesAfter) {
    const shown = `**${safe(name)}**`;
    if (!namesBefore.has(name)) said.push(`New name ${shown} → ${valueOf(now, id)}`);
    else if (namesBefore.get(name) !== id) said.push(`${shown} now points to ${valueOf(now, id)} (was ${valueOf(before, namesBefore.get(name))})`);
    else if (before.heap[id] && now.heap[id] && before.heap[id].repr !== now.heap[id].repr) said.push(`The ${now.heap[id].kind} that ${shown} points to changed: ${valueOf(now, id)}`);
  }
  const stillPointedTo = new Set(namesAfter.values());
  const pointedToAnywhere = (id) => now.frames.some((frame) => frame.vars.some(([, other]) => other === id));
  for (const [, id] of namesBefore) {
    if (!stillPointedTo.has(id) && !pointedToAnywhere(id)) {
      said.push(`Nothing points to ${valueOf(before, id)} any more, so Python can throw it away.`);
      break;
    }
  }
  return said;
}

/** What happened between two steps, in plain words (page code). */
export function whatJustHappened(before, now, code) {
  if (!now) return '';
  if (!before) return now.event === 'end' ? 'Done.' : `Click <b>Run line ${now.line}</b>. Python will run that line and nothing else.`;
  const lineThatRan = before.line;
  const said = [];
  if (now.frames.length > before.frames.length) said.push(`Calling ${now.frames.at(-1).name}() — it gets its own space for names.`);
  else if (now.frames.length < before.frames.length) said.push(`${before.frames.at(-1).name}() finished, and its names are gone.`);
  else said.push(...whatHappenedToTheNames(before, now));
  const printed = now.out.slice(before.out.length);
  if (printed) said.push(`Printed: ${safe(JSON.stringify(printed.replace(/\n$/, '')))}`);
  if (now.event === 'return' && now.frames.length > 1) said.push(`${safe(now.frames.at(-1).name)}() is handing its result back to the line that called it.`);
  if (!said.length && lineThatRan) said.push(`Ran line ${lineThatRan}: ${safe(withoutTheComment(code.split('\n')[lineThatRan - 1] || ''))}`);
  const narration = lineThatRan ? commentOnLine(code, lineThatRan) : '';
  return [narration && `<b>${safe(narration)}</b>`, said.join(' · ')].filter(Boolean).join('<br>');
}
