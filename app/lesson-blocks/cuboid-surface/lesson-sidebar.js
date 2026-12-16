// The lesson sidebar down the right edge of Box Lab: the task you are on, its words and
// buttons, and "Need a hint?" at its foot. The » in its head slides it away to a slim tab, so
// the box gets the whole width; pressing the tab brings it back. Whether it is open is
// remembered in this browser.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { switchLook, setSetting, setText } from '../../shared/browser-words.js';
import { readRememberedChoices, rememberChoices } from '../../shared/saved-in-this-browser.js';
import { changeSmoothly } from '../../shared/whole-screen-and-sound-words.js';

const REMEMBERED_AS = 'cuboidLessonOpen';

/** Make the sidebar around `inside`, with `foot` pinned at its bottom. Gives back the sidebar, its tab, `openIt(yes)` and `isOpen()`. */
export function makeTheLessonSidebar({ t, inside, foot }) {
  let isOpen = readRememberedChoices()[REMEMBERED_AS] ?? true;
  const foldWords = make('span', { class: 'sr-only' });
  const foldButton = make('button', { type: 'button', class: 'kvc-sidebar-fold', onclick: () => openIt(false) }, makeIcon('chevron'), foldWords);
  const sidebar = make('aside', { class: 'kvc-sidebar', 'aria-label': t('lessonLabel') },
    make('div', { class: 'kvc-sidebar-head' }, makeIcon('book'), make('strong', {}, t('lessonLabel')), foldButton),
    make('div', { class: 'kvc-sidebar-body' }, inside),
    make('div', { class: 'kvc-sidebar-foot' }, foot));
  const tab = make('button', { type: 'button', class: 'kvc-sidebar-tab', onclick: () => openIt(true) }, makeIcon('book'), make('span', {}, t('showLesson')));

  function openIt(yes, { remember = true } = {}) {
    isOpen = yes;
    changeSmoothly([sidebar, tab], () => {
      switchLook(sidebar, 'is-open', yes);
      switchLook(tab, 'is-shown', !yes);
    });
    setText(foldWords, t('hideLesson'));
    setSetting(foldButton, 'title', t('hideLesson'));
    if (remember) rememberChoices({ [REMEMBERED_AS]: yes });
  }

  openIt(isOpen, { remember: false });
  return { sidebar, tab, openIt, isOpen: () => isOpen };
}
