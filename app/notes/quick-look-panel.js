// Quick look: click any linked word ([[wikilink]]) to open a small side panel that says what it
// means, with a button to open the full topic. A word with no topic but a glossary entry
// (./word-meanings.js) shows that meaning; anything else says it is not available yet.
// Installed once (../start-the-app.js); works in every view because it listens on the document.

import { make, makeIcon } from '../shared/page-pieces.js';
import { library } from './all-notes.js';
import { chosenLanguage } from '../shared/language.js';
import { journeyAddressFor } from './read-the-course.js';
import { lookupTerm, wordText } from './word-meanings.js';

const TYPE_LABEL = { hub: 'Universe', category: 'Course / category', topic: 'Topic', subtopic: 'Topic' };
let panel = null;

/** First plain sentence or two of a note body, for when it has no description. */
function summary(note) {
  if (note.description) return note.description;
  for (const line of String(note.body || '').split('\n')) {
    const t = line.trim();
    if (!t || /^(#|```|>|[-*+]\s|\||---)/.test(t)) continue;
    return t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).replace(/[*_`=]/g, '').slice(0, 260);
  }
  return '';
}

export function closePeek() {
  if (!panel) return;
  const el = panel;
  panel = null;
  el.classList.remove('in');
  setTimeout(() => el.remove(), 250);
}

export function openPeek({ noteId, term }) {
  closePeek();
  const note = noteId && library.noteById.get(noteId);
  const kids = note ? (library.children.get(note.id) || []).length : 0;
  const href = note ? (note.lesson && !note.placeholder ? `#/learn/${note.id}` : `#/note/${note.id}`) : null;
  const text = note && summary(note);
  const entry = !note && lookupTerm(term); // a glossary word with no topic of its own
  const word = entry && wordText(entry, chosenLanguage());

  panel = make('aside', { class: 'peek', role: 'dialog', 'aria-label': `About ${note?.title || term}` },
    make('div', { class: 'peek-head' },
      make('span', { class: 'kicker' }, makeIcon('info'), 'Quick look'),
      make('button', { class: 'icon-btn', type: 'button', title: 'Close (Esc)', 'aria-label': 'Close', onclick: closePeek }, makeIcon('x'))),
    make('h2', {}, note?.title || term),
    note
      ? [
          make('span', { class: 'peek-type' }, note.lesson ? 'Lesson' : TYPE_LABEL[note.type] || 'Topic', kids ? ` · ${kids} inside` : ''),
          make('p', { class: 'peek-text' }, note.placeholder ? 'This topic is still being written.' : text || 'No short description yet.'),
          make('a', { class: 'btn primary', href, onclick: closePeek }, note.lesson && !note.placeholder ? makeIcon('learn') : makeIcon('book'), note.lesson && !note.placeholder ? 'Open the lesson' : 'Open the full topic', makeIcon('arrowRight')),
        ]
      : word
        ? [
            make('span', { class: 'peek-type' }, makeIcon('book'), 'Word'),
            make('p', { class: 'peek-text' }, word.short, word.more ? ` ${word.more}` : ''),
          ]
        : [
            make('span', { class: 'peek-type off' }, makeIcon('lock'), 'Currently unavailable'),
            make('p', { class: 'peek-text' }, `There is no topic for “${term}” yet. It will be linked here when it is added.`),
          ],
  );
  document.body.append(panel);
  requestAnimationFrame(() => panel?.classList.add('in'));
}

export function installPeek() {
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('.wikilink');
    if (link) {
      e.preventDefault();
      // A lesson or a course is a place to go, not a word to look up: go straight to the level or
      // the journey map. Everything else opens the quick look.
      const go = journeyAddressFor(link.dataset.note && library.noteById.get(link.dataset.note));
      if (go) location.hash = go;
      else openPeek({ noteId: link.dataset.note, term: link.dataset.term || link.textContent });
      return;
    }
    if (panel && !e.target.closest('.peek')) closePeek();
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closePeek());
  window.addEventListener('hashchange', closePeek);
}
