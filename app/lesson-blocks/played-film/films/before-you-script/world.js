// The one big illustrated world of the "Before you script" film: a gated villa community.
// ServiceNow is the builder, each villa is one company's instance, the builder's renovation is the
// upgrade, catalogue furniture is a rule picked from menus, and wiring a family did by hand is a
// script. Every scene lives somewhere in it, left to right, and the camera travels between them
// (scenes.js says where and when). Our own drawings, no ServiceNow logos or screenshots.

import { GROUND, makeRandom } from './world-drawing-kit.js';
import { drawTheCommunity, drawTheInsideOfGoogle } from './world-community.js';
import { drawTheCatalogue, drawThePhone, drawTheSocketRoom, drawTheWardrobes, drawTheSwitchField } from './world-rooms.js';
import { drawTheMenuBricks, drawTheCablePiles, drawTheAdvice, drawTheLaptop } from './world-menus-and-advice.js';

/** The whole world, as drawing code for the film's moving layer. */
export function drawTheWorld() {
  const ground = `<rect x="-3000" y="${GROUND}" width="22000" height="1400" fill="#14261c"/><rect x="-3000" y="${GROUND}" width="22000" height="3" fill="#2f5d3a"/>
      <rect x="900" y="${GROUND + 10}" width="1700" height="18" rx="4" fill="#3f3f46"/>${Array.from({ length: 30 }, (_, i) => `<rect x="${920 + i * 56}" y="${GROUND + 17}" width="28" height="3" fill="#a1a1aa"/>`).join('')}`;
  return ground + drawTheCommunity() + drawTheInsideOfGoogle() + drawTheCatalogue() + drawThePhone() + drawTheSocketRoom()
    + drawTheWardrobes() + drawTheSwitchField() + drawTheMenuBricks() + drawTheCablePiles() + drawTheAdvice() + drawTheLaptop();
}

/** The far layer: stars and distant hills with houses that slide slowly with the camera. */
export function drawTheFarLayer() {
  const random = makeRandom(3);
  const stars = Array.from({ length: 140 }, () => `<circle cx="${(random() * 1920).toFixed(0)}" cy="${(random() * 360).toFixed(0)}" r="${(random() * 1.3 + .3).toFixed(1)}" fill="#fff" opacity="${(random() * .5 + .15).toFixed(2)}"/>`).join('');
  const hills = `<path d="M0 470 Q240 380 480 440 T960 430 T1440 440 T1920 430 V540 H0z" fill="#101c2e"/>`;
  const roofs = Array.from({ length: 30 }, (_, i) => { const x = i * 64 + random() * 20, y = 432 + random() * 18; return `<rect x="${x.toFixed(0)}" y="${(y - 14).toFixed(0)}" width="22" height="14" fill="#15233a"/><polygon points="${(x - 3).toFixed(0)},${(y - 14).toFixed(0)} ${(x + 11).toFixed(0)},${(y - 24).toFixed(0)} ${(x + 25).toFixed(0)},${(y - 14).toFixed(0)}" fill="#15233a"/>`; }).join('');
  return stars + hills + roofs;
}
