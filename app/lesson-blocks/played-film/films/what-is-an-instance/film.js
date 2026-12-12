// The film "What is an instance": everything the film player needs, in one place. Its words are in
// beats-english.js and beats-telugish.js, what happens when in scenes.js, the game worlds it plays in
// in world.js, and its recorded voices in voice/en and voice/te (recorded with
// `npm run film-voice -- what-is-an-instance [--te]`, see docs/making-played-lessons.md).

import { ENGLISH_BEATS } from './beats-english.js';
import { TELUGISH_BEATS } from './beats-telugish.js';
import { SCENES } from './scenes.js';
import { drawTheWorld, drawTheFarLayer } from './world.js';
import { ENGLISH_MOMENTS } from './moments-english.js';
import { TELUGISH_MOMENTS } from './moments-telugish.js';
import { MOMENT_SCENES, LOOK_CLOSER } from './moments-scenes.js';

/** The look-closer moments (film-look-closer.js): id → { scene, en, te }. */
const MOMENTS = Object.fromEntries(ENGLISH_MOMENTS.map((moment) => [moment.id,
  { scene: MOMENT_SCENES[moment.id], en: moment, te: TELUGISH_MOMENTS.find((telugish) => telugish.id === moment.id) }]));

const DRAWN_OVER_THE_WORLD = '<rect id="flash" width="960" height="540" fill="#fff" data-o="0"/>';

export const FILM = {
  about: { en: 'what a ServiceNow instance is', te: 'ServiceNow instance ante enti' },
  beats: {
    en: ENGLISH_BEATS,
    te: ENGLISH_BEATS.map((beat, b) => ({ ...beat, ...TELUGISH_BEATS[b], say: TELUGISH_BEATS[b].te })),
  },
  scenes: SCENES,
  moments: MOMENTS,
  lookCloser: LOOK_CLOSER,
  voiceFolder: { en: new URL('./voice/en/', import.meta.url).href, te: new URL('./voice/te/', import.meta.url).href },
  posterMoment: { beat: 4, at: 4.5 },
  drawTheWorld,
  drawTheFarLayer,
  drawnOverTheWorld: DRAWN_OVER_THE_WORLD,
  screenPieces: '',
  startYourTurn: () => () => {},
};
