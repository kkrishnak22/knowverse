// The three ways Priya's laptop goes wrong in shot 5 of part 1, one at a time on its screen, each on the
// words that say it (scenes-part-1.js): it won't switch on (a black screen with an empty battery and an
// amber charge light blinking on the base), the Wi-Fi keeps dropping (the Wi-Fi sign loses its bars one by
// one until "No internet"), and it is so slow she can't work (the page greyed out under a spinner that
// keeps turning). When the IT team has fixed it, a green "Fixed" shows on the working page. Drawn in world space on the laptop of world-laptop.js, which passes its screen in.

import { piece, HIDDEN } from '../../film-drawing-basics.js';

const RED = '#e46a6a';
const AMBER = '#f5a524';

/** Black, with the empty-battery sign a laptop shows when it won't start. */
function wontSwitchOn({ left, top, width, height }, middle) {
  const y = top + height / 2;
  return piece('laptop-dead', 0, 0, `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#07090d"/>
    <rect x="${middle - 38}" y="${y - 19}" width="76" height="38" rx="6" fill="none" stroke="${RED}" stroke-width="4" opacity=".85"/>
    <rect x="${middle + 40}" y="${y - 8}" width="7" height="16" rx="2" fill="${RED}" opacity=".85"/>
    <rect x="${middle - 32}" y="${y - 13}" width="9" height="26" rx="2" fill="${RED}" opacity=".85"/>`, HIDDEN);
}

/** The charge light on the front of the laptop's base, which the scene blinks. */
export function chargeLight(x, y) {
  return piece('laptop-charge-light', x, y, `<circle r="22" fill="${AMBER}" opacity=".28"/><circle r="8" fill="${AMBER}"/>`, HIDDEN);
}

/** One bar of the Wi-Fi sign: an arc over the dot, `size` from the dot. */
function wifiBar(i, x, y, size) {
  const side = size * Math.SQRT1_2;
  return piece(`laptop-wifi-bar-${i}`, 0, 0, `<path d="M${x - side} ${y - side} A${size} ${size} 0 0 1 ${x + side} ${y - side}" stroke="#1f2937" stroke-width="11" fill="none" stroke-linecap="round"/>`);
}

/** A card over the working page with the Wi-Fi sign; its bars go one by one, then "No internet". */
function wifiDropping({ top, height }, middle) {
  const y = top + height / 2 + 38;
  return piece('laptop-wifi', 0, 0, `<rect x="${middle - 120}" y="${top + 40}" width="240" height="${height - 80}" rx="18" fill="#fff"/>
    ${[88, 60, 32].map((size, i) => wifiBar(i, middle, y, size)).join('')}<circle cx="${middle}" cy="${y}" r="8" fill="#1f2937"/>
    ${piece('laptop-no-internet', middle, y + 40, `<text font-size="24" font-weight="800" fill="${RED}" text-anchor="middle">No internet</text>`, 'data-s="0" data-o="0"')}`, HIDDEN);
}

/** The page greyed out, "Loading…", and a spinner the scene turns. */
function tooSlow({ left, top, width, height }, middle) {
  const y = top + height / 2 - 10;
  return piece('laptop-slow', 0, 0, `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="#f1f5f9" opacity=".82"/>
    <text x="${middle}" y="${y + 66}" font-size="20" font-weight="700" fill="#475569" text-anchor="middle">Loading…</text>
    <circle cx="${middle}" cy="${y}" r="30" fill="none" stroke="#dbe3ec" stroke-width="8"/>
    ${piece('laptop-spinner', middle, y, '<path d="M0 -30 A30 30 0 0 1 30 0" stroke="#5b8def" stroke-width="8" fill="none" stroke-linecap="round"/>')}`, HIDDEN);
}

/** When the IT team has fixed it: a green tick on the working page. */
function fixed({ top, height }, middle) {
  return piece('laptop-fixed', middle, top + height / 2 + 10, `<rect x="-92" y="-26" width="184" height="52" rx="26" fill="#2f9e5e"/>
    <path d="M-66 0 l9 9 l16 -17" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="14" y="8" font-size="22" font-weight="800" fill="#fff" text-anchor="middle">Fixed</text>`, 'data-s="0" data-o="0"');
}

/** All three problems, over the laptop's screen, and the tick when it works again. */
export const theLaptopProblems = (screen, middle) => `${wontSwitchOn(screen, middle)}${wifiDropping(screen, middle)}${tooSlow(screen, middle)}${fixed(screen, middle)}`;
