// Shot 3 of part 2 of "What is an instance": lakhs of people playing the same game, each a small figure
// holding a glowing phone, in rows that run back to a hazy horizon, with a live "playing now" counter.
// Priya's group of four stands in the front middle. Under the coloured crowd lies the same crowd in grey,
// so hiding the coloured rows one after another sends a grey wave across everyone she doesn't play with.
// Above the crowd is open sky, where her group's own world floats (world-her-own-world.js).

import { piece, TINY, makeRandom } from './game-world-kit.js';
import { PRIYAS_GROUP, PRIYAS_COLOUR, THE_CROWD, roundPictureOf } from './priyas-game-group.js';

export const CROWD_ROWS = 15;
const SHIRTS = ['#5b8def', '#ef8a62', '#6cc0a8', '#a78bfa', '#f2c14e', '#e85d75', '#4fb3d9', '#8bc34a', '#f59e0b', '#94a3b8'];
const SKINS = ['#e9b48f', '#c98b62', '#b97a52', '#d9a07a'];
const GREY = { shirt: '#cbd2db', skin: '#d6dbe2', phone: '#e2e8f0' };
const LEFT = THE_CROWD.x - 480;
const TOP = THE_CROWD.y - 270;

const smallPlayer = (x, y, size, look) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(3)})">
  <rect x="-9" y="-6" width="18" height="16" rx="7" fill="${look.shirt}"/><circle cy="-13" r="7" fill="${look.skin}"/>
  <rect x="-4" y="-4" width="8" height="10" rx="2" fill="${look.phone}"/></g>`;

/** Where every small player stands, row by row (further rows smaller), leaving room for Priya's group. */
function wherePlayersStand() {
  const random = makeRandom(7);
  return Array.from({ length: CROWD_ROWS }, (_, row) => {
    const depth = row / (CROWD_ROWS - 1);
    const y = 150 + depth ** 1.35 * 400;
    const size = .35 + depth * 1.25;
    const gap = 21 * size;
    const start = random() * gap;
    return Array.from({ length: Math.floor(1000 / gap) + 2 }, (_, i) => ({ x: -20 + start + i * gap, y, size, look: { shirt: SHIRTS[Math.floor(random() * 10)], skin: SKINS[Math.floor(random() * 4)], phone: '#e0f7ff' } }))
      .filter((spot) => !(spot.x > 380 && spot.x < 580 && spot.y > 270 && spot.y < 380));
  });
}

/** Priya's group in the front middle: a body, a round picture as the head, a phone; `names` under them. */
function priyasGroupInTheCrowd() {
  return PRIYAS_GROUP.map((person, i) => `<g transform="translate(${393 + i * 58} ${328 + (i === 1 || i === 2 ? 8 : 0)})">
    <rect x="-17" y="4" width="34" height="30" rx="13" fill="${person.shirt}"/>
    <g transform="translate(0 -10) scale(.85)">${roundPictureOf(person)}</g>
    <rect x="-6" y="10" width="12" height="15" rx="2.5" fill="#1f2430"/><rect x="-4.5" y="12" width="9" height="11" rx="1.5" fill="#bfe3f7"/></g>`).join('');
}

const theirNames = PRIYAS_GROUP.map((person, i) => `<text x="${393 + i * 58}" y="${382 + (i === 1 || i === 2 ? 8 : 0)}" font-size="13" font-weight="700" fill="#0369a1" text-anchor="middle">${person.name}</text>`).join('');

const ringRoundTheGroup = `<ellipse cx="480" cy="330" rx="140" ry="62" fill="${PRIYAS_COLOUR}" opacity=".18"/>
  <ellipse cx="480" cy="330" rx="140" ry="62" fill="none" stroke="#0ea5e9" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/>`;

const playingNowCounter = `<rect x="-150" y="-26" width="300" height="52" rx="26" fill="#fff" opacity=".95"/>
  <circle cx="-118" cy="0" r="13" fill="#22c55e" opacity=".25"/><circle cx="-118" cy="0" r="8" fill="#22c55e"/>
  <text x="8" y="9" font-size="25" font-weight="800" fill="#16324f" text-anchor="middle">12,40,000 <tspan font-size="17" font-weight="600" fill="#475569">playing now</tspan></text>`;

/** The sky over the crowd and Priya's world, from deep blue at the top to the warm ground of the crowd. */
const daytimeSky = `<defs><linearGradient id="daytime-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0f2"/>
  <stop offset=".48" stop-color="#d4eefa"/><stop offset=".62" stop-color="#f6efe4"/><stop offset="1" stop-color="#efe2cf"/></linearGradient>
  <linearGradient id="far-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f0"/><stop offset=".3" stop-color="#eef0ec" stop-opacity=".9"/><stop offset="1" stop-color="#f3ede4" stop-opacity="0"/></linearGradient></defs>
  <rect x="${LEFT - 400}" y="${TOP - 700}" width="1760" height="1300" fill="url(#daytime-sky)"/>`;

/** The whole crowd: sky, grey crowd, coloured crowd in rows, haze, Priya's group, ring, names and counter. */
export function drawTheCrowd() {
  const rows = wherePlayersStand();
  const greyCrowd = rows.flat().map((spot) => smallPlayer(spot.x, spot.y, spot.size, GREY)).join('');
  const colouredRows = rows.map((row, r) => piece(`crowd-row-${r}`, 0, 0, row.map((spot) => smallPlayer(spot.x, spot.y, spot.size, spot.look)).join(''))).join('');
  return daytimeSky + `<g transform="translate(${LEFT} ${TOP})">${greyCrowd}${colouredRows}
    <rect y="120" width="960" height="130" fill="url(#far-haze)"/></g>`
    + piece('crowd-ring', LEFT, TOP, ringRoundTheGroup, 'data-o="0"')
    + piece('crowd-four', LEFT, TOP, priyasGroupInTheCrowd())
    + piece('crowd-names', LEFT, TOP, theirNames, 'data-o="0"')
    + piece('playing-now', THE_CROWD.x, TOP + 62, playingNowCounter, TINY);
}
