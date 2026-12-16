// Two quick ways to clear the screen, for a student or teacher who just wants the box. "Names"
// hides every word drawn on the box (corner letters, lengths, areas) in one press and brings the
// same ones back. "Clean view" (or the H key) folds every panel and hides the names, the help
// dots and the pointing hand, so only the box and its floor are left; pressing it again puts
// everything back exactly as it was.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { setText, switchLook, setSetting, whenKeyPressed } from '../../shared/browser-words.js';

const NAMES_ON_THE_BOX = ['letters', 'numbers', 'lengths', 'areas'];

/** Make the two buttons. Gives back `{ namesButton, cleanButton, keepUpToDate(), stop() }`. */
export function makeTheCleanView({ t, block, settings, allPanels }) {
  let namesBefore = null; // which names were on when "Names" hid them
  let before = null; // everything "Clean view" hid, to put back

  const namesWords = make('span', {});
  const namesButton = make('button', { type: 'button', class: 'kvc-bar-button', onclick: flipTheNames }, makeIcon('layers'), namesWords);
  const cleanWords = make('span', {});
  const cleanButton = make('button', { type: 'button', class: 'kvc-bar-button', title: t('cleanViewHint'), onclick: flipTheCleanView }, makeIcon('fit'), cleanWords);

  const namesShowing = () => NAMES_ON_THE_BOX.filter((name) => settings.value(name));

  function flipTheNames() {
    const showing = namesShowing();
    if (showing.length) {
      namesBefore = showing;
      showing.forEach((name) => settings.set(name, false));
    } else {
      (namesBefore || ['letters', 'numbers', 'lengths']).forEach((name) => settings.set(name, true));
      namesBefore = null;
    }
  }

  function flipTheCleanView() {
    if (before) {
      before.panels.forEach((panel) => panel.openIt(true));
      before.names.forEach((name) => settings.set(name, true));
      settings.set('hand', before.hand);
      before = null;
    } else {
      const panels = allPanels().filter((panel) => panel.isOpen());
      before = { panels, names: namesShowing(), hand: settings.value('hand') };
      panels.forEach((panel) => panel.openIt(false, { remember: false }));
      before.names.forEach((name) => settings.set(name, false));
      settings.set('hand', false);
    }
    keepUpToDate();
  }

  function keepUpToDate() {
    setText(namesWords, namesShowing().length ? t('hideNames') : t('showNames'));
    setText(cleanWords, before ? t('leaveCleanView') : t('cleanView'));
    switchLook(cleanButton, 'is-on', Boolean(before));
    setSetting(cleanButton, 'aria-pressed', String(Boolean(before)));
    switchLook(block, 'is-clean', Boolean(before));
  }

  // H for "hide": only while the lab has the keyboard, and never while typing in a box
  const stopListening = whenKeyPressed((key) => {
    if (key.withControl || key.name.toLowerCase() !== 'h' || key.cameFrom('input, textarea, select')) return;
    key.stopTheUsualAction();
    flipTheCleanView();
  }, { on: block });

  const stopWatching = settings.whenChanged(keepUpToDate);
  keepUpToDate();
  return { namesButton, cleanButton, keepUpToDate, stop: () => { stopListening(); stopWatching(); } };
}
