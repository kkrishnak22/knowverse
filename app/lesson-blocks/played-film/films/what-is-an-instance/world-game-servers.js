// Shots 5 and 6 of part 2 of "What is an instance": the game company's computers (servers). Three racks;
// behind the glass of every unit sit three small worlds, each under its own dome, with walls between them,
// so many groups' worlds live on the same computers and are still kept apart. Priya's world glows in her
// colour in the middle rack, Ravi's is next to it. To the right stand ServiceNow's computers, drawn
// exactly as in part 1 (amazon-computers.js), for "just like ServiceNow". Priya's kite, in the close-up,
// drifts towards Ravi's world and bounces back off her dome.

import { piece, TINY, world, player, COLOUR } from './game-world-kit.js';
import { rack, SERVICENOW_LOOK } from './amazon-computers.js';
import { RAVIS_GROUP } from './world-ravi.js';
import { PRIYAS_GROUP, PRIYAS_COLOUR, THE_GAME_SERVERS, playerOf } from './priyas-game-group.js';
import { DOME, daytimeSign } from './world-her-own-world.js';

const LEFT = THE_GAME_SERVERS.x - 480;
const TOP = THE_GAME_SERVERS.y - 270;
const GAME_LOOK = { frame: '#2a1f3d', unit: '#3b2d56', glass: '#16243a', sign: '#3b2d56', words: '#ffd7c2' };
const LIGHTS = ['#22c55e', '#38bdf8', '#f59e0b'];
const OTHER_GROUPS = ['#f97316', '#ec4899', '#14b8a6', '#eab308', '#64748b'];
const MINI = .085;
const UNIT = { width: 220, height: 66, step: 74 };
const PRIYAS_PLACE = { rack: 1, unit: 2, slot: 1 };
const RAVIS_PLACE = { rack: 1, unit: 2, slot: 2 };

/** The middle of a small world behind a unit's glass, in the film's world. */
export function whereTheSmallWorldIs({ rack: r, unit, slot }) {
  const rackX = LEFT + 250 + r * 230;
  return { x: rackX - UNIT.width / 2 + 16 + (UNIT.width - 50) * (slot + .5) / 3, y: TOP + 100 + unit * UNIT.step + 44 };
}

const sameAs = (a, b) => a.rack === b.rack && a.unit === b.unit && a.slot === b.slot;

/** One small world: island, players, dome; Priya's and Ravi's also carry their sign, big enough for the close-up. */
function smallWorld(place, index) {
  const { x, y } = whereTheSmallWorldIs(place);
  let people = [0, 1, 2].map((i) => `<g transform="translate(${-60 + i * 40} 0) scale(.8)">${player(OTHER_GROUPS[index % 5])}</g>`).join('');
  let sign = '';
  if (sameAs(place, PRIYAS_PLACE)) {
    people = PRIYAS_GROUP.map((person, i) => `<g transform="translate(${-70 + i * 50} 0) scale(.8)">${playerOf(person)}</g>`).join('');
    sign = `<g transform="translate(-150 -6) scale(2)">${daytimeSign('Priya’s world', PRIYAS_COLOUR, '#0369a1')}</g>`;
  } else if (sameAs(place, RAVIS_PLACE)) {
    people = RAVIS_GROUP.map(([, , shirt], i) => `<g transform="translate(${-50 + i * 50} 0) scale(.8)">${player(shirt)}</g>`).join('');
    sign = `<g transform="translate(-150 -6) scale(2)">${daytimeSign('Ravi’s world', COLOUR.ravi, '#6d28d9')}</g>`;
  }
  return `<g transform="translate(${x.toFixed(1)} ${y}) scale(${MINI})">${world('#fff')}${sign}${people}<g transform="scale(1)">${DOME}</g></g>`;
}

/** One game rack: units with glass fronts, three small worlds behind each, walls between them, a light. */
function gameRack(r) {
  const x = LEFT + 250 + r * 230;
  const units = Array.from({ length: 5 }, (_, unit) => {
    const y = TOP + 100 + unit * UNIT.step;
    const walls = [1, 2].map((k) => `<rect x="${x - 94 + 170 * k / 3 - 1}" y="${y + 6}" width="2" height="54" fill="#64748b"/>`).join('');
    const worlds = [0, 1, 2].map((slot) => smallWorld({ rack: r, unit, slot }, r * 15 + unit * 3 + slot)).join('');
    return `<rect x="${x - 102}" y="${y}" width="204" height="${UNIT.height}" rx="6" fill="${GAME_LOOK.unit}"/>
      <rect x="${x - 94}" y="${y + 6}" width="170" height="54" rx="4" fill="${GAME_LOOK.glass}"/>${worlds}${walls}
      <circle cx="${x + 90}" cy="${y + 33}" r="5" fill="${LIGHTS[unit % 3]}"/>`;
  }).join('');
  return `<rect x="${x - 110}" y="${TOP + 90}" width="220" height="386" rx="10" fill="${GAME_LOOK.frame}"/>${units}`;
}

const sign = (text, look, width) => `<rect x="${-width / 2}" y="-28" width="${width}" height="52" rx="12" fill="${look.sign}"/>
  <text y="8" font-size="24" font-weight="800" fill="${look.words}" text-anchor="middle">${text}</text>`;

const serversTag = `<rect x="-70" y="-20" width="140" height="40" rx="20" fill="#fff" stroke="#3b2d56" stroke-width="2.5"/>
  <text y="7" font-size="20" font-weight="800" fill="#3b2d56" text-anchor="middle">servers</text>`;

const kite = `<g transform="scale(.12)"><path d="M0 -26 L20 0 L0 26 L-20 0z" fill="#ff7a59"/><path d="M0 -26 V26 M-20 0 H20" stroke="#ffd7c2" stroke-width="2"/>
  <path d="M0 26 q8 14 -4 26 q-10 12 2 24" stroke="#ff7a59" stroke-width="2.5" fill="none"/></g>`;

/** The computer room: wall, floor, three game racks, ServiceNow's three racks, signs, Priya's glow, her kite. */
export function drawTheGameServers() {
  const priya = whereTheSmallWorldIs(PRIYAS_PLACE);
  const room = `<defs><linearGradient id="server-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eef5"/><stop offset="1" stop-color="#d5dee9"/></linearGradient></defs>
    <rect x="${LEFT - 300}" y="${TOP - 300}" width="2000" height="782" fill="url(#server-wall)"/><rect x="${LEFT - 300}" y="${TOP + 452}" width="2000" height="300" fill="#b8c4d3"/>`;
  const serviceNowRacks = [0, 1, 2].map((i) => rack(LEFT + 980 + i * 122, TOP + 120, SERVICENOW_LOOK)).join('');
  return room + [0, 1, 2].map(gameRack).join('') + serviceNowRacks
    + piece('priya-glow', priya.x, priya.y - 6, `<ellipse rx="27" ry="21" fill="${PRIYAS_COLOUR}" opacity=".2" stroke="${PRIYAS_COLOUR}" stroke-width="2.5"/>`, 'data-o="0"')
    + piece('game-servers-sign', THE_GAME_SERVERS.x, TOP + 52, sign('Kite Islands’ computers', GAME_LOOK, 380), TINY)
    + piece('servers-tag', THE_GAME_SERVERS.x + 290, TOP + 52, serversTag, TINY)
    + piece('servicenow-racks-sign', LEFT + 1102, TOP + 72, sign('ServiceNow’s computers', { sign: SERVICENOW_LOOK.sign, words: SERVICENOW_LOOK.signWords }, 360), TINY)
    + piece('priyas-kite', priya.x + 4, priya.y - 14, kite, 'data-o="0"')
    + piece('kite-bump', priya.x + 18, priya.y - 14, '<g stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"><path d="M0 -6 l4 -4"/><path d="M1 0 h6"/><path d="M0 6 l4 4"/></g>', TINY);
}

export const PRIYAS_SMALL_WORLD = whereTheSmallWorldIs(PRIYAS_PLACE);
/** The top middle of the unit Priya's world sits in. */
export const PRIYAS_UNIT = { x: LEFT + 250 + PRIYAS_PLACE.rack * 230, y: TOP + 100 + PRIYAS_PLACE.unit * UNIT.step };
/** The camera on both kinds of computers at once. */
export const BOTH_KINDS_OF_COMPUTERS = [LEFT + 760, THE_GAME_SERVERS.y - 20, .72];
