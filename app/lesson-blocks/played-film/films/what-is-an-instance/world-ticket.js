// The ticket Priya's report makes (part 1, shots 4 and 5): a small card that pops out of her phone,
// flies across to the IT help desk and drops into the queue. Drawn on top of every place, so it can
// travel between them.

import { piece, TINY } from '../../film-drawing-basics.js';
import { PHONE } from './world-laptop.js';

export const TICKET_STARTS = { x: PHONE.x, y: PHONE.y - 60 };

export function drawTheTicket() {
  return piece('ticket', TICKET_STARTS.x, TICKET_STARTS.y, `<rect x="-120" y="-44" width="240" height="88" rx="14" fill="#fff"/>
    <rect x="-120" y="-44" width="12" height="88" rx="6" fill="#f5b544"/>
    <text x="-96" y="-12" font-size="16" font-weight="800" fill="#1d4a43">INC0010042</text>
    <text x="-96" y="16" font-size="15" fill="#334155">Laptop won't turn on</text>
    <rect x="44" y="-30" width="58" height="22" rx="11" fill="#f5b544" opacity=".35"/>
    <text x="73" y="-14" font-size="12" font-weight="800" fill="#92400e" text-anchor="middle">New</text>`, TINY);
}
