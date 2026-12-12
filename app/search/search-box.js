// The search box (Ctrl K, or the search button): finds notes and runs commands.
//
//   openTheSearchBox({ goTo })   goTo(address) is how the app moves to another page
//
// With nothing typed it lists the notes opened lately and every command. As the user types it
// lists matching notes, then matching commands. Up and down move the highlight, Enter opens the
// highlighted choice, Shift+Enter shows a note in the graph instead, Esc closes the box.

import { findOnPage, putInside, removeFromPage, removeLook, showWithAFade, scrollIntoSight, putTheCursorIn, afterWaiting, whenTypedInto, whenKeyPressed } from '../shared/browser-words.js';
import { make, showInside, makeIcon } from '../shared/page-pieces.js';
import { readRememberedChoices } from '../shared/saved-in-this-browser.js';
import { library, colorOfNote } from '../notes/all-notes.js';
import { searchNotes } from '../notes/search-the-notes.js';
import { openSettings } from '../ai-note-writer/settings-window.js';

let theSearchBoxIsOpen = false;

/** Open the search box (does nothing if it is open already). */
export function openTheSearchBox({ goTo }) {
  if (theSearchBoxIsOpen) return;
  theSearchBoxIsOpen = true;
  let theChoices = [];
  let highlighted = 0; // which choice is highlighted (0 is the first)

  const theTypingBox = make('input', { class: 'palette-input', type: 'text', placeholder: 'Search notes, or type a command…', spellcheck: 'false', 'aria-label': 'Search' });
  const theChoiceList = make('div', { class: 'palette-list', role: 'listbox' });
  const theSearchBox = make('div', { class: 'palette', role: 'dialog', 'aria-label': 'Search' },
    make('div', { class: 'palette-head' }, makeIcon('search'), theTypingBox, make('kbd', {}, 'Esc')),
    theChoiceList,
    make('div', { class: 'palette-foot' },
      make('span', {}, make('kbd', {}, '↑'), make('kbd', {}, '↓'), ' navigate'),
      make('span', {}, make('kbd', {}, '↵'), ' open'),
      make('span', {}, make('kbd', {}, 'Shift'), make('kbd', {}, '↵'), ' show in graph')),
  );
  // The dark cover behind the box. Pressing on the cover (outside the box) closes the search.
  const theDarkCover = make('div', { class: 'backdrop top', onmousedown: (press) => press.target === theDarkCover && closeTheSearchBox() }, theSearchBox);

  function closeTheSearchBox() {
    theSearchBoxIsOpen = false;
    removeLook(theDarkCover, 'in');
    afterWaiting(160, () => removeFromPage(theDarkCover)); // let it fade out first
  }

  const theCommands = [
    { name: 'Open multiverse', tag: 'Go to', iconName: 'orbit', whenChosen: () => goTo('#/') },
    { name: 'Open knowledge graph', tag: 'Go to', iconName: 'graph', whenChosen: () => goTo('#/graph') },
    { name: 'Open documentation', tag: 'Go to', iconName: 'book', whenChosen: () => goTo('#/note') },
    { name: 'Open Learn', tag: 'Go to', iconName: 'learn', whenChosen: () => goTo('#/learn') },
    { name: 'Open AI Knowledge Architect', tag: 'Go to', iconName: 'sparkles', whenChosen: () => goTo('#/architect') },
    { name: 'New draft note', tag: 'Create', iconName: 'plus', whenChosen: () => goTo('#/architect/new') },
    { name: 'Settings', tag: 'Configure', iconName: 'settings', whenChosen: () => openSettings() },
    ...library.universes.map((universe) => ({ name: `${universe.name} Universe`, tag: 'Enter universe', iconName: universe.icon, whenChosen: () => goTo(`#/u/${universe.id}`) })),
  ];

  /** A note as a choice in the list: Enter opens it, Shift+Enter shows it in the graph. */
  const choiceForNote = (note, matchingWords) => ({
    name: note.title,
    detail: matchingWords || note.description,
    tag: note.category || note.type,
    color: colorOfNote(note),
    whenChosen: () => goTo(`#/note/${note.id}`),
    whenChosenWithShift: () => goTo(`#/graph/${note.id}`),
  });

  function updateTheChoices() {
    const typed = theTypingBox.value.trim();
    if (typed) {
      const matchingNotes = searchNotes(typed, 20).map((found) => choiceForNote(found.note, found.snippet));
      const matchingCommands = theCommands.filter((command) => command.name.toLowerCase().includes(typed.toLowerCase()));
      theChoices = [...matchingNotes, ...matchingCommands];
    } else {
      const notesOpenedLately = (readRememberedChoices().recent || []).map((id) => library.noteById.get(id)).filter(Boolean).slice(0, 5);
      theChoices = [...notesOpenedLately.map((note) => choiceForNote(note)), ...theCommands];
    }
    highlighted = 0;
    drawTheChoices();
  }

  function drawTheChoices() {
    if (!theChoices.length) return void showInside(theChoiceList, make('div', { class: 'palette-empty' }, 'No matching notes'));
    showInside(theChoiceList, theChoices.map((choice, place) =>
      make('button', {
        class: `palette-item ${place === highlighted ? 'active' : ''}`, type: 'button', role: 'option',
        onmousemove: () => place !== highlighted && highlight(place),
        onclick: (click) => pick(choice, { withShift: click.shiftKey }),
      },
      choice.color ? make('span', { class: 'dot', style: { background: choice.color } }) : makeIcon(choice.iconName || 'file'),
      make('span', { class: 'palette-text' }, make('span', { class: 'palette-label' }, choice.name), choice.detail && make('span', { class: 'palette-sub' }, choice.detail)),
      make('span', { class: 'palette-hint' }, choice.tag))));
    scrollIntoSight(findOnPage('.active', theChoiceList));
  }

  function highlight(place) {
    highlighted = place;
    drawTheChoices();
  }

  /** Move the highlight one step up (-1) or down (+1); past either end it goes round to the other. */
  function moveTheHighlight(step) {
    const howMany = Math.max(1, theChoices.length);
    highlight((highlighted + step + howMany) % howMany);
  }

  function pick(choice, { withShift }) {
    closeTheSearchBox();
    if (withShift && choice.whenChosenWithShift) choice.whenChosenWithShift();
    else choice.whenChosen();
  }

  whenTypedInto(theTypingBox, updateTheChoices);
  whenKeyPressed((key) => {
    if (key.name === 'Escape') closeTheSearchBox();
    else if (key.name === 'ArrowDown' || key.name === 'ArrowUp') {
      key.stopTheUsualAction(); // the arrows would move the cursor in the typing box
      moveTheHighlight(key.name === 'ArrowDown' ? 1 : -1);
    } else if (key.name === 'Enter' && theChoices[highlighted]) {
      key.stopTheUsualAction();
      pick(theChoices[highlighted], { withShift: key.withShift });
    }
  }, { on: theSearchBox });

  putInside(findOnPage('#overlays'), theDarkCover);
  showWithAFade(theDarkCover);
  updateTheChoices();
  putTheCursorIn(theTypingBox);
}
