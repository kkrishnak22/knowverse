# Shared: start here

Code every page uses. Look here before writing a helper: if it exists, use it; if two features
need something new, it belongs here. Files here use only each other.

| File or folder | What it does |
|---|---|
| `page-pieces.js` | Building page pieces: `make('button', …)`, icons, messages, windows on top |
| `browser-words.js` | The browser's words in plain English: clicks, keys, the address, waiting, downloading |
| `screen-words.js` | The screen's words: frames, sizes, moving things, drawing areas, pointing |
| `whole-screen-and-sound-words.js` | Filling the whole screen (full screen) and short game sounds |
| `motion/` | Everything that moves: the one frame loop (`motion/frame-loop.js`), changes over time, timelines, film clocks, map cameras |
| `graph-drawer/` | The glowing graph of dots and links (home and knowledge graph); start with `graph-drawer/graph.js` |
| `language.js` | English or Telugish |
| `play-recordings.js` | Playing recorded voices |
| `saved-in-this-browser.js` | Settings and choices remembered in this browser |
| `panel-divider.js` | The line on a side panel's edge that is dragged to make it wider (notes page, film player) |
| `tooltips.js` | The designed tooltip on anything with a title |
| `number-helpers.js`, `landscape-noise.js` | Small number helpers, and noise for generated landscapes |
| `site-look.css` | The colours, fonts and sizes of the whole site (`:root` variables) |
