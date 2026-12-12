// A film's timeline: every beat's words, when each cue starts, and how long the whole film is.
// It never touches the page, so tests/played-film.test.js checks it by hand.
//
// A beat is { say, show?, keys?, same? } and its words come from the voice recording:
// { seconds, words: [{ w, s, e, space }] } (word, start, end, followed by a space).
// A cue is [when, piece, change, seconds, ease]; `when` is a number of seconds, or a spoken word:
// "upgrade", "web address", "fixes#2" (its second time), "fixes+0.3" (a bit later), "end-1".
//
// In another language the scenes still fire on the English words: each beat lists `same` pairs
// [English word, word in this language], and the times between pairs are stretched to fit.
//
// A cue for the piece 'wait' is a waiting point, not a move: [word, 'wait', { spots: 'office' }]. The film
// stops there and the glowing spots of that group can be opened (film-look-closer.js).

const GAP_BETWEEN_BEATS = 0.5;
const plainWord = (word) => word.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Punctuation the voice says as its own word joins the word before it. */
export function joinPunctuationToItsWord(spokenWords) {
  const joined = [];
  for (const spoken of spokenWords) {
    const last = joined[joined.length - 1];
    if (last && !last.space) {
      last.text += spoken.w;
      last.e = Math.max(last.e, spoken.e);
      last.space = spoken.space;
      continue;
    }
    joined.push({ text: spoken.w, s: spoken.s, e: spoken.e, space: spoken.space });
  }
  return joined;
}

/** Spoken spellings join back into one written word: "google dot service now dot com" → "google.service-now.com". */
export function writtenTheWayItIsRead(words, spokenAndWritten = []) {
  let out = words.map((word) => ({ ...word }));
  for (const [spoken, written] of spokenAndWritten) {
    const wanted = spoken.split(' ').map(plainWord);
    for (let i = 0; i + wanted.length <= out.length; i++) {
      if (!wanted.every((word, k) => plainWord(out[i + k].text) === word)) continue;
      const last = out[i + wanted.length - 1];
      const punctuationAfter = last.text.match(/[^\w]*$/)[0];
      out.splice(i, wanted.length, { text: written + punctuationAfter, s: out[i].s, e: last.e, space: last.space });
    }
  }
  return out;
}

/** When there is no recording yet: an even guess, so the captions still move. */
const guessedWords = (say) => say.split(' ').map((w, i) => ({ w, s: 0.25 + i * 0.36, e: 0.25 + i * 0.36 + 0.3, space: true }));

/** The moment (seconds into the beat) a cue's `when` points at. Gives back null when the word is not there. */
export function momentOf(when, words, beatSeconds) {
  if (typeof when === 'number') return when;
  const [, phrase, nth = 1, shifts = ''] = /^(.*?)(?:#(\d+))?((?:[+-]\d*\.?\d+)*)$/.exec(when);
  const shift = (shifts.match(/[+-]\d*\.?\d+/g) || []).reduce((sum, part) => sum + Number(part), 0);
  if (phrase === 'end') return beatSeconds + shift;
  if (phrase === 'start') return shift;
  const wanted = phrase.split(' ').map(plainWord);
  let found = 0;
  for (let i = 0; i < words.length; i++) {
    const matches = wanted.every((word, k) => words[i + k] && plainWord(words[i + k].text) === word);
    if (matches && ++found === Number(nth)) return words[i].s + shift;
  }
  return null;
}

/** For another language: English moments → moments in this language's voice (see the top of the file). */
export function stretchToTheOtherVoice(pairs, englishWords, englishSeconds, words, seconds) {
  if (!pairs) return (moment) => moment;
  const points = [[0, 0]];
  for (const [english, matching] of pairs) {
    const from = momentOf(english, englishWords, englishSeconds);
    const to = momentOf(matching, words, seconds);
    const last = points[points.length - 1];
    if (from > last[0] && to > last[1]) points.push([from, to]);
  }
  const last = points[points.length - 1];
  points.push([Math.max(englishSeconds, last[0] + 0.01), Math.max(seconds, last[1] + 0.01)]);
  return (moment) => {
    for (let i = 1; i < points.length; i++) {
      const [fromStart, toStart] = points[i - 1];
      const [fromEnd, toEnd] = points[i];
      if (moment <= fromEnd) return toStart + ((moment - fromStart) * (toEnd - toStart)) / (fromEnd - fromStart);
    }
    return moment - points[points.length - 1][0] + points[points.length - 1][1];
  };
}

/**
 * The whole film on one clock. `voiceWords[b]` is beat b's recording in the chosen language,
 * `englishWords[b]` the English one (the scenes' cue words are English). Missing words are guessed.
 * Gives back { beats, cues, waits, total, beatAt(T), cueWordsMissing }.
 */
export function laceTheFilmTogether({ beats, scenes, voiceWords, englishWords = voiceWords }) {
  let total = 0;
  const cues = [];
  const waits = [];
  const cueWordsMissing = [];
  const placed = beats.map((beat, b) => {
    const record = voiceWords[b];
    const words = joinPunctuationToItsWord(record ? record.words : guessedWords(beat.say));
    const seconds = record ? record.seconds : words[words.length - 1].e + 0.4;
    const english = englishWords[b];
    const cueWords = english ? joinPunctuationToItsWord(english.words) : words;
    const cueSeconds = english ? english.seconds : seconds;
    const stretch = english === record ? (moment) => moment : stretchToTheOtherVoice(beat.same, cueWords, cueSeconds, words, seconds);
    const start = total;
    for (const [when, piece, change, length = 0.6, ease = 'out'] of scenes[b].cues) {
      const moment = momentOf(when, cueWords, cueSeconds);
      if (moment === null) cueWordsMissing.push(`beat ${b + 1}: ${when}`);
      if (piece === 'wait') {
        waits.push({ start: start + stretch(moment ?? 0), spots: change.spots, hint: change.hint, beat: b });
        continue;
      }
      cues.push({ start: start + stretch(moment ?? 0), length, ease, piece, change, beat: b });
    }
    const length = seconds + (scenes[b].extra ?? 0.9);
    total += length + GAP_BETWEEN_BEATS;
    return { ...beat, words, captionWords: writtenTheWayItIsRead(words, beat.show), seconds, start, length };
  });
  total -= GAP_BETWEEN_BEATS;
  cues.sort((a, b) => a.start - b.start);
  const beatAt = (T) => placed.reduce((found, beat, b) => (T >= beat.start - GAP_BETWEEN_BEATS / 2 ? b : found), 0);
  return { beats: placed, cues, waits, total, beatAt, cueWordsMissing };
}
