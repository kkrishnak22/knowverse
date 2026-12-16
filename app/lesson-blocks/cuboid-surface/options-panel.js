// The Options panel of the cuboid lab, like the settings menu of a game: it slides in over the
// right of the block with every option in groups (Look, Controls, Help, Motion and sound), each a
// switch or a row of choices with a line saying what it does. At the top: full screen. At the bottom: put the options back
// as they started, and start the lab again. Esc or the close button slides it away.

import { make, makeIcon, showInside } from '../../shared/page-pieces.js';
import { switchLook, setSetting, putTheCursorIn } from '../../shared/browser-words.js';
import { SETTINGS } from './game-settings.js';

/**
 * Make the panel. `settings` are the game's settings; `startAgain()` restarts the lab;
 * `flipTheWholeScreen()` puts the lab on the whole screen or back.
 * Gives back the panel and `openIt(yes)`.
 */
export function makeTheOptionsPanel({ t, settings, startAgain, flipTheWholeScreen }) {
  const list = make('div', { class: 'kvc-options-list' });
  const closeButton = make('button', { type: 'button', class: 'kvc-icon-button', 'aria-label': t('optionsClose'), onclick: () => openIt(false) }, makeIcon('x'));
  const panel = make('aside', { class: 'kvc-options', 'aria-label': t('optionsTitle') },
    make('div', { class: 'kvc-options-head' }, makeIcon('settings'), make('strong', {}, t('optionsTitle')), closeButton),
    make('button', { type: 'button', class: 'kvc-option-wide', onclick: flipTheWholeScreen }, makeIcon('fit'), make('span', {}, t('wholeScreenOption'))),
    list,
    make('div', { class: 'kvc-options-foot' },
      make('button', { type: 'button', class: 'kvc-quiet', onclick: () => settings.putBackAsTheyStarted() }, makeIcon('reset'), t('optionsReset')),
      make('button', { type: 'button', class: 'kvc-quiet', onclick: () => { openIt(false); startAgain(); } }, makeIcon('undo'), t('optionsStartAgain'))));
  let isOpen = false;

  const aSwitch = (option) => make('button', {
    type: 'button', role: 'switch', class: `kvc-toggle ${settings.value(option.name) ? 'is-on' : ''}`,
    'aria-checked': String(settings.value(option.name)), 'aria-label': t('optionNames')[option.name],
    onclick: () => settings.flip(option.name),
  }, make('span', { class: 'kvc-toggle-knob' }));

  const choices = (option) => make('div', { class: 'kvc-segments', role: 'group', 'aria-label': t('optionNames')[option.name] },
    option.choices.map((choice) => make('button', {
      type: 'button', class: `kvc-segment ${settings.value(option.name) === choice ? 'is-chosen' : ''}`,
      'aria-pressed': String(settings.value(option.name) === choice), onclick: () => settings.set(option.name, choice),
    }, t('optionChoices')[choice])));

  const optionRow = (option) => make('div', { class: `kvc-option ${option.kind === 'switch' ? '' : 'has-choices'}` },
    make('div', { class: 'kvc-option-words' }, make('span', { class: 'kvc-option-name' }, t('optionNames')[option.name]), make('span', { class: 'kvc-explain' }, t('optionSays')[option.name])),
    option.kind === 'switch' ? aSwitch(option) : choices(option));

  function showTheOptions() {
    showInside(list, SETTINGS.map((group) => make('section', { class: 'kvc-option-group' },
      make('h4', {}, t('optionGroups')[group.group]),
      group.options.map(optionRow))));
  }

  function openIt(yes) {
    isOpen = yes;
    switchLook(panel, 'is-open', isOpen);
    setSetting(panel, 'aria-hidden', String(!isOpen));
    if (isOpen) putTheCursorIn(closeButton);
  }

  showTheOptions();
  openIt(false);
  return { panel, openIt, isOpen: () => isOpen, showTheOptions };
}
