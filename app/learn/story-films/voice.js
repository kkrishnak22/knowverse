// A story's recorded voice: one clip per beat, per language (English in app/learn/story-films/voice/,
// Telugish in app/learn/story-films/voice/te/; tools/record-voices.mjs --stories records them). A clip is used
// only if it was recorded from the line as it reads now (its fingerprint matches), so an edited
// line is read from the subtitle, never spoken in its old words.
//
//   const voice = makeTheStoryVoice({ story, lang, say, timeline, clock })
//   await voice.ready   await voice.speak(beatNumber)   voice.hush()   voice.followThePause(paused)

import { downloadData } from '../../shared/browser-words.js';
import { makeASound } from '../../shared/play-recordings.js';
import { fingerprintOf } from '../../notes/lesson-parts.js';
import { voiceClipName } from './film-scripts.js';

const FOLDER_FOR_THE_LANGUAGE = { en: '', te: 'te/' };
const addressOf = (lang, file) => new URL(`./voice/${FOLDER_FOR_THE_LANGUAGE[lang] ?? ''}${file}`, import.meta.url).href;
const listsOfClips = {};

/** The list of recorded clips for a language (null if there is none); a failed download is tried again next time. */
function listOfClips(lang) {
  if (!(lang in FOLDER_FOR_THE_LANGUAGE)) return Promise.resolve(null);
  listsOfClips[lang] ??= downloadData(addressOf(lang, 'voice.json')).catch(() => null);
  return listsOfClips[lang].then((list) => {
    if (!list) delete listsOfClips[lang];
    return list;
  });
}

/** How long reading a line takes without a voice: about a third of a second a word, at least 2.6 seconds. */
const timeToRead = (line) => Math.max(2600, line.split(/\s+/).length * 330);

export function makeTheStoryVoice({ story, lang, say, timeline, clock }) {
  let clips = null;
  let speaking = null;
  const sounds = new Map();

  function clipFor(beatNumber) {
    const clip = clips?.clips?.[voiceClipName(story, beatNumber)];
    if (!clip?.seconds || clip.key !== fingerprintOf(say(story.beats[beatNumber].say))) return null;
    if (!sounds.has(beatNumber)) sounds.set(beatNumber, makeASound(addressOf(lang, clip.file)));
    return { sound: sounds.get(beatNumber), duration: clip.seconds * 1000 };
  }

  const voice = {
    // Every clip starts downloading now (a few seconds each), so none waits to start.
    ready: listOfClips(lang).then((list) => {
      clips = list;
      story.beats.forEach((beat, number) => clipFor(number));
    }),
    hush() {
      speaking?.pause();
      speaking = null;
    },
    /** The film paused or went on: so does the voice (it stays quiet while the film skips ahead). */
    followThePause(paused) {
      if (!speaking) return;
      if (paused || clock.fastForwarding) speaking.pause();
      else speaking.play();
    },
    /** Say a beat's line. Finishes when it has been said (or read, without a voice). */
    speak(beatNumber) {
      const line = say(story.beats[beatNumber].say);
      const clip = clipFor(beatNumber);
      voice.hush();
      if (!clip) return timeline.wait(timeToRead(line));
      if (!clock.fastForwarding) {
        speaking = clip.sound;
        speaking.fromTheStart();
        if (!timeline.paused) speaking.play();
      }
      return timeline.wait(clip.duration + 250);
    },
  };
  return voice;
}
