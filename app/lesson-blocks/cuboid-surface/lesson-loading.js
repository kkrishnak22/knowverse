// Getting a Box Lab lesson ready to play, in the voice's language: its pieces (player, bar, chapter,
// captions) are downloaded only when "Watch the lesson" is pressed, then the lines, their recorded
// voices and word timings, and the chapter laid out in time for the bar. In Telugu the captions are
// the Telugish lines (beats-telugish.js) and the moves still land on their words, carried over from
// the English timings. A missing recording plays silently on guessed timings, with captions.

import { downloadTextOrNothing } from '../../shared/browser-words.js';

const FILM_FOLDER = new URL('../played-film/films/box-lab-lesson/', import.meta.url).href; // recorded with npm run film-voice -- box-lab-lesson [--te]

/** The lesson's player, bar, chapter and words. */
async function downloadTheLessonPieces() {
  const [player, bar, chapter, captions, recordings, timeline, english] = await Promise.all([
    import('./lesson-player.js'), import('./lesson-bar.js'), import('./lesson-count-chapter.js'),
    import('../played-film/film-captions.js'), import('../../shared/play-recordings.js'), import('./lesson-timeline.js'),
    import('../played-film/films/box-lab-lesson/beats-english.js'),
  ]);
  return { ...player, ...bar, ...chapter, ...captions, ...recordings, ...timeline, ...english };
}

/** The lines in this language: English, or English with each line's Telugish words over it. */
async function linesIn(language, englishBeats) {
  if (language !== 'te') return englishBeats;
  const telugish = await import('../played-film/films/box-lab-lesson/beats-telugish.js').catch(() => null);
  if (!telugish) return englishBeats;
  return englishBeats.map((beat, b) => ({ ...beat, ...telugish.TELUGISH_BEATS[b], say: telugish.TELUGISH_BEATS[b].te }));
}

const timingsIn = (language, beats) => Promise.all(beats.map(async (_, b) => JSON.parse((await downloadTextOrNothing(`${FILM_FOLDER}voice/${language}/beat-${b + 1}.words.json`)) || 'null')));

/**
 * Everything one lesson needs, in `language` ('en' or 'te'): { pieces, chapter, lines, voices, chapterLine }.
 */
export async function getTheLessonReady(language) {
  const pieces = await downloadTheLessonPieces();
  const chapter = pieces.COUNT_CHAPTER;
  const beats = await linesIn(language, pieces.ENGLISH_BEATS);
  const [timings, englishTimings, voices] = await Promise.all([
    timingsIn(language, beats),
    language === 'en' ? null : timingsIn('en', beats),
    Promise.all(beats.map((_, b) => pieces.downloadAVoiceThatCanJump(`${FILM_FOLDER}voice/${language}/beat-${b + 1}.mp3`))),
  ]);
  const lines = pieces.timeTheLines(beats, timings, pieces.movesOfTheChapter(chapter), englishTimings || timings);
  const chapterLine = pieces.layTheChapterOut(chapter.items.map((item) => {
    const b = lines.placeOf(item.say || item.ask);
    return { length: lines.beats[b]?.length || 0, isAStop: Boolean(item.stop), label: beats[b]?.say || '' };
  }));
  return { pieces, chapter, lines, voices, chapterLine };
}
