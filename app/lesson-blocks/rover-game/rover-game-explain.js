// Part of the rover game (rover-game.js): Explain, the teacher walk-through with voice.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { chosenLanguage } from '../../shared/language.js';
import { fingerprintOf } from '../../notes/lesson-parts.js';
import { definition } from './missions.js';
import { Interrupted } from './how-to-play-demo.js';
import { TEACH, IDEA, clipId, ideaClipId } from './explain-walkthrough.js';
import { t } from './rover-game-basics.js';

/** Adds Explain, the teacher walk-through with voice to the game. */
export function addTheExplainWalkthrough(game) {
  const { demoBar, demoPrevBtn, demoStep, demoTag, director, el, find, ideaStage, log, m, programList, root, runFab, sfx } = game;
  // Recorded voice per language: English in app/lesson-blocks/rover-game/voice/, Telugu in app/lesson-blocks/rover-game/voice/te/.
  const VOICE_DIR = { en: '', te: 'te/' };
  const teachVoice = {}; // language → Promise of that folder's voice.json (fetched on first Explain)
  const teachAudio = new Map(); // language + clip id → <audio>, made one step ahead so the voice starts at once
  game.speaking = null; // the clip playing now

  const voiceUrl = (lang, file) => new URL(`./voice/${VOICE_DIR[lang]}${file}`, import.meta.url).href;
  function loadVoice(lang) {
    if (!(lang in VOICE_DIR)) return Promise.resolve(null);
    teachVoice[lang] ??= fetch(voiceUrl(lang, 'voice.json')).then((r) => (r.ok ? r.json() : null), () => null);
    // A missing or failed manifest is asked for again on the next Explain, not remembered as "none".
    return teachVoice[lang].then((v) => (v || delete teachVoice[lang], v));
  }
  /** The recording `id` in the current language, only if it says exactly `caption` (the text shown). */
  function clipFor(voice, lang, id, caption) {
    const clip = voice?.clips?.[id];
    if (!clip || !clip.seconds || clip.key !== fingerprintOf(caption)) return null;
    const k = `${lang}:${id}`;
    if (!teachAudio.has(k)) {
      const a = new Audio(voiceUrl(lang, clip.file));
      a.preload = 'auto';
      teachAudio.set(k, a);
    }
    return { audio: teachAudio.get(k), ms: clip.seconds * 1000 };
  }
  function hushTeach() {
    if (!game.speaking) return;
    game.speaking.pause();
    game.speaking.currentTime = 0;
    game.speaking = null;
  }

  /** What a step points at: a thing on the map, or a part of the screen (never something hidden). */
  function teachTarget(at) {
    const mission = m();
    const tile = (p) => p && game.scene && game.tilePoint({ x: p[0], y: p[1] });
    const el = {
      palette: () => find('.kvx-palette'),
      pool: () => find('.kvx-pool'),
      program: () => (mission.mode === 'code' ? find('textarea') || find('.kvx-code') : programList()),
      run: () => runFab,
      telemetry: () => log,
      definition: () => find('.kvx-def'),
    }[at]?.();
    if (el) return el.getClientRects().length && el.getBoundingClientRect().width ? el : tile(mission.start);
    return tile({ rover: mission.start, goal: mission.goal, sample: mission.sample, rock: mission.rocks[0] }[at]) || tile(mission.start);
  }

  /**
   * Explain: a short lesson in three acts, like a teacher.
   *   1. The idea (IDEA in ./explain-walkthrough.js): taught on the teaching stage (./idea-explainer.js) with an
   *      everyday picture and a "try it" moment, before anything on screen is mentioned.
   *   2. The screen (TEACH): the cursor moves to each thing, the spotlight shows it.
   *   3. Your turn: the last step hands over and the "Your turn" panel says what to do.
   * The rail on the right shows the acts and what is being said; a recorded voice reads it.
   * Everything runs on the demo's timeline (pause, slow, back, next, skip, hover to pause) and the
   * player's work is never touched.
   */
  async function runTeach() {
    if (game.demoing || game.busy) return;
    game.played = true;
    game.setDockOpen(false);
    game.enterFocus();
    await game.sceneReady;
    if (game.disposed || game.demoing) return;
    const lang = chosenLanguage();
    const voice = await loadVoice(lang);
    if (game.disposed || game.demoing) return;
    const mi0 = game.mi;
    game.exec = null; // a run being stepped through ends here: the lesson moves the rover
    game.demoing = true;
    root.classList.add('demoing', 'lesson');
    demoTag.textContent = t('teachTag');
    game.setNotesOpen(false); // the rail takes the right-hand column while Explain runs
    ideaStage.warm(mi0);
    director.start({
      hints: { paused: t('demoPausedHint'), step: t('demoStepHint'), hover: t('demoHoverHint') },
      onState: (s) => {
        game.syncDemoControls();
        if (game.speaking) s.paused ? game.speaking.pause() : game.speaking.play().catch(() => {}); // the voice pauses with the caption
      },
    });

    const idea = IDEA[mi0] || [];
    const steps = TEACH[mi0];
    const caption = (line) => (lang === 'te' ? line.te : line.en);
    // Start the voice for one line; returns how long to keep the line up and whether it is voiced.
    const speak = (id, text, nextId, nextText) => {
      const clip = clipFor(voice, lang, id, text);
      if (nextId) clipFor(voice, lang, nextId, nextText); // fetch the next sentence meanwhile
      if (clip) {
        game.speaking = clip.audio;
        game.speaking.currentTime = 0;
        game.speaking.play().catch(() => {});
      }
      // Without a recording, the line stays up for about the time it takes to read.
      return { ms: clip ? clip.ms + 400 : Math.max(2800, text.split(/\s+/).length * 340), voiced: Boolean(clip) };
    };
    const lessonTitles = idea.map((b) => (lang === 'te' ? b.title?.te : b.title?.en) || '');
    const show = (index, n, total) => {
      game.drawRail(index, idea.length, steps.length, lessonTitles);
      demoStep.textContent = t('demoStepLabel', n, total);
    };

    const ideaBeats = idea.map((beat, bi) => ({
      run: async (n, total) => {
        const text = caption(beat);
        root.classList.add('idea');
        // Keep the drawing below the control bar, however many rows it wraps to on this screen.
        ideaStage.el.style.setProperty('--idea-top', `${Math.round(demoBar.offsetTop + demoBar.offsetHeight + 14)}px`);
        ideaStage.show(true);
        director.pointer(false);
        show(bi, n, total);
        const next = idea[bi + 1];
        const { ms, voiced } = speak(ideaClipId(mi0, bi), text, next && ideaClipId(mi0, bi + 1), next && caption(next));
        try {
          await Promise.all([
            ideaStage.run(mi0, beat, { tween: director.tween, until: director.until, lang, rover: game.roverControls(), sound: sfx, ms, caption: text, subtitles: game.subtitlesOn || !voiced }),
            director.sleep(ms, { holdInStep: !beat.try }),
          ]);
        } finally {
          hushTeach();
        }
      },
    }));
    const screenBeats = steps.map((step, si) => ({
      run: async (n, total) => {
        const text = caption(step);
        root.classList.remove('idea');
        ideaStage.show(false);
        director.pointer(true);
        game.scene?.recenter(); // back to the whole game for the tour
        show(idea.length + si, n, total);
        director.say(text, { badge: t('demoStepLabel', n, total) });
        await director.moveTo(teachTarget(step.at), 950);
        if (step.turn) game.showTurn(); // "the steps are on the screen": the Your turn panel slides up as it is said
        const next = steps[si + 1];
        const { ms } = speak(clipId(mi0, si), text, next && clipId(mi0, si + 1), next && caption(next));
        try {
          await director.sleep(ms, { holdInStep: true });
        } finally {
          hushTeach();
        }
      },
    }));
    const beats = [...ideaBeats, ...screenBeats];
    try {
      await director.sleep(400);
      await director.play(beats, {
        onBeat: (i) => {
          game.demoBeat = i;
          demoPrevBtn.disabled = i === 0;
        },
      });
      game.endTeach(t('teachDone'));
    } catch (err) {
      if (err instanceof Interrupted) return game.endTeach();
      console.error(err);
      game.endTeach(t('demoFailed'));
    }
  }

  Object.assign(game, { VOICE_DIR, teachVoice, teachAudio, voiceUrl, loadVoice, clipFor, hushTeach, teachTarget, runTeach });
}
