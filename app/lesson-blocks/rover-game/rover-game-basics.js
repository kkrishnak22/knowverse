// The rover game's fixed values: its words (through t), the keys, the commands, the speeds, and
// the reading note of each mission. Shared by every part of the game (rover-game.js).

import { library } from '../../notes/all-notes.js';
import { translator } from '../../shared/language.js';
import { GLOSSARY } from '../../notes/word-meanings.js';
import { STRINGS } from './game-words.js';

/** The reading note of a mission: the level note with `level: rover` and `mission: n` (wherever it lives). */
export const theNoteOfMission = (i) => library.notes.find((n) => n.level === 'rover' && n.mission === i + 1) || null;

// Words this game underlines, for its Words list (see app/notes/word-meanings.js).
export const WORDS = GLOSSARY.filter((g) => g.tags?.includes('rover')).map((g) => g.id);

export const t = translator(STRINGS);
export const KEY_GLYPHS = ['↑ ← →', '⌫', 'Enter', 'Space', 'R', 'V', '+ −', '?', 'E', 'N', 'Esc']; // labels: t('keys')
export const KEY_FOR = { forward: '↑', left: '←', right: '→' };
/** A real keyboard is likely (mouse or trackpad). Phones and tablets get no keyboard advice. */
export const hasKeyboard = () => Boolean(globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches);

export const CMD = {
  forward: { label: 'forward()', ico: 'arrowUp' },
  left: { label: 'left()', ico: 'turnLeft' },
  right: { label: 'right()', ico: 'turnRight' },
};
export const CC_KEY = 'kvx-cc'; // Explain's subtitles: '1' when on
export const SPEEDS = [{ ms: 820 }, { ms: 500 }, { ms: 260 }]; // labels: t('speeds')
