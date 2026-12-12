// Questions asked of the library: which notes sit above this one, which link to it, which are
// related, and which match what the user typed in search.
//
//   notesAbove(note)          the chain of parents, from the top down
//   notesLinkingHere(note)    [{ note, snippet }]: notes that link to this one, with the line that does
//   relatedNotes(note, 6)     notes that are close to this one without linking to it
//   searchNotes('loop', 20)   [{ note, score, snippet }]: best matches first
//   universeSummary(id)       how many notes, categories and topics a universe has

import { library, findNoteByLink, NOTE_LINK_PATTERN } from './all-notes.js';

const inTitleOrder = (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true });

/** The chain of notes above this one: its parent, the parent's parent… listed from the top down. */
export function notesAbove(note) {
  const chain = [];
  let above = library.parentOf.get(note.id);
  while (above && !chain.includes(above)) {
    chain.unshift(above);
    above = library.parentOf.get(above.id);
  }
  return chain;
}

/** Notes that link to this one, each with the line of its text that holds the link. */
export function notesLinkingHere(note) {
  return [...(library.linksIn.get(note.id) || [])].map((id) => {
    const other = library.noteById.get(id);
    let theLine = '';
    for (const line of other.body.split('\n')) {
      const linksHere = [...line.matchAll(NOTE_LINK_PATTERN)].some((link) => findNoteByLink(link[1]) === note);
      if (linksHere) {
        theLine = line.replace(/^[\s>*+-]+/, '').trim(); // without list or quote marks in front
        break;
      }
    }
    const isAChild = library.parentOf.get(other.id) === note;
    return { note: other, snippet: theLine || (isAChild ? 'Child of this note' : '') };
  });
}

/**
 * Notes close to this one that it does not link to already. Points: 3 for the same parent, 1 for
 * each shared tag, 1 for each note both of them link to.
 */
export function relatedNotes(note, howMany = 6) {
  const alreadyLinked = new Set([...(library.linksOut.get(note.id) || []), ...(library.linksIn.get(note.id) || [])]);
  const parent = library.parentOf.get(note.id);
  const scored = [];
  for (const other of library.notes) {
    if (other === note || other.type === 'hub' || alreadyLinked.has(other.id)) continue;
    let points = 0;
    if (parent && library.parentOf.get(other.id) === parent) points += 3;
    points += other.tags.filter((tag) => tag !== 'placeholder' && note.tags.includes(tag)).length;
    for (const id of library.linksOut.get(other.id) || []) if (alreadyLinked.has(id)) points += 1;
    if (points > 0) scored.push({ note: other, score: points });
  }
  return scored.sort((a, b) => b.score - a.score || inTitleOrder(a.note, b.note)).slice(0, howMany).map((found) => found.note);
}

/**
 * Notes that contain every word typed, best first. A word in the title counts most (more if the
 * title starts with it), then in the category, tags or description, then in the text.
 */
export function searchNotes(typed, howMany = 30) {
  const words = String(typed).trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const results = [];
  for (const note of library.notes) {
    const title = note.title.toLowerCase();
    const details = `${note.category} ${note.tags.join(' ')} ${note.description}`.toLowerCase();
    const text = note.body.toLowerCase();
    let score = 0;
    let hasEveryWord = true;
    for (const word of words) {
      const points = (title.startsWith(word) ? 12 : title.includes(word) ? 8 : 0) + (details.includes(word) ? 3 : 0) + (text.includes(word) ? 1 : 0);
      if (!points) {
        hasEveryWord = false;
        break;
      }
      score += points;
    }
    if (!hasEveryWord) continue;
    if (words.length > 1 && title.includes(words.join(' '))) score += 25; // the whole phrase is in the title
    results.push({ note, score, snippet: snippetAround(note, words[0]) });
  }
  return results.sort((a, b) => b.score - a.score || inTitleOrder(a.note, b.note)).slice(0, howMany);
}

/** A few words of the note's text around the first word searched for (or its description). */
function snippetAround(note, word) {
  const at = note.body.toLowerCase().indexOf(word);
  if (at < 0 || note.title.toLowerCase().includes(word)) return note.description;
  const start = Math.max(0, at - 40);
  return (start ? '…' : '') + note.body.slice(start, at + 90).replace(/\s+/g, ' ').replace(/[#>*`[\]]/g, '') + '…';
}

/** How many notes, which categories and how many topics a universe has. */
export function universeSummary(id) {
  const notes = library.allNotes.filter((note) => note.universe === id);
  const ofType = (type) => notes.filter((note) => note.type === type);
  return { notes: notes.length, categories: ofType('category'), topics: ofType('topic').length + ofType('subtopic').length };
}
