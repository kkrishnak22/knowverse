// Turns a note's Markdown text into a page. Markdown is the simple way notes are written:
// "# Title" for a heading, "- item" for a list, **bold**, `code`, and so on. On top of the usual
// Markdown it understands:
//   [[Note]] and [[Note|shown words]]   links to other notes
//   > [!tip] Title                      a coloured box (a "callout")
//   - [x] done                          a ticked list item
//   | a | b |                           tables
//   ==marked==                          highlighted words
//   **words**{.go} {.wait} {.stop}      bold words in green, amber or red (safe, careful, risky)
//   **Opening words.** at the start     a paragraph's or list item's opening, coloured to scan by
//   ```kv-lab                           a lesson block (app/lesson-blocks/lesson-blocks-list.js brings it to life)
//
//   markdownToPage(text) → { html, headings: [{ level, text, id }] }
//
// Every word from the note is made safe (makeSafeForThePage) before any page code is added, so a
// note can never slip its own page code in.

import { makeSafeForThePage } from '../shared/page-pieces.js';
import { writeForAnAddress, writePathForAnAddress } from '../shared/browser-words.js';
import { findNoteByLink } from './all-notes.js';
import { addressNameFor } from './note-file.js';

/** Undo makeSafeForThePage, to read back what the note really said. */
const asWritten = (text) => text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');

/** Only web, mail and in-site addresses are allowed in links; anything else goes nowhere. */
const safeAddress = (address) => (/^(https?:\/\/|mailto:|#|\/|\.\.?\/)/i.test(address) ? address : '#');

// ---------- inside one line ----------

/** A [[link]] to another note: a real link if the note exists, otherwise a word that explains itself on click. */
function noteLink(_, target, heading, shownWords) {
  const note = findNoteByLink(asWritten(target));
  const words = shownWords || target.trim();
  if (note) return `<a class="wikilink" href="#/note/${writePathForAnAddress(note.id)}" data-note="${makeSafeForThePage(note.id)}" title="Click for a quick look">${words}</a>`;
  return `<span class="wikilink unresolved" data-term="${makeSafeForThePage(asWritten(target).trim())}" role="button" tabindex="0" title="Click for a quick look">${words}</span>`;
}

/** A [words](address) link. Links to other websites open in a new tab. */
function webLink(_, words, address) {
  const safe = safeAddress(asWritten(address));
  const isAnotherWebsite = /^https?:/i.test(safe);
  return `<a href="${makeSafeForThePage(safe)}"${isAnotherWebsite ? ' target="_blank" rel="noopener noreferrer" class="external"' : ''}>${words}</a>`;
}

/** One line's Markdown (links, `code`, **bold**, *italic*, ~~crossed out~~, ==marked==) as page code. */
function lineToPage(text) {
  // Code is set aside first, so nothing inside `code` is read as Markdown.
  const codes = [];
  text = text.replace(/`([^`\n]+)`/g, (_, code) => `\u0000${codes.push(code) - 1}\u0000`);
  text = makeSafeForThePage(text);
  text = text.replace(/\[\[([^\]|#\n]+)(#[^\]|\n]*)?(?:\|([^\]\n]*))?\]\]/g, noteLink);
  text = text.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, webLink);
  text = text
    .replace(/\*\*([^*\n]+)\*\*\{\.(go|wait|stop)\}/g, '<strong class="light-$2">$1</strong>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
    .replace(/==([^=\n]+)==/g, '<mark>$1</mark>');
  return text.replace(/\u0000(\d+)\u0000/g, (_, place) => `<code>${makeSafeForThePage(codes[+place])}</code>`);
}

/** A line that opens with bold words: those words are its opening, coloured so the page can be scanned by them. */
const markTheOpening = (html) => html.replace(/^<strong>/, '<strong class="lead-in">');

// ---------- blocks of lines ----------
// Each reader looks at the line the page has reached. If the line starts its kind of block, it
// reads the whole block, moves the page on past it, and gives back the block as page code.
// Otherwise it gives back nothing and leaves the page where it was.

const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

/** ```code``` blocks. A ```kv-… block becomes a place where a game or playground will appear. */
function readCodeBlock(page) {
  const fence = page.lines[page.at].match(/^```\s*([\w+-]*)/);
  if (!fence) return null;
  const language = fence[1];
  const code = [];
  page.at++;
  while (page.at < page.lines.length && !/^```\s*$/.test(page.lines[page.at])) code.push(page.lines[page.at++]);
  page.at++; // the closing ```
  const isAGameOrPlayground = /^kv-/.test(language);
  if (isAGameOrPlayground) return `<div class="kv-block" data-kv="${makeSafeForThePage(language.slice(3))}" data-src="${makeSafeForThePage(writeForAnAddress(code.join('\n')))}"></div>`;
  return `<pre${language ? ` data-lang="${makeSafeForThePage(language)}"` : ''}><code>${makeSafeForThePage(code.join('\n'))}</code></pre>`;
}

/** # Headings. Each gets an id (h-its-words) so the table of contents can jump to it. */
function readHeading(page) {
  const heading = page.lines[page.at].match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
  if (!heading) return null;
  const level = heading[1].length;
  const words = heading[2].replace(/[*_`=~]|\[\[|\]\]/g, '');
  let id = `h-${addressNameFor(words)}`;
  const timesUsed = page.idsUsed.get(id) || 0;
  page.idsUsed.set(id, timesUsed + 1);
  if (timesUsed) id += `-${timesUsed}`; // two headings with the same words get different ids
  page.headings.push({ level, text: words, id });
  page.at++;
  return `<h${level} id="${id}">${lineToPage(heading[2])}</h${level}>`;
}

/** --- on a line of its own: a dividing line. */
function readDividingLine(page) {
  if (!/^(---+|\*\*\*+|___+)\s*$/.test(page.lines[page.at])) return null;
  page.at++;
  return '<hr>';
}

/** > Quoted lines; > [!kind] Title makes a coloured box (a callout) instead. */
function readQuote(page) {
  if (!/^>/.test(page.lines[page.at])) return null;
  const quoted = [];
  while (page.at < page.lines.length && /^>/.test(page.lines[page.at])) quoted.push(page.lines[page.at++].replace(/^>\s?/, ''));
  const callout = quoted[0].match(/^\[!(\w+)\][+-]?\s*(.*)$/);
  if (!callout) return `<blockquote>${markdownToPage(quoted.join('\n')).html}</blockquote>`;
  const kind = callout[1].toLowerCase();
  const title = callout[2] || kind[0].toUpperCase() + kind.slice(1);
  return `<div class="callout callout-${makeSafeForThePage(kind)}"><div class="callout-title">${lineToPage(title)}</div>${markdownToPage(quoted.slice(1).join('\n')).html}</div>`;
}

/**
 * Is this the line under a table's header: cells of dashes, with colons for alignment (---, :-:)?
 * It must have a | in it, so a lone --- stays a dividing line.
 */
const isTheLineUnderAHeader = (line = '') => line.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(line);
const cellsOf = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());

/** | Tables | like | this |, with a header row. */
function readTable(page) {
  const line = page.lines[page.at];
  if (!line.includes('|') || !isTheLineUnderAHeader(page.lines[page.at + 1])) return null;
  const header = cellsOf(line);
  const alignment = cellsOf(page.lines[page.at + 1]).map((cell) => (cell.startsWith(':') && cell.endsWith(':') ? 'center' : cell.endsWith(':') ? 'right' : ''));
  page.at += 2;
  const rows = [];
  while (page.at < page.lines.length && page.lines[page.at].includes('|') && page.lines[page.at].trim()) rows.push(cellsOf(page.lines[page.at++]));
  const cellsToPage = (tag, row) => row.map((cell, column) => `<${tag}${alignment[column] ? ` style="text-align:${alignment[column]}"` : ''}>${lineToPage(cell)}</${tag}>`).join('');
  return `<div class="table-wrap"><table><thead><tr>${cellsToPage('th', header)}</tr></thead><tbody>${rows.map((row) => `<tr>${cellsToPage('td', row)}</tr>`).join('')}</tbody></table></div>`;
}

/** - Lists and 1. numbered lists. A line indented under an item carries on that item. */
function readList(page) {
  if (!LIST_ITEM.test(page.lines[page.at])) return null;
  const items = [];
  while (page.at < page.lines.length) {
    const line = page.lines[page.at];
    const item = line.match(LIST_ITEM);
    if (item) items.push({ indent: item[1].replace(/\t/g, '  ').length, numbered: /\d/.test(item[2]), text: item[3] });
    else if (line.trim() && /^\s+/.test(line) && items.length) items.at(-1).text += ' ' + line.trim();
    else break;
    page.at++;
  }
  return listToPage(items);
}

/** List items as page code, with an item indented further becoming a list inside the item above. */
function listToPage(items) {
  let html = '';
  const openLists = []; // { indent, tag } of each list still open, outermost first
  for (const item of items) {
    while (openLists.length && item.indent < openLists.at(-1).indent) html += `</li></${openLists.pop().tag}>`;
    if (openLists.length && item.indent === openLists.at(-1).indent) html += '</li>';
    if (!openLists.length || item.indent > openLists.at(-1).indent) {
      const tag = item.numbered ? 'ol' : 'ul';
      openLists.push({ indent: item.indent, tag });
      html += `<${tag}>`;
    }
    const tickBox = item.text.match(/^\[([ xX])\]\s+(.*)$/);
    html += tickBox
      ? `<li class="task"><input type="checkbox" disabled${tickBox[1] === ' ' ? '' : ' checked'}> ${lineToPage(tickBox[2])}`
      : `<li>${markTheOpening(lineToPage(item.text))}`;
  }
  while (openLists.length) html += `</li></${openLists.pop().tag}>`;
  return html;
}

/** Does this line end a paragraph (blank, or the start of another kind of block)? */
const endsAParagraph = (line) => !line.trim() || /^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s|---+\s*$|\*\*\*+\s*$)/.test(line);

/** Ordinary lines, up to a blank line or another kind of block. Each line keeps its own line break. */
function readParagraph(page) {
  const lines = [page.lines[page.at++]];
  while (page.at < page.lines.length && !endsAParagraph(page.lines[page.at])) lines.push(page.lines[page.at++]);
  return `<p>${markTheOpening(lines.map((line) => lineToPage(line.trim())).join('<br>'))}</p>`;
}

const READERS = [readCodeBlock, readHeading, readDividingLine, readQuote, readTable, readList, readParagraph];

/** A note's Markdown text as page code, with the list of its headings. */
export function markdownToPage(text) {
  const page = { lines: String(text || '').replace(/\r\n/g, '\n').split('\n'), at: 0, headings: [], idsUsed: new Map() };
  const blocks = [];
  while (page.at < page.lines.length) {
    if (!page.lines[page.at].trim()) {
      page.at++; // blank lines between blocks
      continue;
    }
    for (const read of READERS) {
      const block = read(page);
      if (block != null) {
        blocks.push(block);
        break;
      }
    }
  }
  return { html: blocks.join('\n'), headings: page.headings };
}
