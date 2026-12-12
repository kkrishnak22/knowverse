// The one big world of the "What is an instance" film. Far left, the places of part 1, right to left
// in the order the camera visits them: the office, the browser, Priya's laptop desk, the IT help desk,
// the desk where the install box bursts, ServiceNow's data centre (world-*.js), and the ticket that
// travels between them. Part 2 adds lunch at Priya's desk and her game phone (world-lunch.js,
// game-phone.js), and far below everything the crowd of players, her group's own world and the game
// company's computers (world-crowd.js, world-her-own-world.js, world-game-servers.js). Then parts 3 and 4,
// in the same daytime sky (world-two-worlds.js): Ravi's world on the left, Priya's on the right; and
// part 5's invite on Meena's phone and the address-bar marks (world-its-own-address.js). scenes.js says where the camera
// goes and when. Our own drawings.

import { makeRandom } from './game-world-kit.js';
import { drawRavisWorld } from './world-ravi.js';
import { drawPriyasWorld } from './world-priya.js';
import { drawTheSkyOfBothWorlds } from './world-two-worlds.js';
import { drawItsOwnAddress } from './world-its-own-address.js';
import { drawTheOffice } from './world-office.js';
import { drawTheBrowser } from './world-browser.js';
import { drawTheLaptopDesk } from './world-laptop.js';
import { drawTheItDesk } from './world-it-desk.js';
import { drawTheInstallDesk } from './world-install.js';
import { drawTheServerRoom } from './world-servers.js';
import { drawTheTicket } from './world-ticket.js';
import { drawLunchAtPriyasDesk, PRIYAS_DESK } from './world-lunch.js';
import { drawTheGamePhone } from './game-phone.js';
import { ROUND_PICTURE_SHAPE } from './priyas-game-group.js';
import { drawTheCrowd } from './world-crowd.js';
import { drawHerOwnWorld } from './world-her-own-world.js';
import { drawTheGameServers } from './world-game-servers.js';
import { drawTheGameServerCloseUps } from './world-game-servers-closer.js';

/** Where Priya's phone is when she holds it up (world-lunch.js draws her arm). */
const PRIYAS_HAND = { x: PRIYAS_DESK.x + 98, y: PRIYAS_DESK.y + 6 };

/** The whole world, as drawing code for the film's moving layer. */
export function drawTheWorld() {
  const partOne = drawTheOffice() + drawTheBrowser() + drawTheLaptopDesk() + drawTheItDesk() + drawTheInstallDesk() + drawTheServerRoom();
  const partTwo = ROUND_PICTURE_SHAPE + drawLunchAtPriyasDesk() + drawTheGamePhone(PRIYAS_HAND)
    + drawTheCrowd() + drawHerOwnWorld() + drawTheGameServers() + drawTheGameServerCloseUps();
  return partOne + partTwo + drawTheSkyOfBothWorlds() + drawRavisWorld() + drawPriyasWorld() + drawItsOwnAddress() + drawTheTicket();
}

/** The far layer: stars and a few faraway worlds of other groups, sliding slowly with the camera. */
export function drawTheFarLayer() {
  const random = makeRandom(11);
  const stars = Array.from({ length: 150 }, () => `<circle cx="${(random() * 1920).toFixed(0)}" cy="${(random() * 540).toFixed(0)}" r="${(random() * 1.3 + .3).toFixed(1)}" fill="#fff" opacity="${(random() * .5 + .15).toFixed(2)}"/>`).join('');
  const farWorlds = Array.from({ length: 9 }, (_, i) => {
    const x = 90 + i * 210 + random() * 60;
    const y = 90 + random() * 360;
    const size = 18 + random() * 22;
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})" opacity=".35"><rect x="${-size}" y="-4" width="${size * 2}" height="8" rx="4" fill="#2f6f4a"/>
      <path d="M${-size} 3 L0 ${size * .9} L${size} 3z" fill="#3b2a1d"/></g>`;
  }).join('');
  return stars + farWorlds;
}
