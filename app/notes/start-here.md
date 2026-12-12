# Notes: start here

Everything about reading and showing notes (the notes themselves are Markdown files in `notes/`
at the top of the project).

| File | What it does |
|---|---|
| `all-notes.js` | The library: loads every note and the links between them |
| `search-the-notes.js` | Questions about the library: parents, children, which notes link here |
| `note-file.js` | Reading and writing one note file (its frontmatter and text) |
| `markdown-to-page.js` | Turns a note's Markdown into a page (a `kv-` fence becomes a lesson block) |
| `read-the-course.js`, `lesson-parts.js` | A course and its lessons, read from the notes |
| `word-meanings.js` | The word list: plain meanings for words a beginner may not know |
| `underlined-words.js` | Underlines those words in any text and shows their card on hover |
| `quick-look-panel.js` | The side panel that opens when you click a linked word |
