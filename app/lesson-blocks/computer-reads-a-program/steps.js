// The small steps the computer picture shows (app/lesson-blocks/computer-reads-a-program/computer-reads-a-program.js): read a line, then each thing
// that line did — show words on the screen, or write a value in memory — and the caption for each.
//
//   smallStepsOf(run, code) → [{ type: 'read' | 'store' | 'print' | 'do' | 'error' | 'end', line, … }]

import { makeSafeForThePage } from '../../shared/page-pieces.js';

const withoutTheComment = (line) => line.replace(/\s+#.*$/, '').trim();

/** The values every name points to at one step, as name → value. */
const valuesAt = (step) => new Map(step.frames.flatMap((frame) => frame.vars).map(([name, id]) => [name, step.heap[id]?.repr]));

/** What one line did, between the step before it ran and the step after. */
function whatTheLineDid(before, after) {
  const did = [];
  const valuesBefore = valuesAt(before);
  for (const [name, id] of after.frames.flatMap((frame) => frame.vars)) {
    const value = after.heap[id]?.repr;
    if (after.heap[id]?.kind === 'function') continue;
    const isNewOrChanged = !valuesBefore.has(name) || valuesBefore.get(name) !== value;
    if (isNewOrChanged) did.push({ type: 'store', line: before.line, name, value, changed: valuesBefore.has(name) });
  }
  const printed = after.out.slice(before.out.length);
  if (printed) did.push({ type: 'print', line: before.line, text: printed.replace(/\n$/, '') });
  return did.length ? did : [{ type: 'do', line: before.line }];
}

/** Every small step of a run (from app/lesson-blocks/python-runner/run-python-step-by-step.js), in order. */
export function smallStepsOf(run, code) {
  const lines = code.split('\n');
  const steps = [];
  for (let place = 0; place < run.steps.length - 1; place++) {
    const before = run.steps[place];
    if (!before.line) continue;
    steps.push({ type: 'read', line: before.line, text: withoutTheComment(lines[before.line - 1] || '') });
    steps.push(...whatTheLineDid(before, run.steps[place + 1]));
  }
  steps.push(run.error ? { type: 'error', line: run.error.line, text: `${run.error.type}: ${run.error.message}` } : { type: 'end' });
  return steps;
}

/** The caption for one small step, as page code. */
export function captionForTheStep(step) {
  const safe = makeSafeForThePage;
  switch (step.type) {
    case 'read': return `The computer <b>reads line ${step.line}</b>: <code>${safe(step.text)}</code>`;
    case 'print': return `It does it: <b>${safe(step.text)}</b> appears on the <b>screen</b>.`;
    case 'store': return step.changed
      ? `It does it: in <b>memory</b>, <code>${safe(step.name)}</code> changes to <b>${safe(step.value)}</b>.`
      : `It does it: it writes <b>${safe(step.value)}</b> in <b>memory</b> and names it <code>${safe(step.name)}</code>.`;
    case 'do': return 'It does exactly what the line says. Then it moves to the next line.';
    case 'error': return `The computer cannot do this line, so it <b>stops</b>. ${safe(step.text)}`;
    default: return 'No more lines. <b>The program stops.</b>';
  }
}

/** The words on the "next" button before step `next`. */
export function wordsForTheNextButton(steps, shown) {
  if (shown >= steps.length - 1) return 'Start again';
  if (shown < 0) return 'Read line 1';
  const next = steps[shown + 1];
  return next.type === 'read' ? `Read line ${next.line}` : next.type === 'end' ? 'Next step' : 'Do it';
}
