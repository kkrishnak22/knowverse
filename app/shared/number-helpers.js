// Small number helpers shared across the site: random numbers that come out the same every time
// (so a drawn scene looks the same on every visit), and a smooth step from 0 to 1.

/**
 * Random numbers between 0 and 1 that come out in the same order every time for the same seed:
 *   const random = sameRandomNumbersEveryTime(7);   random() → 0.27…, random() → 0.83… (always)
 */
export function sameRandomNumbersEveryTime(seed) {
  let state = seed >>> 0 || 1;
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** 0 below `from`, 1 above `to`, and a smooth S-shaped rise in between. */
export function smoothStep(from, to, value) {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
}
