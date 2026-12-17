// The list of lesson blocks. A Markdown fence named ```kv-<kind> becomes an empty box on the page
// (<div class="kv-block" data-kv="<kind>">), and bringTheBlocksToLife() turns each box into its
// live block. Any page that shows Markdown (a lesson, a note) can call it, so one block works
// everywhere it is used.
//
// A block's code downloads only when a page really holds that block, so a page without the game
// never downloads the game (docs/quality-checklist.md, load.heavy-before-ask).
//
// To add a new block: write openTheX(where, blockText) → close, and add a line to BLOCK_MAKERS.

import { addLook, setText, setDetail, detailOf, findAllOnPage } from '../shared/browser-words.js';
import { make, showInside, emptyOut } from '../shared/page-pieces.js';
import { translator } from '../shared/language.js';

/** Blocks that change language by themselves (the rover game redraws its own words in place).
 *  A page changing language keeps these open instead of starting them again. */
export const BLOCKS_THAT_TRANSLATE_THEMSELVES = new Set(['rover']);

/** For each kind of block: download its code, then give back the function that opens it. */
export const BLOCK_MAKERS = {
  lab: () => import('./live-lab/live-lab.js').then((code) => (where, blockText) => code.openTheLab(where, blockText, { mode: 'lab' })),
  watch: () => import('./live-lab/live-lab.js').then((code) => (where, blockText) => code.openTheLab(where, blockText, { mode: 'watch' })),
  predict: () => import('./guess-then-run/guess-then-run.js').then((code) => code.openTheGuess),
  quiz: () => import('./guess-then-run/guess-then-run.js').then((code) => code.openTheQuiz),
  machine: () => import('./computer-reads-a-program/computer-reads-a-program.js').then((code) => code.openTheComputer),
  robot: () => import('./instruction-cards-game/instruction-cards-game.js').then((code) => code.openTheRobotGame),
  tea: () => import('./tea-steps-game/tea-steps-game.js').then((code) => code.openTheTeaGame),
  rover: () => import('./rover-game/rover-game.js').then((code) => code.mountRover),
  figure: () => import('./drawn-pictures/drawn-pictures.js').then((code) => code.openTheFigure),
  journey: () => import('./course-front-door/course-front-door.js').then((code) => code.openTheJourneyDoor),
  film: () => import('./played-film/played-film.js').then((code) => code.openTheFilm),
  mensuration: () => import('./mensuration-lab/mensuration-lab.js').then((code) => code.openTheMensurationLab),
  balance: () => import('./balance-scale/balance-scale.js').then((code) => code.openTheBalanceScale),
  tiles: () => import('./algebra-tiles/algebra-tiles.js').then((code) => code.openTheAlgebraTiles),
  'cuboid-surface': () => import('./cuboid-surface/cuboid-surface.js').then((code) => code.openTheCuboidSurface),
  'cuboid-volume': () => import('./cuboid-volume/cuboid-volume.js').then((code) => code.openTheCuboidVolume),
  'cuboid-diagonal': () => import('./cuboid-diagonal/cuboid-diagonal.js').then((code) => code.openTheCuboidDiagonal),
  'cuboid-apps': () => import('./cuboid-apps/cuboid-apps.js').then((code) => code.openTheCuboidApps),
};

/** Each open block's close function, so a page can keep or close one block on its own. */
const closers = new WeakMap();

/** Close one block that bringTheBlocksToLife() opened (nothing happens when it is not open). */
export const closeTheBlock = (block) => closers.get(block)?.();

/** The words written inside the fence, kept on the box. */
function blockTextOf(box) {
  const kept = detailOf(box, 'src');
  try {
    return decodeURIComponent(kept);
  } catch {
    return kept;
  }
}

const LOADING_WORDS = { en: { loading: 'Loading…' }, te: { loading: 'Load avutondi…' } };

/** The box a block shows while its code downloads: a gently pulsing panel with a spinner. */
const theLoadingBox = () => make('div', { class: 'kv-loading', role: 'status' },
  make('span', { class: 'kv-loading-spinner', 'aria-hidden': 'true' }),
  make('span', {}, translator(LOADING_WORDS)('loading')));

/** Open every block inside `where`. Gives back a function that closes them all. */
export function bringTheBlocksToLife(where) {
  let pageStillOpen = true;
  const closeFunctions = [];
  for (const box of findAllOnPage('.kv-block[data-kv]', where)) {
    if (detailOf(box, 'mounted')) continue;
    const kind = detailOf(box, 'kv');
    const downloadTheBlock = BLOCK_MAKERS[kind];
    if (!downloadTheBlock) {
      addLook(box, 'kv-unknown');
      setText(box, `Unknown block “kv-${kind}”.`);
      continue;
    }
    setDetail(box, 'mounted', '1');
    showInside(box, theLoadingBox()); // something to see at once, in the block's place, while its code arrives
    downloadTheBlock()
      .then((openTheBlock) => {
        if (!pageStillOpen) return; // the page changed while the code was downloading
        emptyOut(box);
        try {
          const close = openTheBlock(box, blockTextOf(box));
          closers.set(box, close);
          closeFunctions.push(close);
        } catch (problem) {
          console.error(problem);
          setText(box, `This block couldn’t start: ${problem.message}`);
        }
      })
      .catch((problem) => setText(box, `This block couldn’t load: ${problem.message}. Check your connection and reload.`));
  }
  return () => {
    pageStillOpen = false;
    closeFunctions.forEach((close) => close?.());
  };
}
