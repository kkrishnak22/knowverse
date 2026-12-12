// Part 5 of "What is an instance", "Its own address" (pieces in world-its-own-address.js). Every cue fires
// on a spoken English word; Telugu follows through the `same` pairs in beats-telugish.js.
//   1 "To join Priya's world, her friends tap the link she sent them": beside Priya's world, Meena's
//     phone shows Priya's chat and the link card; a tap on "Join Priya's world".
//   2 "it takes them straight into her world and nobody else's": a dotted path runs from the card into
//     Priya's world, and her dome glows.
//   3 "Each company's ServiceNow has its own address… Acme's employees type it into their browser, and
//     it opens Acme's ServiceNow and nobody else's": back in part 1's browser, emptied; the address bar
//     glows, acme.service-now.com is typed, Acme's page opens, and "acme" gets a line and a tag.

import { pop, show, hide, go, cam, whip, type, scene } from '../../film-cue-makers.js';
import { HER_WORLD_AND_THE_PHONE } from './world-its-own-address.js';
import { BROWSER, SITES } from './world-browser.js';

const OTHER_PAGES = ['zomato', 'amazon', 'flipkart', 'rapido', 'servicenow'].map((name) => `browser-${name}`);

const THE_INVITE = [
  cam(0, ...HER_WORLD_AND_THE_PHONE, 1.0, 'inout'),
  show('join-0.2', 'meenas-phone', .4), pop('join', 'meenas-phone-tag', .4),
  pop('link+0.3', 'join-tap', .3), hide('link+0.8', 'join-tap', .3),
  show('straight-0.2', 'join-path', .5), show('straight', 'priya-bubble', .4, .9),
  ['nobody', 'priya-bubble', { s: 1.04, o: 1 }, .15, 'out'], ['nobody+0.15', 'priya-bubble', { s: 1, o: .9 }, .4, 'out'],
];

const THE_BROWSER_AGAIN = [
  hide('ServiceNow-0.1', 'priya-bubble', .3),
  whip('ServiceNow-0.2', BROWSER.x, BROWSER.y - 16, .95),
  ...OTHER_PAGES.map((id) => hide('ServiceNow-0.2', id, .05)), hide('ServiceNow-0.2', 'browser-pointer', .05), hide('ServiceNow-0.2', 'browser-tracker', .05),
  ['ServiceNow-0.2', 'browser-address', { text: '' }, 0, 'linear'], ['ServiceNow-0.2', 'browser-tab-title', { text: 'New tab' }, 0, 'linear'],
  ['ServiceNow-0.2', 'browser-tab-dot', { fill: '#cbd5e1' }, 0, 'linear'], go('ServiceNow-0.2', 'browser-caret', 0, 0, 0, 'linear'),
  show('address-0.2', 'address-bar-glow', .3, 1), show('address', 'browser-caret', .05),
  hide('type-0.2', 'address-bar-glow', .4),
  type('type', 'browser-address', SITES.servicenow.address, .9), go('type', 'browser-caret', 160, 0, .9, 'linear'), hide('type+1.0', 'browser-caret', .1),
  show('opens', 'browser-servicenow', .15), ['opens', 'browser-tab-title', { text: SITES.servicenow.tab }, 0, 'linear'],
  ['opens', 'browser-tab-dot', { fill: SITES.servicenow.colour }, .15, 'out'],
  pop('nobody#2', 'address-name-line', .3), pop('nobody#2+0.2', 'address-name-tag', .45),
];

export const PART_5 = scene(1, THE_INVITE, THE_BROWSER_AGAIN);
