// Part of the rover game (rover-game.js): loading a mission, the notes panel and the view switch.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { chosenLanguage, noteInChosenLanguage } from '../../shared/language.js';
import { markdownToPage } from '../../notes/markdown-to-page.js';
import { MISSIONS } from './missions.js';
import { bringTheBlocksToLife } from '../lesson-blocks-list.js';
import { termify } from '../../notes/underlined-words.js';
import { theNoteOfMission, t } from './rover-game-basics.js';

/** Adds loading a mission, the notes panel and the view switch to the game. */
export function addTheMissionsAndNotes(game) {
  const { demoPauseBtn, demoSpeedBtn, director, el, flights, m, missionBrief, missionKicker, missionNote, missionTitle, notesBody, notesBtn, notesExpand, notesPanel, notesTitle, root } = game;
  function syncDemoControls() {
    demoPauseBtn.textContent = director.paused ? t('demoResume') : t('demoPause');
    demoSpeedBtn.textContent = t('demoSpeeds')[director.mode];
  }

  function loadMission(i) {
    flights.finishAll();
    game.dismissTurn();
    game.mi = i;
    const mission = m();
    game.won = false;
    game.exec = null;
    game.busy = false;
    game.runs = 0;
    game.prediction = null;
    game.lastResult = null;
    game.program = [];
    game.pool = mission.pool ? [...mission.pool] : [];
    game.code = mission.starter || '';
    renderMissionText();
    game.hideDock();
    game.clearLog();
    game.addLog(t('linkUp'), 'acc');
    game.scene?.setMission(mission);
    game.renderDefinition();
    game.renderTools(); // the Path button is off in mission 4
    game.renderControls();
  }

  /** Show the current mission's note (in the game's language) in the panel, with its diagrams. */
  function renderNotes() {
    const key = `${game.mi}|${chosenLanguage()}`;
    if (game.notesFor === key) return;
    game.notesFor = key;
    game.unhydrateNotes?.();
    game.unhydrateNotes = null;
    const note = theNoteOfMission(game.mi);
    if (!note) {
      notesTitle.textContent = m().title;
      showInside(notesBody, make('p', { class: 'kvx-notes-missing' }, t('notesMissing')));
      return;
    }
    const shown = noteInChosenLanguage(note);
    notesTitle.textContent = shown.title;
    showInside(notesBody,
      chosenLanguage() === 'te' && !note.te && make('p', { class: 'kvx-notes-missing' }, t('notesUntranslated')),
      make('div', { html: markdownToPage(shown.body).html }));
    game.unhydrateNotes = bringTheBlocksToLife(notesBody);
    notesBody.scrollTop = 0;
  }

  function setNotesOpen(on) {
    game.notesOpen = on;
    if (on) {
      renderNotes();
      root.style.setProperty('--kvx-head-h', `${root.querySelector('.kvx-head')?.offsetHeight || 0}px`);
    } else setNotesFull(false);
    notesPanel.classList.toggle('open', on);
    root.classList.toggle('notes-open', on);
    notesPanel.inert = !on;
    notesBtn.classList.toggle('on', on);
    notesBtn.setAttribute('aria-pressed', String(on));
  }

  function setNotesFull(on) {
    game.notesFull = on && game.notesOpen;
    notesPanel.classList.toggle('full', game.notesFull);
    drawNotesExpand();
  }

  function drawNotesExpand() {
    showInside(notesExpand, makeIcon(game.notesFull ? 'fold' : 'unfold'));
    notesExpand.title = notesExpand.ariaLabel = game.notesFull ? t('notesCollapse') : t('notesExpand');
  }

  /** Mark the part of "The idea" that Explain is talking about (step i), and bring it into view. */
  function markNote(i) {
    for (const el of notesBody.querySelectorAll('.kvx-now')) el.classList.remove('kvx-now');
    const head = i == null ? null : notesBody.querySelectorAll('h3')[i];
    if (!head) return;
    for (let el = head; el && (el === head || !/^H[23]$/.test(el.tagName)); el = el.nextElementSibling) el.classList.add('kvx-now');
    const reduce = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const top = head.getBoundingClientRect().top - notesBody.getBoundingClientRect().top + notesBody.scrollTop - 12;
    notesBody.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }

  function renderMissionText() {
    if (game.notesOpen) renderNotes(); // the panel follows the mission and the language
    const mission = m();
    missionKicker.textContent = t('kicker', game.mi + 1, MISSIONS.length);
    missionTitle.textContent = mission.title;
    showInside(missionBrief, termify(mission.brief));
    missionNote.hidden = !mission.delay;
  }

  function setView(v) {
    game.view = v;
    game.scene?.setView(v);
    game.renderTools();
  }

  Object.assign(game, { syncDemoControls, loadMission, renderNotes, setNotesOpen, setNotesFull, drawNotesExpand, markNote, renderMissionText, setView });
}
