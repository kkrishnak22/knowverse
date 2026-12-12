// The small card beside a universe on the multiverse map. Pointing at a galaxy shows it, moving
// away hides it, and a click keeps it open until you click elsewhere. It says what the universe
// is first and lists its categories last: clicking a category leaves the map, so the universe's
// own words have to come before it. On a narrow screen the card sits at the bottom instead of
// beside the galaxy (multiverse.css).
//
//   const card = makeTheUniverseCard({ summaryOf, placeOf, enter });
//   card.pointedAt(universe or null)   card.keepOpenFor(universe)   card.close()   card.piece

import { afterWaiting, setLookSetting, switchLook, whenThisHappens } from '../shared/browser-words.js';
import { make, showInside, makeIcon } from '../shared/page-pieces.js';
import { sizeOf, scrollDownTo } from '../shared/screen-words.js';

const GAP_BESIDE_THE_GALAXY = 16; // pixels between the galaxy (and its name) and the card
const NAME_HALF_WIDTH = 64; // pixels: the galaxy's name sits under it and must stay uncovered
const ROOM_AT_THE_EDGES = 12; // pixels kept free around the map's edges
const WAIT_BEFORE_HIDING = 280; // milliseconds: long enough to move the mouse from the galaxy onto the card

/**
 * summaryOf(id) gives { notes, categories: [{ id, title }], topics }; placeOf(id) gives where the
 * galaxy is on the map, { x, y, radius }, or null; enter(id) opens the universe.
 */
export function makeTheUniverseCard({ summaryOf, placeOf, enter }) {
  const piece = make('aside', { class: 'mv-card', 'aria-label': 'Universe details' });
  let shownUniverse = null;
  let keptOpen = false;
  let pointerIsOnTheCard = false;
  let cancelTheHiding = () => {};

  function show(universe) {
    cancelTheHiding();
    if (shownUniverse?.id !== universe.id) {
      shownUniverse = universe;
      fillInTheCard(piece, universe, summaryOf(universe.id), { enter, close });
      scrollDownTo(piece, 0);
    }
    putTheCardBesideTheGalaxy(piece, placeOf(universe.id));
    switchLook(piece, 'open', true);
  }

  function close() {
    cancelTheHiding();
    keptOpen = false;
    shownUniverse = null;
    switchLook(piece, 'open', false);
    switchLook(piece, 'kept', false);
  }

  function hideSoonUnlessTheMouseComesBack() {
    cancelTheHiding();
    cancelTheHiding = afterWaiting(WAIT_BEFORE_HIDING, () => {
      if (!keptOpen && !pointerIsOnTheCard) close();
    });
  }

  function pointedAt(universe) {
    if (keptOpen) return;
    if (universe) show(universe);
    else hideSoonUnlessTheMouseComesBack();
  }

  function keepOpenFor(universe) {
    show(universe);
    keptOpen = true;
    switchLook(piece, 'kept', true);
  }

  whenThisHappens('pointerenter', () => { pointerIsOnTheCard = true; cancelTheHiding(); }, { on: piece });
  whenThisHappens('pointerleave', () => { pointerIsOnTheCard = false; if (!keptOpen) hideSoonUnlessTheMouseComesBack(); }, { on: piece });

  return {
    piece,
    pointedAt,
    keepOpenFor,
    close,
    universeShown: () => shownUniverse,
  };
}

/** Put the card to the right of the galaxy, or to its left when there is no room on the right. */
function putTheCardBesideTheGalaxy(piece, place) {
  if (!place) return;
  const map = sizeOf(piece.parentElement);
  const card = sizeOf(piece);
  const reach = Math.max(Math.min(place.radius, 120) * 0.75, NAME_HALF_WIDTH) + GAP_BESIDE_THE_GALAXY; // past the bright part, not the faint arms
  let left = place.x + reach;
  if (left + card.width > map.width - ROOM_AT_THE_EDGES) left = place.x - reach - card.width;
  left = Math.max(ROOM_AT_THE_EDGES, Math.min(left, map.width - card.width - ROOM_AT_THE_EDGES));
  const top = Math.max(ROOM_AT_THE_EDGES, Math.min(place.y - card.height / 2, map.height - card.height - ROOM_AT_THE_EDGES));
  setLookSetting(piece, '--card-left', `${Math.round(left)}px`);
  setLookSetting(piece, '--card-top', `${Math.round(top)}px`);
}

/** The card's words, top to bottom: the universe, its counts, the way in, then its categories. */
function fillInTheCard(piece, universe, summary, { enter, close }) {
  setLookSetting(piece, '--c', universe.accent);
  showInside(piece,
    make('header', { class: 'mv-card-head' },
      make('span', { class: 'mv-card-icon' }, makeIcon(universe.icon)),
      make('div', {}, make('span', { class: 'mv-eyebrow' }, 'Universe'), make('h2', {}, `${universe.name} Universe`)),
      make('button', { class: 'icon-btn mv-card-close', type: 'button', title: 'Close', 'aria-label': 'Close', onclick: close }, makeIcon('x'))),
    universe.description && make('p', { class: 'mv-desc' }, universe.description),
    make('div', { class: 'mv-stats' },
      make('div', {}, make('strong', {}, summary.notes), make('span', {}, 'Notes')),
      make('div', {}, make('strong', {}, summary.categories.length), make('span', {}, 'Categories')),
      make('div', {}, make('strong', {}, summary.topics), make('span', {}, 'Topics'))),
    make('button', { class: 'btn primary mv-enter', type: 'button', onclick: () => enter(universe.id) },
      'Open its knowledge graph', makeIcon('arrowRight')),
    summary.notes
      ? [make('h3', {}, 'Categories'),
         make('div', { class: 'mv-list' }, summary.categories.map((category) =>
           make('a', { class: 'mv-row', href: `#/note/${category.id}` },
             make('span', { class: 'dot', style: { background: universe.accent } }), make('span', {}, category.title), makeIcon('chevron'))))]
      : make('div', { class: 'mv-empty' }, makeIcon('sparkles'), make('p', {}, 'No notes yet. Open it and start the first one in the AI Knowledge Architect.')),
  );
}
