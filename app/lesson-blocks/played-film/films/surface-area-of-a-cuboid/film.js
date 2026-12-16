// The film "Surface area of a cuboid": a 30-second voiced overview for the class 9 note. Its words are
// in beats-english.js, what happens when in scenes.js, the drawing in world.js, and its recorded
// voice in voice/en (recorded with `npm run film-voice -- surface-area-of-a-cuboid`, Kokoro-82M on
// this computer). English only for now: the Telugish page plays the English voice.

import { ENGLISH_BEATS } from './beats-english.js';
import { SCENES } from './scenes.js';
import { drawTheWorld, drawTheFarLayer } from './world.js';

export const FILM = {
  about: { en: 'the surface area of a cuboid', te: 'cuboid surface area' },
  beats: { en: ENGLISH_BEATS },
  scenes: SCENES,
  voiceFolder: { en: new URL('./voice/en/', import.meta.url).href },
  posterMoment: { beat: 3, at: 9 },
  drawTheWorld,
  drawTheFarLayer,
  drawnOverTheWorld: '<rect id="flash" width="960" height="540" fill="#fff" data-o="0"/>',
  screenPieces: '',
  startYourTurn: () => () => {},
};
