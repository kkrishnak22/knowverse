// Part 1 of "What is an instance", shot by shot, every move on a spoken English word (the Telugu
// version lands on the matching Telugu words through the `same` pairs in beats-telugish.js). The plan:
// docs/making-played-lessons.md and the film-studio skill. Being rebuilt shot by shot:
//   1–3  the office, the browser, food vs work           scenes-part-1-opening.js (new)
//   4    Asha's first day, she asks for a laptop       below (rebuilt), her desk in asha-first-day.js
//   5    Priya's laptop goes wrong, she reports it      below (rebuilt), the problems in priyas-laptop-problems.js
//   6    the ticket to Kiran's queue, fixed            below (rebuilt), his desk in world-it-desk.js
//   7    everyone at work; the film waits to look closer  scenes-part-1-office-wait.js (new)
//   8    nobody installed anything: the box in the office  below (rebuilt), the box in world-install.js
//   9    amazon.in on Amazon's own computers           below (rebuilt), drawn in amazon-computers.js
//   10   ServiceNow's computers, the technician, the office  below (rebuilt), servicenow-technician.js

import { later, pop, show, hide, go, cam, whip, shake, arc, type, stagger, scene } from '../../film-cue-makers.js';
import { THE_OPENING } from './scenes-part-1-opening.js';
import { THE_OFFICE_WAITS } from './scenes-part-1-office-wait.js';
import { typing, press, fillThePictureWith, startingOn, THE_WHOLE_OFFICE } from './scenes-office-life.js';
import { OFFICE } from './world-office.js';
import { LAPTOP, PHONE, PROBLEM_TEXT } from './world-laptop.js';
import { IT_DESK, FIRST_ROW } from './world-it-desk.js';
import { LAPTOP_SPOT } from './asha-first-day.js';
import { INSTALL_DESK, BOX_RESTS_AT, BURST_TO } from './world-install.js';
import { PAGE_CARDS, SERVICENOW_PAGE_CARDS } from './amazon-computers.js';
import { SERVERS, LIGHT_GROUPS, TECHNICIAN_STANDS_AT } from './world-servers.js';

/** The servers' status lights: each group switches on and off out of step with the others. */
function blinking(from, to) {
  return Array.from({ length: LIGHT_GROUPS }, (_, group) => {
    const cues = [];
    for (let at = from + group * 0.13, on = true; at < to; at += 0.3 + group * 0.04, on = !on) {
      cues.push(on ? show(at, `servers-light-${group}`, 0.05) : hide(at, `servers-light-${group}`, 0.08));
    }
    return cues;
  });
}

// 1 · The office: scenes-shot-1-office.js.

// 4 · Asha's first day: a welcome card, a lanyard, an empty spot for a laptop. She orders one on her screen,
// her manager approves it on the phone, and the laptop drops into the empty spot.
const [ASHA_X, ASHA_Y, ASHA_FILLS] = fillThePictureWith('c6');
const ASHA_ASKS = [
  whip('Take-0.15', ASHA_X, ASHA_Y + 70, 2.0, .7),
  pop('first', 'asha-welcome', .4), show('day', 'asha-lanyard', .3),
  show('laptop', 'asha-laptop-spot', .3), show('laptop+0.4', 'asha-laptop-spot', .25, .5), show('laptop+0.7', 'asha-laptop-spot', .25, 1),
  cam('asks-0.3', ASHA_X, ASHA_Y, ASHA_FILLS, 1.1, 'inout'),
  hide('asks-0.1', 'c6-other', .3),   // she leaves the chat and opens ServiceNow to ask
  go('asks+0.4', 'c6-cursor', 128, 66, .6, 'inout'), press('order', 'c6-arms', 3), ['order', 'c6-cursor', { s: .8 }, .07, 'out'], ['order+0.08', 'c6-cursor', { s: 1 }, .15, 'out'],
  hide('order+0.05', 'c6-order', .08), show('order+0.05', 'c6-ordered', .08), pop('order+0.1', 'c6-stage-waiting', .35), show('order+0.2', 'c7-request', .2),
  cam('company#2-0.3', OFFICE.x, ASHA_Y + 40, 1.0, .8, 'inout'),   // wide enough for both front screens (?film-check, Telugu)
  hide('company#2+0.1', 'c7-other', .3),   // her manager leaves the mail to say yes
  press('company#2+0.5', 'c7-arms', 2), pop('company#2+0.5', 'c7-phone-tick', .4), hide('company#2+1.1', 'c7-phone-tick', .3),
  hide('company#2+0.6', 'c7-request', .1), show('company#2+0.6', 'c7-approved', .1),
  hide('ready', 'c6-ordered', .1), show('ready', 'c6-done', .1), hide('ready', 'c6-stage-waiting', .1), pop('ready', 'c6-stage-approved', .35), show('ready+0.1', 'c6-stage-line', .25),
  show('ready', 'c6-glow', .1), hide('ready+0.6', 'c6-glow', .5),
  cam('ready-0.1', ASHA_X, ASHA_Y + 70, 2.0, .6, 'inout'),
  show('ready+0.25', 'asha-laptop', .05), go('ready+0.25', 'asha-laptop', LAPTOP_SPOT.x, LAPTOP_SPOT.y, .4, 'drop'), hide('ready+0.6', 'asha-laptop-spot', .1),
  pop('ready+0.65', 'asha-laptop-tick', .35), hide('Priya-0.3', 'asha-laptop-tick', .3),
];

// 5 · Her laptop goes wrong, one problem at a time as the voice names it; she reports it on her phone.
const BLINKS = [0, 1, 2, 3].flatMap((i) => [show(later('switch', i * .3), 'laptop-charge-light', .05), hide(later('switch', i * .3 + .15), 'laptop-charge-light', .08)]);
const WIFI_BARS = [0, 1, 2].map((i) => `laptop-wifi-bar-${i}`);
const THE_LAPTOP = [
  whip('Priya-0.25', LAPTOP.x - 150, LAPTOP.y - 30, 1.2),
  show('stops', 'laptop-glitch', .04), hide('stops+0.14', 'laptop-glitch', .04), show('stops+0.14', 'laptop-dead', .04), shake('stops+0.14', 6),
  BLINKS,
  hide('Wi-Fi-0.1', 'laptop-dead', .15), show('Wi-Fi-0.1', 'laptop-wifi', .2),
  stagger('keeps', WIFI_BARS, .25, (at, bar) => hide(at, bar, .12)), pop('dropping+0.4', 'laptop-no-internet', .35),
  hide('slow-0.3', 'laptop-wifi', .15), show('slow-0.3', 'laptop-slow', .2), ['slow-0.3', 'laptop-spinner', { r: 2880 }, 8.5, 'linear'],   // turns until the shot has moved on, in both languages
  cam('opens-0.15', LAPTOP.x + 90, LAPTOP.y - 20, 1.0, .8),
  go('opens', 'phone', PHONE.x, PHONE.y, .7, 'out'),
  type('writes', 'phone-problem', PROBLEM_TEXT, .8),
  ['sends', 'phone-submit', { s: .9 }, .08, 'out'], ['sends+0.1', 'phone-submit', { s: 1 }, .25, 'pop'],
  pop('report-0.3', 'ticket', .4),
];

// 6 · The ticket flies to Kiran's queue at the IT help desk: New, then In Progress when he picks it up,
// Resolved when he fixes it; a quick look back at Priya's laptop, working again.
const THE_IT_DESK = [
  show('lands-0.2', 'it-app', .01),
  whip('lands-0.1', IT_DESK.x, IT_DESK.y - 10, .92, .75),
  go('lands', 'ticket', FIRST_ROW.x, FIRST_ROW.y, .75, 'inout'), ['lands', 'ticket', { s: .55 }, .75, 'inout'],
  hide('team', 'ticket', .15), pop('team', 'it-new-row', .3),
  cam('picks-0.5', IT_DESK.x, IT_DESK.y - 95, 1.5, .6, 'inout'),   // close on the queue, so the row's state can be read
  hide('picks', 'it-new-row', .1), show('picks', 'it-picked-row', .1), show('picks', 'it-glow', .1), hide('up+0.2', 'it-glow', .5),
  typing('it', 43.2, 44.6, 91),
  hide('fixes', 'it-picked-row', .1), show('fixes', 'it-fixed-row', .1),
  whip('fixes+0.15', LAPTOP.x - 150, LAPTOP.y - 30, 1.2, .5), go('fixes', 'phone', PHONE.x, PHONE.y + 520, .2, 'linear'),
  hide('fixes+0.3', 'laptop-slow', .15), pop('fixes+0.45', 'laptop-fixed', .35),
];

// 8 · In the office, an INSTALL box drops onto the desks; nobody looks up, it bursts, a green tick shows.

const BITS = BURST_TO.map((_, i) => `install-bit-${i}`);
const THE_INSTALL_BOX = [
  cam('nobody-0.2', ...THE_WHOLE_OFFICE, .8, 'inout'),   // a push-in would cut off an edge screen (?film-check)
  go('installed-0.35', 'install-box', BOX_RESTS_AT.x, BOX_RESTS_AT.y, .4, 'drop'), shake('installed+0.05', 4),
  typing('p', 51.0, 53.0, 8), typing('c6', 51.1, 53.0, 9),   // everyone keeps working: nobody looks at the box
  hide('anything', 'install-box', .06), shake('anything', 9),
  BITS.map((id, i) => [show('anything', id, .02), arc('anything', id, BOX_RESTS_AT.x + BURST_TO[i][0] * 1.3, BOX_RESTS_AT.y + 260, BOX_RESTS_AT.y + BURST_TO[i][1], .95), hide('anything+0.8', id, .2)]),
  pop('anything+0.3', 'office-install-tick', .45), hide('When', 'office-install-tick', .3),
];

// 9 · amazon.in in a browser: nothing installed (a tick), the shop runs on Amazon's own computers (the
// camera pulls back to racks and their sign), and the browser only shows its pages (cards fly across).
const LAPTOP_MIDDLE = { x: INSTALL_DESK.x - 220, y: INSTALL_DESK.y - 70 };
const AMAZON = [
  whip('When-0.1', LAPTOP_MIDDLE.x, LAPTOP_MIDDLE.y + 10, 1.55, .6),
  show('amazon', 'install-amazon', .25),
  pop('anything#2', 'install-tick', .45),
  show('shop-0.4', 'amazon-racks', .3), cam('shop-0.3', INSTALL_DESK.x + 20, INSTALL_DESK.y - 50, .82, 1.2, 'inout'),
  pop('computers', 'amazon-sign', .45),
  stagger('shows-0.2', PAGE_CARDS, .3, (at, card, i) => [show(at, card, .1), arc(at, card, LAPTOP_MIDDLE.x + 40 - i * 30, LAPTOP_MIDDLE.y, INSTALL_DESK.y - 230, .9), hide(later(at, .85), card, .15)]),
];

// 10 · "ServiceNow works the same way": the racks turn into ServiceNow's, the sign flips, the browser shows
// acme.service-now.com and ServiceNow pages fly in. Then the data centre itself, close on Acme's server,
// pulling back to the whole room while a ServiceNow technician walks in to check a server. Last, back to
// Acme's office, everyone still working: nobody there installs it or looks after it.
const THE_SERVERS = [
  hide('works-0.1', 'amazon-sign', .2), show('works-0.1', 'servicenow-racks', .45), pop('works+0.15', 'servicenow-sign', .45),
  hide('works+0.2', 'install-amazon', .35),
  stagger('same#2-0.2', SERVICENOW_PAGE_CARDS, .25, (at, card, i) => [show(at, card, .1), arc(at, card, LAPTOP_MIDDLE.x + 40 - i * 30, LAPTOP_MIDDLE.y, INSTALL_DESK.y - 230, .8), hide(later(at, .75), card, .15)]),
  whip('called#2-0.15', SERVERS.x, SERVERS.y - 20, 1.45, .6),
  startingOn('called#2', blinking(0, 14).flat()),
  cam('runs#2-0.4', SERVERS.x + 60, SERVERS.y - 90, .62, 1.5, 'inout'),
  go('runs#2-0.2', 'servicenow-tech', TECHNICIAN_STANDS_AT.x, TECHNICIAN_STANDS_AT.y, 1.6, 'out'), show('runs#2-0.2', 'servicenow-tech', .3),
  pop('computers#2', 'servers-sign', .5),
  whip('nobody#2-0.3', ...THE_WHOLE_OFFICE, .6),
  ['p', 'c6', 'c1'].map((id, i) => startingOn('nobody#2', typing(id, 0.3, 4.5, 20 + i))),
];

export const PART_1 = scene(.9, THE_OPENING, ASHA_ASKS, THE_LAPTOP, THE_IT_DESK, THE_OFFICE_WAITS, THE_INSTALL_BOX, AMAZON, THE_SERVERS);
