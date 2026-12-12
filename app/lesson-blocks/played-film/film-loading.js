// Gets a film ready to show: its pictures and scenes, each part's word timings in the chosen
// language (and in English, as the scenes fire on English words), and, for playing, each part's
// recorded voice. A missing recording is not an error: the film then runs on guessed timings.

import { downloadTextOrNothing } from '../../shared/browser-words.js';
import { downloadAVoiceThatCanJump } from '../../shared/play-recordings.js';
import { FILMS } from './all-films.js';
import { laceTheFilmTogether } from './film-timeline.js';

const wordTimingsIn = async (folder, count) => Promise.all(Array.from({ length: count }, async (_, b) => {
  const text = await downloadTextOrNothing(`${folder}beat-${b + 1}.words.json`);
  return text ? JSON.parse(text) : null;
}));

/** Gives back { film, timeline, voices, voice, voiceChoices } (voices only `withVoices`), or null for a film that does not exist. */
export async function getTheFilmReady(name, language, { withVoices = false, voice = '' } = {}) {
  if (!FILMS[name]) return null;
  const film = await FILMS[name].load();
  const chosen = film.beats[language] ? language : 'en';
  const beats = film.beats[chosen];
  const voiceChoices = film.voiceChoices?.[chosen] || [];
  const pickedVoice = voiceChoices.find((choice) => choice.id === voice) || voiceChoices[0];
  const folder = pickedVoice ? pickedVoice.folder : film.voiceFolder[chosen];
  const [voiceWords, englishWords] = await Promise.all([
    wordTimingsIn(folder, beats.length),
    chosen === 'en' ? null : wordTimingsIn(film.voiceFolder.en, beats.length),
  ]);
  const timeline = laceTheFilmTogether({ beats, scenes: film.scenes, voiceWords, englishWords: englishWords || voiceWords });
  const voices = withVoices ? await Promise.all(beats.map((_, b) => downloadAVoiceThatCanJump(`${folder}beat-${b + 1}.mp3`))) : [];
  return { film, title: FILMS[name].title[chosen] || FILMS[name].title.en, timeline, voices, language: chosen, voice: pickedVoice?.id || '', voiceChoices };
}

/**
 * Look-closer moment `id` of a loaded film, ready to play (film-moment.js): { timeline, voice }. Fetched
 * only when it is opened. A missing recording plays silent, on guessed timings.
 */
export async function getAMomentReady(film, id, language) {
  const moment = film.moments[id];
  const chosen = moment[language] ? language : 'en';
  const beat = chosen === 'en' ? moment.en : { ...moment.en, ...moment[chosen], say: moment[chosen].te };
  const fileIn = (folder, ending) => `${folder}moment-${id}.${ending}`;
  const wordsIn = async (folder) => {
    const text = await downloadTextOrNothing(fileIn(folder, 'words.json'));
    return text ? JSON.parse(text) : null;
  };
  const [voiceWords, englishWords, voice] = await Promise.all([
    wordsIn(film.voiceFolder[chosen]),
    chosen === 'en' ? null : wordsIn(film.voiceFolder.en),
    downloadAVoiceThatCanJump(fileIn(film.voiceFolder[chosen], 'mp3')),
  ]);
  const timeline = laceTheFilmTogether({ beats: [beat], scenes: [moment.scene], voiceWords: [voiceWords], englishWords: [englishWords || voiceWords] });
  return { timeline, voice };
}
