// A story on the course map: a short film that acts out a lesson's idea. The words and the shot
// list are in ./film-scripts.js; the set is ./film-set/set.js, the cast ./cast.js and ./film-set/cast-pieces.js,
// the acting ./shots.js and ./moves.js, the camera ./camera.js, the voice
// voice.js, the screen around it ./screen.js. This file plays it.
//
//   playTheStory(root, world, lessonId, { words, lang, onEnd }) → { stop(), skip() } | null
//
// The map fades to black and the film plays on a world of its own (the map is hidden meanwhile).
// It is cut like a film: every shot opens on a cut to its framing, holds with a slow, living
// drift, and moves only when the shot list gives a reason. Each beat's voice line starts on its
// shot marked `voice` (the first otherwise), and a beat lasts as long as its line or its shots,
// whichever is longer. At the end the camera cranes up over the route, fades, and the map comes back.
//
// Everything runs on a film clock (app/shared/motion/film-clock.js) driven by the shared frame loop: Space
// pauses (the voice with it), Replay starts over, Skip or Esc leaves. Nothing loops: when the film
// ends the screen goes idle. With reduced motion the camera cuts instead of moving. ?director
// (app/developer-tools/film-shot-framer.js) can stop the film on any shot, posed.

import { frameLoop } from '../../shared/motion/frame-loop.js';
import { createTimeline, Interrupted } from '../../shared/motion/timeline.js';
import { createFilmClock } from '../../shared/motion/film-clock.js';
import { whenKeyPressed, theWindow } from '../../shared/browser-words.js';
import { theUserWantsLessMotion } from '../../shared/screen-words.js';
import { storyForTheLesson, ease } from './film-scripts.js';
import { buildTheInstructionsCast, clearThePlot, lightTheFilmFrom, SUN_OVER_THE_CRATER } from './cast.js';
import { makeTheMoves } from './moves.js';
import { makeTheShots } from './shots.js';
import { makeTheStoryCamera } from './camera.js';
import { makeTheStoryVoice } from './voice.js';
import { makeTheStoryScreen } from './screen.js';

const steady = (share) => share;
const keepQuiet = (promise) => promise.catch(() => {});

/** Everything a film needs, joined up. `controls` are what the buttons do. */
function makeTheFilm(root, handle, story, { words, lang, controls }) {
  const say = (text) => text?.[lang] ?? text?.en ?? '';
  const commands = story.beats.find((beat) => beat.flash)?.flash || [];
  const clock = createFilmClock(frameLoop);
  const film = { story, handle, root, say, commands, clock, cast: null };
  film.castNow = () => film.cast;
  film.timeline = createTimeline(clock, {
    onState(state) {
      film.screen.showPaused(state.paused);
      film.voice.followThePause(state.paused);
      film.camera.wake();
    },
  });
  film.wait = (duration, eachFrame) => film.timeline.wait(duration, eachFrame);
  /** A move of `duration`: `eachFrame` gets the eased share of the way, 0 → 1 (reduced motion: straight to the end). */
  film.tween = (duration, eachFrame, curve = ease.inOut) => film.timeline.wait(theUserWantsLessMotion() ? 1 : duration, (share) => eachFrame(curve(share)));
  film.screen = makeTheStoryScreen(root, { words, beatCount: story.beats.length, ...controls });
  film.fadeTheVeil = (to, duration, colour = '#000') => {
    const from = film.screen.howDarkTheVeilIs();
    film.screen.setTheVeil(from, colour);
    return film.tween(duration, (share) => film.screen.setTheVeil(from + (to - from) * share), steady);
  };
  film.sayTheBig = (beatNumber) => say(story.beats[beatNumber].big);
  film.voice = makeTheStoryVoice({ story, lang, say, timeline: film.timeline, clock });
  film.camera = makeTheStoryCamera({ handle, root, clock, timeline: film.timeline, tween: film.tween, castNow: film.castNow });
  film.moves = makeTheMoves({ tween: film.tween, castNow: film.castNow });
  film.shots = makeTheShots(film);
  return film;
}

/** A clean plot and a fresh cast, for the start of a run. */
function buildTheCast(film) {
  clearThePlot(film.handle, film.cast);
  film.cast = buildTheInstructionsCast(film.handle.plot, film.handle.materials, film.commands);
  film.screen.clear();
  film.handle.drawAgain();
}

/** The map is dark: light the film, tighten the shadows, hide the map and show the set. */
function lightTheSet(film) {
  film.lit = true;
  lightTheFilmFrom(film.handle, SUN_OVER_THE_CRATER);
  film.handle.fitTheShadowsTo(24);
  film.handle.hideTheMap(true);
  film.cast.set.root.visible = true;
}

/** Play one beat: its shots in order, its line starting on the shot marked `voice`. */
async function playTheBeat(film, beat, beatNumber, progress) {
  const { story, screen } = film;
  film.screen.markTheBeat(beatNumber);
  const itsShots = story.shots.map((shot, number) => [shot, number]).filter(([shot]) => shot.beat === beat.id);
  const voiceStartsOn = itsShots.find(([shot]) => shot.voice)?.[1] ?? itsShots[0][1];
  let line = null;
  for (const [shot, number] of itsShots) {
    progress.shotNumber = number;
    progress.shotStart[number] = film.clock.now;
    if (shot.cut !== false) film.camera.cut(shot);
    if (number === 0) keepQuiet(film.fadeTheVeil(0, 1100)); // out of black, into space
    if (number === voiceStartsOn) {
      screen.showTheLine(film.say(beat.say));
      line = film.voice.speak(beatNumber);
      keepQuiet(line); // waited for at the beat's end; a stop before then must not go unheard
      if (beat.id !== 'instruction' && beat.id !== 'run') screen.shout(film.say(beat.big), beat.id === 'end' ? 'hot' : '');
    }
    await film.shots[shot.id](shot);
    progress.shotLength[number] = film.clock.now - progress.shotStart[number];
  }
  await line;
}

/** For ?director (app/developer-tools/film-shot-framer.js): stop on any shot and frame it by hand. */
function letTheDirectorIn(film, progress, player) {
  theWindow.__kvDirector?.attach?.({
    shots: film.story.shots,
    root: film.root,
    get index() {
      return progress.shotNumber;
    },
    /** Play from the start to shot `number`, `share` of the way in (0–1), then hold there. */
    async goto(number, share = 0) {
      progress.directed = true;
      const last = film.story.shots.length - 1;
      if (progress.shotLength[number] == null && share > 0) {
        player.replay(); // learn every shot's length once: play the whole film ahead
        await film.clock.fastForwardUntil(() => progress.shotLength[last] != null);
      }
      player.replay();
      await film.clock.fastForwardUntil(() => progress.shotNumber > number || (progress.shotNumber === number && film.clock.now >= progress.shotStart[number] + share * (progress.shotLength[number] || 0)));
      film.timeline.pause();
      film.camera.wake();
    },
    pause: () => film.timeline.pause(),
    resume: () => (film.camera.takeOver(null), film.timeline.resume()),
    plotShot: () => film.camera.asAShot(),
    frame: (shot) => film.camera.takeOver(shot),
  });
}

export function playTheStory(root, world, lessonId, { words, lang = 'en', onEnd } = {}) {
  const story = storyForTheLesson(lessonId);
  if (!story) return null;
  const handle = world.giveToAStory(story.scene);
  if (!handle) return null;
  const progress = { run: 0, leaving: false, directed: false, shotNumber: -1, shotStart: [], shotLength: [] };
  const film = makeTheFilm(root, handle, story, { words, lang, controls: {
    whenPausePressed: () => film.timeline.togglePause(),
    whenReplayPressed: () => player.replay(),
    whenSkipPressed: () => player.leave(),
  } });

  async function play() {
    const thisRun = ++progress.run;
    film.timeline.start();
    film.camera.wake();
    film.moves.dustInTheAir();
    film.moves.snore();
    try {
      await film.fadeTheVeil(1, film.lit ? 1 : 500); // the map fades to black (only the first time)
      lightTheSet(film);
      await film.voice.ready;
      for (const [number, beat] of story.beats.entries()) await playTheBeat(film, beat, number, progress);
    } catch (problem) {
      if (problem instanceof Interrupted) return;
      console.warn('The story stopped:', problem);
    }
    if (thisRun === progress.run && !progress.directed) player.leave(); // under ?director it holds on its last frame
  }

  function startOver() {
    film.timeline.cancel();
    film.voice.hush();
    film.camera.stopFollowing();
    film.camera.setTheDrift(0);
    progress.shotNumber = -1;
    buildTheCast(film);
  }

  /** Fade to black, give the map back, and fade the map in (the end, Skip or Esc). `now`: no fades. */
  async function leave({ now = false } = {}) {
    if (progress.leaving) return;
    progress.leaving = true;
    progress.run++;
    film.timeline.cancel();
    film.voice.hush();
    film.screen.slideOut();
    film.camera.takeOver(null);
    const fades = createTimeline(frameLoop);
    fades.start();
    const fadeTo = (to, duration) => {
      const from = film.screen.howDarkTheVeilIs();
      return keepQuiet(fades.wait(duration, (share) => film.screen.setTheVeil(from + (to - from) * share, '#000')));
    };
    const withFades = !now && !theUserWantsLessMotion();
    if (withFades) await fadeTo(1, 600);
    film.camera.stop();
    stopListeningToKeys();
    film.clock.dispose();
    clearThePlot(handle, film.cast);
    handle.end();
    theWindow.__kvDirector?.detach?.();
    if (withFades) await fadeTo(0, 600);
    fades.cancel();
    film.screen.remove();
    onEnd?.();
  }

  const player = {
    replay() {
      if (progress.leaving) return;
      startOver();
      play();
    },
    leave,
  };

  // Space pauses, Esc leaves (but a button, link or typing box keeps Space for itself).
  const stopListeningToKeys = whenKeyPressed((key) => {
    if (key.name === 'Escape') {
      key.stopTheUsualAction();
      leave();
    } else if (key.name === ' ' && !key.cameFrom('button, a, input, textarea')) {
      key.stopTheUsualAction();
      film.timeline.togglePause();
    }
  });

  handle.letBrightThingsGlow(true);
  buildTheCast(film);
  play();
  letTheDirectorIn(film, progress, player);
  return { stop: () => leave({ now: true }), skip: () => leave() };
}
