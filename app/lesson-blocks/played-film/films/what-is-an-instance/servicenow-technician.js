// The person who looks after ServiceNow's computers (shot 10 of part 1): a technician standing in the data
// centre, seen from behind, checking a server on a tablet. "ServiceNow" is printed on the back of the
// shirt, so a viewer sees at once who looks after the computers: ServiceNow's people, not the company's.

import { piece, HIDDEN } from '../../film-drawing-basics.js';
import { OFFICE_COLOUR as C } from './office-colours.js';

const SHIRT = '#1d4a43';
const TROUSERS = '#2b3140';

/** The technician with their feet at (x, y); starts hidden, so the scene can walk them in. */
export function serviceNowTechnician(x, y) {
  return piece('servicenow-tech', x, y, `<ellipse cx="0" cy="4" rx="80" ry="12" fill="#000" opacity=".35"/>
    <rect x="-44" y="-176" width="38" height="176" rx="12" fill="${TROUSERS}"/><rect x="6" y="-176" width="38" height="176" rx="12" fill="${TROUSERS}"/>
    <path d="M-46 -330 Q-14 -320 -4 -280" stroke="${SHIRT}" stroke-width="24" stroke-linecap="round" fill="none"/>
    <path d="M-70 -150 C-74 -262 -56 -300 -26 -310 L26 -310 C56 -300 74 -262 70 -150z" fill="${SHIRT}"/>
    <path d="M8 -310 L26 -310 C56 -300 74 -262 70 -150 L12 -150z" fill="#000" opacity=".12"/>
    <text x="0" y="-232" font-size="21" font-weight="800" fill="#fff" text-anchor="middle">ServiceNow</text>
    <rect x="-36" y="-206" width="72" height="5" rx="2.5" fill="#62e39a"/>
    <path d="M50 -300 Q92 -318 104 -350" stroke="${SHIRT}" stroke-width="22" stroke-linecap="round" fill="none"/>
    <g transform="rotate(-14 112 -372)"><rect x="86" y="-404" width="56" height="70" rx="7" fill="#1f2430"/><rect x="91" y="-398" width="46" height="58" rx="4" fill="#cfe9df"/>
      <rect x="96" y="-390" width="36" height="6" rx="3" fill="${SHIRT}"/><rect x="96" y="-378" width="28" height="4" rx="2" fill="#62e39a"/><rect x="96" y="-370" width="32" height="4" rx="2" fill="#62e39a"/></g>
    <rect x="-13" y="-334" width="26" height="30" rx="8" fill="${C.skinShade}"/>
    <path d="M-20 -318 Q0 -306 20 -318" stroke="#ffd86b" stroke-width="5" fill="none"/>
    <circle cx="-32" cy="-352" r="6.5" fill="${C.skin}"/><circle cx="32" cy="-352" r="6.5" fill="${C.skin}"/>
    <circle cx="0" cy="-358" r="35" fill="#2a1d17"/>`, HIDDEN);
}
