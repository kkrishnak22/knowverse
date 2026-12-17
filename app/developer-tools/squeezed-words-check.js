// Audit rule layout.squeezed-words: words crushed into a column a few letters wide. It happens when
// words share a row with buttons and the buttons take the room: the words still fit, but one or two
// short words to a line (or one letter, on a phone), and the row grows taller with every message.
// Found in the Box Lab lesson's player bar (2026-12-17). This finds any element whose own words wrap
// to four or more lines while it is narrower than about eight letters.

const NARROWEST_FOR_WORDS = 8; // letters wide, at the element's own font size
const MOST_LINES_WHEN_NARROW = 4;

/** Elements with words of their own (not only children), visible on screen. */
function elementsWithWords() {
  return [...document.querySelectorAll('body *')].filter((element) => {
    const ownWords = [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 12);
    return ownWords && element.getClientRects().length > 0;
  });
}

/** Add a finding to the audit's `result` for every squeezed block of words. */
export function checkForSqueezedWords(result, nameOf) {
  const squeezed = elementsWithWords().filter((element) => {
    const style = getComputedStyle(element);
    const fontSize = parseFloat(style.fontSize) || 16;
    const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.4;
    const place = element.getBoundingClientRect();
    return place.width < fontSize * 0.55 * NARROWEST_FOR_WORDS && Math.max(place.height, element.scrollHeight) / lineHeight >= MOST_LINES_WHEN_NARROW;
  });
  if (squeezed.length) result.findings.push({ level: 'fail', rule: 'layout.squeezed-words', what: `${squeezed.length} block${squeezed.length > 1 ? 's' : ''} of words squeezed into a narrow column`, where: squeezed.slice(0, 4).map(nameOf) });
}
