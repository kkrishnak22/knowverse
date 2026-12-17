// The small bars round the cuboid picture. Above it: buttons that turn the box to a ready view (the book's
// 3D view, straight at the front, from the top, from the side, from below). Under it: switches for how
// the box is drawn (colours, see-through back faces, 1 cm squares, corner letters, areas, lengths,
// the floor), and the colour set and label size. These are the look options a student or teacher
// reaches for first; they are the same settings as in the Options panel (game-settings.js), so the
// two always agree.

import { make } from '../../shared/page-pieces.js';
import { COLOUR_SETS } from './game-settings.js';
import { switchLook, setSetting, detailOf } from '../../shared/browser-words.js';

export const READY_VIEWS = {
  book: { turn: -0.4, tilt: 0.38 }, // front, top and right side showing, like the book's drawing
  front: { turn: 0, tilt: 0 },
  top: { turn: 0, tilt: Math.PI / 2 },
  side: { turn: -Math.PI / 2, tilt: 0 },
  below: { turn: -0.4, tilt: -0.75 }, // from underneath: bottom, front and right side showing
};
const QUICK_SWITCHES = ['colours', 'seeThrough', 'squares', 'letters', 'numbers', 'areas', 'lengths', 'floor'];
// Picks shown up front as small pictures: the colour set as three dots of its colours, the label size as a small and a big A.
const QUICK_PICKS = { colourSet: COLOUR_SETS, labelSize: ['normal', 'large'] };
const PICK_HINTS = { colourSet: 'colourSetHints', labelSize: 'labelSizeHints' };

/**
 * Make the bar. `turnTheBoxTo(view)` turns the box smoothly; `settings` are the game's settings.
 * Gives back the views bar (views, and `alsoInTheBar`), the switches, the picks (colour set, label size), `forgetTheView()` to call when the student turns the box by hand, and
 * `showTheSwitches()` to call when a setting changes.
 */
export function makeTheBoxToolbar({ t, settings, turnTheBoxTo, alsoInTheBar = null }) {
  let chosenView = 'book';

  const viewButtons = Object.keys(READY_VIEWS).map((name) => make('button', {
    type: 'button', class: 'kvc-tool', 'data-view': name, title: t('viewHints')[name],
    onclick: () => { chosenView = name; showTheChosenView(); turnTheBoxTo(READY_VIEWS[name]); },
  }, t('views')[name]));

  const switchButtons = QUICK_SWITCHES.map((name) => make('button', {
    type: 'button', class: 'kvc-tool kvc-switch', 'data-switch': name, title: t('switchHints')[name], onclick: () => settings.flip(name),
  }, make('span', { class: 'kvc-switch-light', 'aria-hidden': 'true' }), t('switches')[name]));

  const pickButtons = Object.entries(QUICK_PICKS).flatMap(([name, choices]) => choices.map((choice) => make('button', {
    type: 'button', class: `kvc-tool kvc-pick is-${name}-${choice} ${name === 'colourSet' ? `colours-${choice}` : ''}`, 'data-pick': `${name}:${choice}`,
    title: t(PICK_HINTS[name])[choice], 'aria-label': t(PICK_HINTS[name])[choice], onclick: () => settings.set(name, choice),
  }, name === 'labelSize' ? 'A' : [1, 2, 3].map(() => make('span', { class: 'kvc-pick-dot', 'aria-hidden': 'true' })))));

  function showTheChosenView() {
    viewButtons.forEach((button) => {
      const yes = detailOf(button, 'view') === chosenView;
      switchLook(button, 'is-chosen', yes);
      setSetting(button, 'aria-pressed', String(yes));
    });
  }

  function showTheSwitches() {
    QUICK_SWITCHES.forEach((name, place) => {
      switchLook(switchButtons[place], 'is-on', settings.value(name));
      setSetting(switchButtons[place], 'aria-pressed', String(settings.value(name)));
    });
    pickButtons.forEach((button) => {
      const [name, choice] = detailOf(button, 'pick').split(':');
      switchLook(button, 'is-chosen', settings.value(name) === choice);
      setSetting(button, 'aria-pressed', String(settings.value(name) === choice));
    });
  }

  showTheChosenView();
  showTheSwitches();
  const toolbar = make('div', { class: 'kvc-toolbar' },
    make('div', { class: 'kvc-tool-group kvc-view-group', role: 'group', 'aria-label': t('viewsLabel') }, viewButtons),
    alsoInTheBar);
  const switches = make('div', { class: 'kvc-tool-group kvc-switch-group', role: 'group', 'aria-label': t('switchesLabel') }, switchButtons);
  const picks = make('div', { class: 'kvc-tool-group kvc-pick-group', role: 'group', 'aria-label': t('lookLabel') }, pickButtons);
  return {
    toolbar,
    switches,
    picks,
    showTheSwitches,
    forgetTheView: () => { chosenView = ''; showTheChosenView(); },
  };
}
