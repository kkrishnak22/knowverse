// A small code editor for lessons: a see-through typing box laid over the same code drawn in
// colour, with line numbers and a marker on the line Python is about to run.
// The colouring also draws code you can only read (the predict cards, the computer picture).
//
//   const editor = makeACodeEditor({ code, readOnly, whenChanged });
//   editor.piece                     the editor, to put on the page
//   editor.code()                    what is typed in it now
//   editor.changeTheCode(code)       put other code in it
//   editor.markTheLineRunning(n)     the line Python is about to run (null for none)
//   editor.markTheBrokenLine(n)      the line Python could not run (null for none)

import { make, makeSafeForThePage } from '../../shared/page-pieces.js';
import { findOnPage, findAllOnPage, showPageCodeInside, switchLook, valueOf, setTheValue, whenTypedInto, whenKeyPressed } from '../../shared/browser-words.js';
import { moveAndResize, howFarScrolled, scrollDownTo, visibleHeightOf, distanceFromTheTop, whenScrolled, whereTheCursorIs, typeInTheBox } from '../../shared/screen-words.js';

const PYTHON_WORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const PYTHON_TOOLS = new Set('print input len range int float str bool list dict set tuple type abs min max sum round sorted id isinstance enumerate zip open'.split(' '));
const INDENT = '    ';

/** One line of Python as page code, each word wrapped in the look for its kind (tk-k a Python word, tk-s text in quotes …). */
export function colourThePythonLine(line) {
  let pageCode = '';
  const nextPiece = /(#.*$)|("""|'''|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;
  let piece;
  while ((piece = nextPiece.exec(line))) {
    const [whole, comment, quoted, number, word] = piece;
    const wrapped = (look, text) => `<span class="${look}">${makeSafeForThePage(text)}</span>`;
    if (comment) pageCode += wrapped('tk-c', comment);
    else if (quoted) pageCode += wrapped('tk-s', quoted);
    else if (number) pageCode += wrapped('tk-n', number);
    else if (word) {
      const isCalled = /^\s*\(/.test(line.slice(nextPiece.lastIndex));
      const look = PYTHON_WORDS.has(word) ? 'tk-k' : PYTHON_TOOLS.has(word) ? 'tk-b' : isCalled ? 'tk-f' : '';
      pageCode += look ? wrapped(look, word) : makeSafeForThePage(word);
    } else pageCode += makeSafeForThePage(whole);
  }
  return pageCode;
}

/** Every line of some Python, coloured. */
export const colourThePython = (code) => code.split('\n').map(colourThePythonLine);

/** Tab puts in spaces; Enter keeps the line's indent, and indents one more after a colon. */
function helpWithIndents(typingBox, key) {
  const { start, end } = whereTheCursorIs(typingBox);
  if (key.name === 'Tab') {
    key.stopTheUsualAction();
    return typeInTheBox(typingBox, INDENT, start, end);
  }
  if (key.name !== 'Enter') return;
  const text = valueOf(typingBox);
  const lineSoFar = text.slice(text.lastIndexOf('\n', start - 1) + 1, start);
  let indent = lineSoFar.match(/^\s*/)[0];
  if (/:\s*$/.test(lineSoFar)) indent += INDENT;
  if (!indent) return;
  key.stopTheUsualAction();
  typeInTheBox(typingBox, '\n' + indent, start, end);
}

export function makeACodeEditor({ code = '', readOnly = false, whenChanged = () => {} } = {}) {
  const piece = make('div', { class: 'kv-editor', html: '<div class="kv-gutter"></div><div class="kv-code"><pre class="kv-hl" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code"></textarea></div>' });
  const lineNumbers = findOnPage('.kv-gutter', piece);
  const colouredCode = findOnPage('.kv-hl', piece);
  const typingBox = findOnPage('textarea', piece);
  let lineRunning = null;
  let brokenLine = null;

  const looksOfLine = (number) => `${number === lineRunning ? ' active' : ''}${number === brokenLine ? ' error' : ''}`;
  function drawTheCode() {
    const lines = colourThePython(valueOf(typingBox));
    showPageCodeInside(colouredCode, lines.map((line, place) => `<div class="kv-line${looksOfLine(place + 1)}">${line || ' '}</div>`).join(''));
    showPageCodeInside(lineNumbers, lines.map((_, place) => `<div class="${looksOfLine(place + 1).trim()}">${place + 1}</div>`).join(''));
  }

  setTheValue(typingBox, code);
  typingBox.readOnly = readOnly;
  switchLook(piece, 'readonly', readOnly);
  whenTypedInto(typingBox, () => {
    brokenLine = null;
    drawTheCode();
    whenChanged(valueOf(typingBox));
  });
  whenScrolled(typingBox, () => {
    const scrolled = howFarScrolled(typingBox);
    moveAndResize(colouredCode, -scrolled.left, -scrolled.top); // the coloured code scrolls with the typing box
    moveAndResize(lineNumbers, 0, -scrolled.top);
  });
  if (!readOnly) whenKeyPressed((key) => helpWithIndents(typingBox, key), { on: typingBox });
  drawTheCode();

  /** Scroll so the running line can be seen. */
  function keepInSight(number) {
    const line = findAllOnPage('.kv-line', colouredCode)[number - 1];
    if (!line) return;
    const top = distanceFromTheTop(line);
    const scrolled = howFarScrolled(typingBox).top;
    if (top < scrolled || top > scrolled + visibleHeightOf(typingBox) - 24) scrollDownTo(typingBox, top - 40);
  }

  return {
    piece,
    code: () => valueOf(typingBox),
    changeTheCode(newCode) {
      setTheValue(typingBox, newCode);
      drawTheCode();
    },
    markTheLineRunning(number) {
      if (lineRunning === number) return;
      lineRunning = number;
      drawTheCode();
      keepInSight(number);
    },
    markTheBrokenLine(number) {
      brokenLine = number;
      drawTheCode();
    },
  };
}
