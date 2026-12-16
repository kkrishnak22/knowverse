// Every option of the cuboid game in one place, the way a game's settings menu works: what each
// option is, what it starts as, and how it changes the block. The Options panel and the switches
// above the box both read and change these, so they always agree. Choices are remembered in this
// browser, so a student who likes big labels and calm motion keeps them.

import { switchLook } from '../../shared/browser-words.js';
import { readRememberedChoices, rememberChoices } from '../../shared/saved-in-this-browser.js';

// group → options. A switch is on or off; a pick is one of its choices.
/** The colour sets; their colours are in colour-sets.css. */
export const COLOUR_SETS = ['bright', 'soft', 'safe', 'ocean', 'sunset', 'forest', 'candy', 'chalk', 'mono'];

export const SETTINGS = [
  { group: 'look', options: [
    { name: 'colours', kind: 'switch', startsAs: true },
    { name: 'colourSet', kind: 'pick', choices: COLOUR_SETS, startsAs: 'bright' },
    { name: 'seeThrough', kind: 'switch', startsAs: true },
    { name: 'squares', kind: 'switch', startsAs: false },
    { name: 'letters', kind: 'switch', startsAs: true },
    { name: 'areas', kind: 'switch', startsAs: false },
    { name: 'numbers', kind: 'switch', startsAs: true },
    { name: 'lengths', kind: 'switch', startsAs: false },
    { name: 'labelSize', kind: 'pick', choices: ['normal', 'large'], startsAs: 'normal' },
    { name: 'floor', kind: 'switch', startsAs: true },
    { name: 'backdrop', kind: 'pick', choices: ['plain', 'dots', 'grid'], startsAs: 'plain' },
  ] },
  { group: 'controls', options: [
    { name: 'turnSpeed', kind: 'pick', choices: ['slow', 'normal', 'fast'], startsAs: 'normal' },
    { name: 'invertDrag', kind: 'switch', startsAs: false },
    { name: 'viewButtons', kind: 'switch', startsAs: true },
  ] },
  { group: 'help', options: [
    { name: 'hand', kind: 'switch', startsAs: true },
    { name: 'hints', kind: 'switch', startsAs: true },
    { name: 'readout', kind: 'switch', startsAs: true },
    { name: 'helpDots', kind: 'switch', startsAs: false },
  ] },
  { group: 'motionAndSound', options: [
    { name: 'motion', kind: 'pick', choices: ['full', 'calm'], startsAs: 'full' },
    { name: 'celebrations', kind: 'switch', startsAs: true },
    { name: 'sound', kind: 'switch', startsAs: false },
  ] },
];
const EVERY_OPTION = SETTINGS.flatMap((group) => group.options);
const REMEMBERED_AS = 'cuboidGameSettings';
export const TURN_SPEEDS = { slow: 0.55, normal: 1, fast: 1.7 };

/** What each option starts as before the student changes anything. */
export const startingSettings = () => Object.fromEntries(EVERY_OPTION.map((option) => [option.name, option.startsAs]));

/** Make the settings: as the student last left them, remembered when they change. */
export function makeTheGameSettings() {
  const remembered = readRememberedChoices()[REMEMBERED_AS] || {};
  const values = { ...startingSettings(), ...remembered };
  const listeners = new Set();

  function set(name, value) {
    values[name] = value;
    rememberChoices({ [REMEMBERED_AS]: values });
    listeners.forEach((listener) => listener(name));
  }

  return {
    value: (name) => values[name],
    set,
    flip: (name) => set(name, !values[name]),
    putBackAsTheyStarted: () => Object.entries(startingSettings()).forEach(([name, value]) => set(name, value)),
    whenChanged: (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
  };
}

/** Show the settings on the block (looks) and on the box (what the drawing and turning need). */
export function putTheSettingsOn(block, box, settings) {
  const value = settings.value;
  const looks = {
    'shows-colours': value('colours'), 'shows-the-back': value('seeThrough'), 'shows-squares': value('squares'), 'shows-letters': value('letters'),
    ...Object.fromEntries(COLOUR_SETS.map((set) => [`colours-${set}`, value('colourSet') === set])),
    'labels-large': value('labelSize') === 'large',
    'backdrop-dots': value('backdrop') === 'dots', 'backdrop-grid': value('backdrop') === 'grid',
    'no-view-buttons': !value('viewButtons'), 'no-hand': !value('hand'), 'no-hints': !value('hints'), 'no-readout': !value('readout'), 'shows-help-dots': value('helpDots'),
    'is-calm': value('motion') === 'calm',
  };
  Object.entries(looks).forEach(([look, yes]) => switchLook(block, look, yes));
  Object.assign(box, {
    showSquares: value('squares'), showFloor: value('floor'), showAreas: value('areas'), showNumbers: value('numbers'), showLengths: value('lengths'),
    turnSpeed: TURN_SPEEDS[value('turnSpeed')] * (value('invertDrag') ? -1 : 1), isCalm: value('motion') === 'calm',
  });
}
