// The film "Before you script": everything the film player needs, in one place. Its words are in
// beats-english.js and beats-telugish.js, what happens when in scenes.js, the world it plays in
// in world.js, the screen pieces in screen-pieces.js, and its recorded voices in voice/en and voice/te
// (recorded with `npm run film-voice -- before-you-script [--te]`, see docs/making-played-lessons.md).

import { ENGLISH_BEATS } from './beats-english.js';
import { TELUGISH_BEATS } from './beats-telugish.js';
import { SCENES } from './scenes.js';
import { drawTheWorld, drawTheFarLayer } from './world.js';
import { DRAWN_OVER_THE_WORLD, SCREEN_PIECES, startYourTurn } from './screen-pieces.js';

export const FILM = {
  about: { en: 'why ServiceNow says no code first', te: 'ServiceNow enduku no code first antundo' },
  beats: {
    en: ENGLISH_BEATS,
    te: ENGLISH_BEATS.map((beat, b) => ({ ...beat, ...TELUGISH_BEATS[b], say: TELUGISH_BEATS[b].te })),
  },
  scenes: SCENES,
  voiceFolder: { en: new URL('./voice/en/', import.meta.url).href, te: new URL('./voice/te/', import.meta.url).href },
  voiceChoices: {
    te: [
      { id: 'te', label: 'Telugu (Calm)', folder: new URL('./voice/te/', import.meta.url).href },
      { id: 'te-en', label: 'Telugish (English accent)', folder: new URL('./voice/te-en/', import.meta.url).href },
    ],
  },
  posterMoment: { beat: 2, at: 17 },
  drawTheWorld,
  drawTheFarLayer,
  drawnOverTheWorld: DRAWN_OVER_THE_WORLD,
  screenPieces: SCREEN_PIECES,
  startYourTurn,
};
