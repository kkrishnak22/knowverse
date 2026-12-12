// The order notes are listed in, in the notes tree and on a note's own page: notes that set an
// `order:` come first, lowest number first (so a course can say "start here"), and notes without
// one follow, by title.

const byTitle = (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true });

/** Sort two notes into reading order. */
export const inReadingOrder = (a, b) => {
  const aHasOrder = a.order > 0;
  const bHasOrder = b.order > 0;
  if (aHasOrder !== bHasOrder) return aHasOrder ? -1 : 1;
  return (aHasOrder ? a.order - b.order : 0) || byTitle(a, b);
};
