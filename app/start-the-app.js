// The frame of the app: everything around the pages.
//
// This file starts the app. After that it:
//   - shows the right page for the address (the part after # in the address bar),
//   - builds the menu down the left side and the bar along the top,
//   - opens the search box on Ctrl K (the box itself is app/search/search-box.js),
//   - shows the English / Telugish switch.
//
// Each page lives in its own folder in app/ (learn/learn-page.js, search/search-box.js …). A page file has open(where, whatToShow): it builds
// the page inside `where` and gives back a function that closes the page again.
//
// Browser words (clicks, keys, the address) come from ./shared/browser-words.js in plain English.

import { findOnPage, putInside, setText, setTheTabTitle, switchLook, removeAllLooks, currentAddress, changeTheAddress, plainTextFromAddress, addressOptions, theWindow, whenThisHappens, whenClicked, whenTheAddressChanges, whenKeyPressed } from './shared/browser-words.js';
import { make, showInside, emptyOut, makeIcon, fillInTheIcons, showAMessage, howMany } from './shared/page-pieces.js';
import { readSettings, isGitHubConnected, rememberChoices } from './shared/saved-in-this-browser.js';
import { loadTheLibrary, library, whenTheLibraryChanges, showUniverse, universeOfNoteId, currentUniverse } from './notes/all-notes.js';
import { LANGUAGES, chosenLanguage, chooseLanguage } from './shared/language.js';
import * as multiverseView from './home-multiverse/multiverse-page.js';
import * as graphView from './knowledge-graph/knowledge-graph-page.js';
import * as docsView from './documentation/documentation-page.js';
import * as architectView from './ai-note-writer/ai-note-writer-page.js';
import * as learnView from './learn/learn-page.js';
import { openSettings } from './ai-note-writer/settings-window.js';
import { openTheSearchBox } from './search/search-box.js';
import { installPeek } from './notes/quick-look-panel.js';
import { installTooltips } from './shared/tooltips.js';
import { installWordCards } from './notes/underlined-words.js';

// ---------- which page goes with which address ----------

// The address #/learn/mission-1 means: the "learn" page, showing "mission-1".
const PAGES = {
  '': { code: multiverseView, name: 'Multiverse', menuButton: 'home' },
  u: { code: graphView, name: 'Graph', menuButton: 'graph' }, // #/u/<universe>: step into a universe
  graph: { code: graphView, name: 'Graph', menuButton: 'graph' },
  note: { code: docsView, name: 'Documentation', menuButton: 'note' },
  learn: { code: learnView, name: 'Learn', menuButton: 'learn' },
  architect: { code: architectView, name: 'Knowledge Architect', menuButton: 'architect' },
};
const theHomePage = PAGES[''];

// These pages put their own name in the browser tab (the note's or the lesson's title).
const pagesThatNameTheirOwnTab = [docsView, learnView];

/** Go to another address in the app, or show the page again if we are already there. */
function goTo(address) {
  if (currentAddress() === address) showTheRightPage();
  else changeTheAddress(address);
}

/** Split the address into the page's name and what it should show: #/learn/a/b → 'learn' and 'a/b'. */
function readTheAddressBar() {
  const [pageName, ...rest] = currentAddress().replace(/^#\/?/, '').split('/');
  return { pageName, whatToShow: rest.map(plainTextFromAddress).join('/') };
}

const isOnTheHomePage = () => currentAddress().replace(/^#\/?/, '') === '';

let pageOnScreen = null; // { code, close }: the page showing now, and how to close it

/** Read the address bar and show the page it asks for. */
function showTheRightPage() {
  let { pageName, whatToShow } = readTheAddressBar();
  const page = PAGES[pageName] || theHomePage;

  // Step into the right universe first. #/u/<id> enters one; a note, graph or learn address
  // carries its universe at the start of the note's id.
  if (pageName === 'u') {
    const thereIsSuchAUniverse = showUniverse(whatToShow);
    if (!thereIsSuchAUniverse) return goTo('#/');
    whatToShow = '';
  } else if (['graph', 'note', 'learn'].includes(pageName) && universeOfNoteId(whatToShow)) {
    showUniverse(universeOfNoteId(whatToShow));
  }

  const theSamePageIsShowing = pageOnScreen?.code === page.code;
  if (theSamePageIsShowing && page.code.update) page.code.update(whatToShow); // it can change what it shows without starting over
  else openPage(page, whatToShow);

  putThePageNameOnScreen(page);
  showTheLibraryCounts();
  highlightTheMenuButton(page.menuButton);
}

/** Close the page on screen and open this one in the main area. */
function openPage(page, whatToShow) {
  pageOnScreen?.close?.();
  const theMainArea = findOnPage('#view');
  emptyOut(theMainArea);
  removeAllLooks(theMainArea);
  pageOnScreen = { code: page.code, close: page.code.open(theMainArea, whatToShow) };
}

/** The page's name in the browser tab and in the top bar. */
function putThePageNameOnScreen(page) {
  const atHome = page.code === multiverseView;
  const nameWithUniverse = () => `${currentUniverse().name} ${page.name}`;
  if (!pagesThatNameTheirOwnTab.includes(page.code)) setTheTabTitle(`${atHome ? page.name : nameWithUniverse()} · ${library.name}`);
  setText(findOnPage('#topbar-view'), atHome ? page.name : `${currentUniverse().name} Universe  /  ${page.name}`);
}

/** Open the search box (app/search/search-box.js); a choice in it moves to its page with goTo. */
const openTheSearch = () => openTheSearchBox({ goTo });

// ---------- the menu down the left side and the bar along the top ----------

const menuButtons = new Map(); // which page → its button in the side menu

/** Build the side menu, and make the search button in the top bar open the search box. */
function buildTheSideMenuAndTopBar() {
  putInside(findOnPage('#rail-nav'),
    menuButton('orbit', 'Multiverse', { forPage: 'home', whenPressed: () => goTo('#/') }),
    menuButton('graph', 'Knowledge graph', { forPage: 'graph', whenPressed: () => goTo('#/graph') }),
    menuButton('book', 'Documentation', { forPage: 'note', whenPressed: () => goTo('#/note') }),
    menuButton('learn', 'Learn', { forPage: 'learn', whenPressed: () => goTo('#/learn') }),
    menuButton('sparkles', 'AI Knowledge Architect', { forPage: 'architect', whenPressed: () => goTo('#/architect') }),
    menuButton('search', 'Search (Ctrl K)', { whenPressed: openTheSearch }),
  );
  putInside(findOnPage('#rail-foot'), menuButton('settings', 'Settings', { whenPressed: () => openSettings() }));
  whenClicked(findOnPage('#search-trigger'), openTheSearch);
  fillInTheIcons(); // the icons written straight into index.html
  showTheLibraryCounts();
}

/** One round button in the side menu: an icon, with its name shown when the mouse rests on it. */
function menuButton(iconName, name, { forPage = null, whenPressed }) {
  const button = make('button', { class: 'rail-btn', type: 'button', title: name, 'aria-label': name, 'data-tip-side': 'right', 'data-nav': forPage, onclick: whenPressed }, makeIcon(iconName));
  if (forPage) menuButtons.set(forPage, button);
  return button;
}

/** Light up the menu button of the page on screen, and only that one. */
function highlightTheMenuButton(whichPage) {
  for (const [page, button] of menuButtons) switchLook(button, 'active', page === whichPage);
}

/** The counts in the top right (universes, notes, links) and where new notes get saved. */
function showTheLibraryCounts() {
  const settings = readSettings();
  const savesToGitHub = isGitHubConnected(settings);
  const atHome = isOnTheHomePage();
  showInside(findOnPage('#topbar-status'),
    make('span', { class: 'stat' }, atHome ? howMany(library.universes.length, 'universe') : howMany(library.notes.length, 'note')),
    make('span', { class: 'stat' }, atHome ? howMany(library.allNotes.length, 'note') : howMany(library.links.length, 'link')),
    make('button', {
      class: `pill ${savesToGitHub ? 'ok' : ''}`, type: 'button',
      title: savesToGitHub ? 'Approved notes are committed to this repository' : 'GitHub is not connected — notes publish to this browser only',
      onclick: () => openSettings('github'),
    }, makeIcon('github'), make('span', {}, savesToGitHub ? `${settings.ghOwner}/${settings.ghRepo}` : 'Local vault')),
  );
}

/** The English / Telugish switch in the top bar. Translated pages follow it. */
function showTheLanguageSwitch() {
  showInside(findOnPage('#lang-switch'), LANGUAGES.map((language) => {
    const isChosen = language.id === chosenLanguage();
    return make('button', {
      type: 'button', class: isChosen ? 'on' : '', 'aria-pressed': String(isChosen),
      title: language.id === 'te' ? 'Telugish: Telugu written in English letters. The rover game and Learn are translated; more pages coming.' : 'English',
      onclick: () => chooseLanguage(language.id),
    }, language.label);
  }));
}

// ---------- starting the app ----------

/**
 * Developer tools (frame meter, quality audit, scenario sweep, voice board, film director) load
 * only when the address asks for them before the #: ?dev, ?perf, ?audit, ?sweep, ?voice, ?director, ?film-check.
 */
function loadTheDeveloperToolsAskedFor(options) {
  if (['dev', 'perf', 'audit', 'sweep', 'sweep-child'].some((word) => options.has(word))) {
    import('./developer-tools/developer-panel.js').then((tools) => tools.installDevtools(options));
  }
}
function loadTheToolsThatNeedTheNotes(options) {
  if (options.has('voice')) import('./developer-tools/voice-studio.js').then((tools) => tools.installVoiceBoard()); // see app/developer-tools/voice-studio.js
  if (options.has('film-check')) import('./developer-tools/film-frame-checker.js').then((tools) => tools.installFilmChecker(options)); // see app/developer-tools/film-frame-checker.js
  if (options.has('director')) import('./developer-tools/film-shot-framer.js').then((tools) => tools.installDirector()); // see app/developer-tools/film-shot-framer.js
}

async function startTheApp() {
  const options = addressOptions();
  loadTheDeveloperToolsAskedFor(options);
  installTooltips();
  buildTheSideMenuAndTopBar();
  showTheLanguageSwitch();
  whenThisHappens('kv-lang-changed', showTheLanguageSwitch);
  whenKeyPressed((key) => {
    if (key.withControl && key.name.toLowerCase() === 'k') {
      key.stopTheUsualAction(); // Ctrl K would otherwise go to the browser's own search
      openTheSearch();
    }
  });
  whenTheLibraryChanges(showTheLibraryCounts);
  whenThisHappens('snu:settings', showTheLibraryCounts, { on: theWindow });

  putInside(findOnPage('#view'), make('div', { class: 'loading' }, make('div', { class: 'orbit' }), make('p', {}, 'Mapping the universe…')));
  await loadTheLibrary();
  setText(findOnPage('.topbar-name'), library.name);
  const noNotesCouldLoad = library.loadingError && !library.notes.length;
  if (noNotesCouldLoad) showAMessage(`Could not load notes: ${library.loadingError}`, 'error', 7000);

  loadTheToolsThatNeedTheNotes(options);
  installPeek();
  // The old practice arena (removed 2026-12) saved its scores here; forget them. This line can go in 2027.
  rememberChoices({ practiceArena: undefined });
  installWordCards();
  whenTheAddressChanges(showTheRightPage);
  showTheRightPage();
}

startTheApp();
