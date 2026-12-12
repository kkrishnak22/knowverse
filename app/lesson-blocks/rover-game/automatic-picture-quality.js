// Automatic quality. Motion must stay smooth, so when frames are measured to be slow while
// something moves, the cost of a frame comes down one step at a time: resolution first, then the
// faint bloom. Fast machines never leave level 0. The level found is remembered for the next visit.
export const QUALITY = [
  { pr: 2, bloom: true },
  { pr: 1.25, bloom: true },
  { pr: 1, bloom: true },
  { pr: 1, bloom: false },
  { pr: 0.85, bloom: false },
  { pr: 0.7, bloom: false },
];
export const QUALITY_KEY = 'knowverse.marsQuality';
const SLOW_MS = 21; // average frame time (while moving) that counts as too slow: under ~48 fps
const SMOOTH_MS = 18; // frames this quick for a while: try one level better

/**
 * The decision for one window of frames (pure, tested in tests/rover-game.test.js). Returns the level
 * to use next. state = { level, best, smoothWindows, probing } is updated in place, where `best`
 * is the best (lowest) level this machine has been allowed to try this visit.
 */
export function nextQuality(state, avgMs) {
  if (avgMs > SLOW_MS) {
    state.smoothWindows = 0;
    // A try at a better level that turned out slow: go back, and never try it again this visit.
    if (state.probing) state.best = state.level + 1;
    state.probing = false;
    return Math.min(QUALITY.length - 1, state.level + 1);
  }
  state.probing = false; // a try that held up is kept
  if (avgMs < SMOOTH_MS && state.level > state.best) {
    if (++state.smoothWindows >= 10) {
      state.smoothWindows = 0;
      state.probing = true;
      return state.level - 1;
    }
  } else state.smoothWindows = 0;
  return state.level;
}
