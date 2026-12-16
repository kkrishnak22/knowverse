// The tool rail down the left edge of Box Lab: a slim column of icons (Look, Colours, Take apart,
// Box size), the way drawing and 3D apps keep their tools. Pressing an icon opens its drawer
// beside the rail, over the box space; only one drawer is open at a time, so the box is never
// buried under settings. Pressing the same icon again or the drawer's × closes it, and the lab
// always opens with every drawer shut.

import { make, makeIcon, showInside } from '../../shared/page-pieces.js';
import { switchLook, setSetting, setText } from '../../shared/browser-words.js';
import { changeSmoothly } from '../../shared/whole-screen-and-sound-words.js';

/**
 * Make the rail. `tools` is a list of { name, icon, title, inside }. Gives back the rail, the
 * drawer, each tool's button (for the guide), `openIt(name)`, `isOpen()` and `whichIsOpen()`.
 */
export function makeTheToolRail({ t, tools }) {
  let openName = null; // the lab always opens with the box clear
  const drawerTitle = make('strong', {});
  const drawerBody = make('div', { class: 'kvc-drawer-body' });
  const closeButton = make('button', { type: 'button', class: 'kvc-drawer-close', 'aria-label': t('closeDrawer'), onclick: () => openIt(null) }, makeIcon('x'));
  const drawer = make('section', { class: 'kvc-drawer', 'aria-live': 'polite' },
    make('div', { class: 'kvc-drawer-head' }, drawerTitle, closeButton), drawerBody);

  const buttons = Object.fromEntries(tools.map(({ name, icon, title }) => [name,
    make('button', { type: 'button', class: 'kvc-rail-button', 'aria-expanded': 'false', title, onclick: () => openIt(openName === name ? null : name) },
      makeIcon(icon), make('span', {}, title))]));
  const rail = make('nav', { class: 'kvc-rail', 'aria-label': t('toolsLabel') }, Object.values(buttons));

  /** Open one tool's drawer (or close the drawer, with no name). */
  function openIt(name) {
    const tool = tools.find((one) => one.name === name);
    openName = tool ? name : null;
    changeSmoothly([drawer], () => {
      if (tool) {
        setText(drawerTitle, tool.title);
        showInside(drawerBody, tool.inside);
      }
      switchLook(drawer, 'is-open', Boolean(tool));
      tools.forEach((one) => {
        switchLook(buttons[one.name], 'is-on', one.name === openName);
        setSetting(buttons[one.name], 'aria-expanded', String(one.name === openName));
      });
    });
  }

  return { rail, drawer, buttons, openIt, isOpen: () => Boolean(openName), whichIsOpen: () => openName };
}
