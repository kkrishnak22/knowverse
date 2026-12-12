// Where every piece of a film is at a moment T, worked out from the cues alone (no memory of the
// frame before), so the film can be paused, dragged or jumped anywhere and always looks right.
// It never touches the page: tests/played-film.test.js checks it by hand.
//
// A piece's state is { x, y, s (size), r (turn, degrees), o (how solid, 0 to 1), text?, fill?, dash? }.
// A cue's change moves any of those, or: type (writes text letter by letter), untype (deletes it,
// last letter first), count ([from, to, 'Week #']), fill (a colour, mixed smoothly), dash (draws a line).

/** How a change speeds up and slows down: from 0 (start) to 1 (done). */
export const EASES = {
  linear: (p) => p,
  in: (p) => p * p * p,
  out: (p) => 1 - Math.pow(1 - p, 3),
  expo: (p) => (p === 1 ? 1 : 1 - Math.pow(2, -10 * p)),
  inout: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  whip: (p) => (p === 0 ? 0 : p === 1 ? 1 : p < 0.5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2),
  pop: (p) => 1 + 2.9 * Math.pow(p - 1, 3) + 1.9 * Math.pow(p - 1, 2),
  drop: bounceToTheGround,
};

function bounceToTheGround(p) {
  const n = 7.5625;
  const d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
  return n * (p -= 2.625 / d) * p + 0.984375;
}

const between0And1 = (value) => Math.min(1, Math.max(0, value));

/** Two '#rrggbb' colours mixed: share 0 is the first, 1 the second. */
export function mixTheColours(first, second, share) {
  const parts = (colour) => [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  const [a, b] = [parts(first), parts(second)];
  return '#' + a.map((value, i) => Math.round(value + (b[i] - value) * share).toString(16).padStart(2, '0')).join('');
}

/** One cue's change applied to a state, `done` of the way through (0 to 1). */
function applyTheChange(state, change, done, eased) {
  for (const [name, to] of Object.entries(change)) {
    if (name === 'text') state.text = to;
    else if (name === 'type') state.text = to.slice(0, Math.round(to.length * done));
    else if (name === 'untype') state.text = to.slice(0, Math.round(to.length * (1 - done)));
    else if (name === 'count') state.text = to[2].replace('#', Math.round(to[0] + (to[1] - to[0]) * eased));
    else if (name === 'fill') state.fill = mixTheColours(state.fill || to, to, eased);
    else state[name] = (state[name] ?? 0) + (to - (state[name] ?? 0)) * eased;
  }
}

/**
 * Every touched piece's state at film time T (seconds): a Map of piece name → state.
 * `restingStateOf(piece)` gives where a piece rests before any cue moves it. With `onlyThis`,
 * only that piece is worked out (the camera asks for itself a moment ago, to measure its speed).
 */
export function whereEverythingIsAt(T, cues, restingStateOf, onlyThis) {
  const states = new Map();
  for (const cue of cues) {
    if (cue.start > T) break;
    if (onlyThis && cue.piece !== onlyThis) continue;
    let state = states.get(cue.piece);
    if (!state) states.set(cue.piece, (state = { ...restingStateOf(cue.piece) }));
    const done = cue.length > 0 ? between0And1((T - cue.start) / cue.length) : 1;
    applyTheChange(state, cue.change, done, EASES[cue.ease](done));
  }
  return states;
}
