// Shots 1 to 3 of part 1 (0 to 17 s), every move on a spoken English word:
//   1 "ServiceNow is a website that people use for their work at a company."
//       the whole Acme office; the screens light up left to right on "website", each a different page,
//       and three of them in another work app (mail, chat, a spreadsheet: ServiceNow is not the only one);
//       the camera pushes into Priya's screen and fills the picture by the end of the sentence
//   2 "You open it in a web browser, the same way you open Zomato, Amazon, Flipkart or Rapido."
//       cut into one still browser: the address types acme.service-now.com and the company's page opens;
//       then the page flips on each name, by colour: red, navy, blue, yellow, with its real address
//   3 "Zomato is for ordering food. ServiceNow is for the things you need at work: asking for
//     something, reporting a problem, or getting help."
//       the food site: a card is tapped and the order tracker fills, the way people know it; then the
//       company's ServiceNow page, whose three tiles pop up as the voice names them
// The browser never moves in shots 2 and 3: only the page, the tab and the address change.

import { later, pop, show, hide, go, cam, cut, type, stagger } from '../../film-cue-makers.js';
import { typing, press, nodding, steam, fillThePictureWith, THE_WHOLE_OFFICE } from './scenes-office-life.js';
import { BROWSER, SITES, FIRST_CARD } from './world-browser.js';
import { IN_ANOTHER_APP } from './world-office.js';

const LEFT_TO_RIGHT = ['c1', 'c6', 'c2', 'c3', 'p', 'c7', 'c4'];
const PRIYAS_APP = ['p-app-back', 'p-app-head', 'p-app-nav', 'p-app-title', 'p-app-row-0', 'p-app-row-1', 'p-app-row-2', 'p-app-row-3'];

// 1 · The office wakes up, then the camera goes into Priya's screen.
const THE_OFFICE = [
  cut(0, ...THE_WHOLE_OFFICE),
  cam(0.05, THE_WHOLE_OFFICE[0] + 12, THE_WHOLE_OFFICE[1], THE_WHOLE_OFFICE[2] * 1.02, 2.0, 'out'),   // a slow drift, never a frozen picture
  stagger('website-0.1', LEFT_TO_RIGHT, .08, (at, id) => (id === 'p'
    ? PRIYAS_APP.map((part) => [show(at, part, .15), go(at, part, 0, 0, .3, 'out')])
    : [show(at, `${id}-app`, .15), IN_ANOTHER_APP.includes(id) ? show(at, `${id}-other`, .15) : [],
      show(at, `${id}-glow`, .1), hide(later(at, .18), `${id}-glow`, .5)])),
  typing('c1', 1.4, 3.8, 20), nodding('c1', [1.9, 2.5, 3.1], 1.6), steam('c2', 1.2, 3.9), typing('c6', 1.6, 3.6, 31),
  press('people', 'c3-arms', 2), go('people+0.05', 'c3-scroll', 0, -14, .45, 'out'),
  press('work', 'c4-arms', -3), show('work', 'c4-bar-glow', .12), hide('company', 'c4-bar-glow', .4),
  typing('p', 1.5, 3.9, 7),
  cam('website+0.9', ...fillThePictureWith('p'), 1.7, 'inout'),            // lands as the sentence ends
];

// 2 · One browser; the page flips on each site's name.
const SHOWN = Object.keys(SITES);
function openTheSite(at, name) {
  const others = SHOWN.filter((other) => other !== name).map((other) => hide(at, `browser-${other}`, .06));
  return [...others, show(at, `browser-${name}`, .06), [at, 'browser-address', { text: SITES[name].address }, 0, 'linear'],
    [at, 'browser-tab-title', { text: SITES[name].tab }, 0, 'linear'], [at, 'browser-tab-dot', { fill: SITES[name].colour }, .15, 'out']];
}
const THE_BROWSER = [
  cut('You-0.02', BROWSER.x, BROWSER.y + 12, 1.03), cam('You', BROWSER.x, BROWSER.y - 16, .95, 1.1, 'out'),   // a little room at the top for the part badge
  show('open', 'browser-caret', .05), type('open', 'browser-address', SITES.servicenow.address, .6), go('open', 'browser-caret', 160, 0, .6, 'linear'),
  hide('browser-0.1', 'browser-caret', .1),
  show('browser', 'browser-servicenow', .1), ['browser', 'browser-tab-title', { text: SITES.servicenow.tab }, 0, 'linear'], ['browser', 'browser-tab-dot', { fill: SITES.servicenow.colour }, .15, 'out'],
  openTheSite('Zomato', 'zomato'), openTheSite('Amazon', 'amazon'), openTheSite('Flipkart', 'flipkart'), openTheSite('Rapido', 'rapido'),
];

// 3 · Food is ordered on the food site; work is asked for on ServiceNow.
const FOOD_AND_WORK = [
  openTheSite('Zomato#2', 'zomato'),
  show('Zomato#2+0.1', 'browser-pointer', .15), go('Zomato#2+0.1', 'browser-pointer', FIRST_CARD.x, FIRST_CARD.y, .55, 'inout'),
  ['ordering-0.12', 'browser-pointer', { s: .85 }, .07, 'out'], ['ordering-0.04', 'browser-pointer', { s: 1 }, .15, 'out'], show('ordering-0.1', 'browser-food-picked', .1),
  show('ordering', 'browser-tracker', .2), go('ordering', 'browser-tracker', 0, 0, .45, 'out'),
  show('ordering+0.15', 'browser-track-0', .2), show('ordering+0.46', 'browser-track-1', .2), show('ordering+0.95', 'browser-track-2', .2),
  [hide('ServiceNow#2', 'browser-tracker', .1), go('ServiceNow#2', 'browser-tracker', 0, 120, .1, 'out'), hide('ServiceNow#2', 'browser-pointer', .1), hide('ServiceNow#2', 'browser-food-picked', .05)],
  openTheSite('ServiceNow#2', 'servicenow'),
  type('things', 'browser-search', 'What do you need at work?', .9),
  pop('asking', 'browser-tile-0', .5), pop('reporting', 'browser-tile-1', .5), pop('help', 'browser-tile-2', .5),
];

export const THE_OPENING = [THE_OFFICE, THE_BROWSER, FOOD_AND_WORK];
