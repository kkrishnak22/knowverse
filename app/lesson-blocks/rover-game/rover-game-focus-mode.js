// Part of the rover game (rover-game.js): focus mode (the game across the window) and full screen.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, makeIcon } from '../../shared/page-pieces.js';
import { t } from './rover-game-basics.js';

/** Adds focus mode (the game across the window) and full screen to the game. */
export function addTheFocusMode(game) {
  const { level, root } = game;
  /** Move the game over the whole window. The page underneath is locked, so nothing scrolls. */
  function enterFocus() {
    game.startGame(false);
    if (game.focused) return;
    game.focused = true;
    game.placeholder = make('div', { class: 'kvx-placeholder', style: { height: `${root.offsetHeight}px` } },
      make('span', {}, makeIcon('unfold'), t('placeholder')),
      make('button', { class: 'kvx-btn small', type: 'button', onclick: () => exitFocus() }, t('bringBack')));
    root.replaceWith(game.placeholder);
    document.body.append(root);
    root.classList.add('focus');
    document.documentElement.classList.add('kvx-locked');
    root.focus({ preventScroll: true });
    game.renderTools();
  }

  function exitFocus() {
    if (!game.focused) return;
    if (level) return void level.onExit?.(); // a level lives in focus mode; leaving it leaves the level
    if (document.fullscreenElement === root) document.exitFullscreen?.().catch(() => {});
    game.focused = false;
    root.classList.remove('focus');
    game.placeholder?.replaceWith(root);
    game.placeholder = null;
    document.documentElement.classList.remove('kvx-locked');
    game.renderTools();
    root.scrollIntoView({ block: 'nearest' });
  }

  function toggleFullscreen() {
    if (!game.focused) enterFocus();
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else root.requestFullscreen?.().catch(() => {});
  }

  Object.assign(game, { enterFocus, exitFocus, toggleFullscreen });
}
