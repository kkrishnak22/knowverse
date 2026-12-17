// The lesson's chapter laid out as one line of time, the way a video player shows it: each part of
// the chapter (a spoken line, or a stop's question) takes its own length, one after the other.
// It turns a moment of the whole chapter into "which part, how far into it" and back, and writes
// seconds as a clock ("1:05"). Plain arithmetic, so it can be tested.

/** Write seconds the way players do: 65 → "1:05". */
export function asAClock(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** Lay the parts out. Each part is { length, isAStop, label }. */
export function layTheChapterOut(parts) {
  const starts = [];
  let total = 0;
  for (const part of parts) {
    starts.push(total);
    total += part.length;
  }
  return {
    parts,
    total,
    startOf: (place) => starts[place] ?? total,
    /** The moment `place`, `seconds` in, as seconds into the whole chapter. */
    momentOf: (place, seconds) => (starts[place] ?? total) + Math.min(seconds, parts[place]?.length ?? 0),
    /** The part at this moment of the chapter, and how far into it. */
    partAt(moment) {
      const at = Math.max(0, Math.min(moment, total));
      let place = starts.findLastIndex((start) => start <= at);
      if (place < 0) place = 0;
      while (place > 0 && parts[place].length === 0 && starts[place] === at) place -= 1;
      return { place, seconds: Math.min(at - starts[place], parts[place].length) };
    },
  };
}
