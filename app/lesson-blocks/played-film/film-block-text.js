// Reads a ```kv-film block's text (see played-film.js): the film's name, then `setting: value` lines.
// It never touches the page, so tests/played-film.test.js checks it by hand.

/** The block's lines: the film's name first, then `setting: value` lines. */
export function readTheFilmBlock(blockText) {
  const lines = blockText.split('\n').map((line) => line.trim()).filter(Boolean);
  const settings = Object.fromEntries(lines.filter((line) => line.includes(':')).map((line) => line.split(/:(.*)/s).map((part) => part.trim())));
  return { name: lines.find((line) => !line.includes(':')) || '', look: settings.look || 'card', from: Math.max(1, Number(settings.from) || 1), length: settings.length || '' };
}
