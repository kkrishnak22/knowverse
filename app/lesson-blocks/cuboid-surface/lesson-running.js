// A Box Lab lesson while it runs: downloaded only when "Watch the lesson" is pressed
// (lesson-in-the-lab.js holds the button). The lab opens in Big view, the voice plays chapter 1 while
// the box moves on its words, the captions glide beside whatever the voice lights up, and the lesson's
// bar (a video player's controls) sits under the box. The lesson belongs to the Count task: on another
// task it pauses, and Play brings the lab back. The voice can switch language mid-lesson and carries
// on from the same point in the line. Leaving puts the lab back as the student left it.

import { showInside } from '../../shared/page-pieces.js';
import { switchLook, whenKeyPressed } from '../../shared/browser-words.js';
import { whereOnScreen } from '../../shared/screen-words.js';
import { makeTheLessonRemote } from './lesson-remote.js';
import { makeTheCaptionFollow } from './caption-follows-the-light.js';
import { getTheLessonReady } from './lesson-loading.js';
import { rememberedLessonChoices } from './lesson-settings.js';

/**
 * Start the lesson. `act` holds the lab's own moves (goToStep, turnTheBoxTo, tapThe, viewNow, redraw);
 * `pointAt(move)` hands the hand its part; `whenLeft()` is told when the student leaves.
 * Gives back { remote, whenTheTaskChanges(name), leave }.
 */
export function runTheLesson({ lab, box, settings, taskNow, act, t, pointAt, whenLeft }) {
  let captionsOn = true;
  // the caption glides beside what the voice lights up, clear of the words under the box and an open drawer
  const captionPlace = makeTheCaptionFollow({ caption: lab.lessonCaptions, picture: lab.picture, box, room: lab.space,
    keepClear: () => [lab.spaceBottom, lab.rail.isOpen() && lab.rail.drawer].filter(Boolean).map(whereOnScreen) });
  const remote = makeTheLessonRemote({ lab, settings, taskNow, act: { ...act, pointAt,
    showWhatIsLit: (lit) => captionPlace.follow(lit?.button === null ? null : lit) } });
  const lesson = { now: { place: 0, seconds: 0 }, chosen: rememberedLessonChoices(), stopListening: whenKeyPressed(spaceToPlayOrPause), isOn: true };
  lab.topBar.openTheBigView();
  switchLook(lab.block, 'is-in-a-lesson', true);
  playIn(lesson.chosen.voice);

  /** Get the lesson ready in `language` and play it from where it is now (the start, or where the old voice was). */
  async function playIn(language) {
    const ready = await getTheLessonReady(language);
    if (!lesson.isOn || language !== lesson.chosen.voice) return ready.voices.forEach((voice) => voice.forget()); // left, or switched again, while it loaded
    const { pieces, chapter, lines, voices, chapterLine } = ready;
    const captions = pieces.makeTheCaptions(lab.lessonCaptions, lines.beats);
    Object.assign(lesson, { voices, chapter, chapterLine });
    lesson.bar = pieces.makeTheLessonBar({ t, chapter, chapterNumber: 1, chapterLine, chosen: lesson.chosen, when: {
      playOrPause: () => (lesson.elsewhere ? backToTheLessonsTask() : lesson.player.playOrPause()),
      showMe: () => lesson.player.showMe(),
      carryOn: () => (lesson.elsewhere ? backToTheLessonsTask() : lesson.player.carryOn()),
      seek: (place, seconds) => { if (lesson.elsewhere) act.goToStep(chapter.task); lesson.player.jumpTo(place, seconds); },
      captions: (on) => { captionsOn = on; switchLook(lab.block, 'hides-lesson-captions', !on); },
      speed: (times) => { lesson.chosen.speed = times; lesson.player.setSpeed(times); },
      voice: switchTheVoice,
      leave,
    } });
    showInside(lab.lessonSpot, lesson.bar.bar);
    // the same share of the line in the new voice (Telugu says a line at its own pace, so not the same seconds)
    const { place, share = 0 } = lesson.now;
    const seconds = share * (chapterLine.parts[place]?.length || 0);
    lesson.player = pieces.playTheLesson({ chapter, lines, voices, remote, speed: lesson.chosen.speed,
      show: {
        captions(b, at) {
          switchLook(lab.block, 'is-lesson-talking', b !== null && b !== undefined);
          if (b !== null && b !== undefined && captionsOn) { captions(b, at); captionPlace.keepUp(); }
        },
        state: (state) => lesson.bar.showState({ ...state, elsewhere: lesson.elsewhere && 'Chapter 1 · Count' }),
        progress: (part, at) => { lesson.now = { place: part, seconds: at }; lesson.bar.showMoment(part, at); },
      },
      whenFinished: () => { remote.make('clear'); lesson.bar.showState({ finished: true }); },
    });
    if (place || seconds) lesson.player.jumpTo(place, seconds);
  }

  /**
   * The lab moved to task `name` (a step button, or a task's own Next). The lesson belongs to one task:
   * on any other it pauses and its bar says so; back on its own task it waits for play.
   */
  function whenTheTaskChanges(name) {
    if (!lesson.player) return;
    const away = name !== lesson.chapter.task;
    if (away === Boolean(lesson.elsewhere)) return;
    lesson.elsewhere = away ? name : null;
    if (away) { remote.make('clear'); captionPlace.goHome(); switchLook(lab.block, 'is-lesson-talking', false); }
    lesson.player.pause();
  }

  /** Play from the lab's other task: the lab goes back to the lesson's task and the box to the lesson's moment. */
  function backToTheLessonsTask() {
    act.goToStep(lesson.chapter.task);
    lesson.player.jumpTo(lesson.now.place, lesson.now.seconds);
  }

  /** The voice's language changed: stop this voice and carry on from the same point in the other one. */
  function switchTheVoice(language) {
    if (language === lesson.chosen.voice) return;
    lesson.chosen.voice = language;
    const { place, seconds = 0, share } = lesson.now;
    lesson.now = { place, share: share ?? seconds / (lesson.chapterLine?.parts[place]?.length || 1) };
    stopThePlayer();
    playIn(language);
  }

  /** Space plays or pauses the lesson, as in a video, unless it was pressed on a button or a text box. */
  function spaceToPlayOrPause(key) {
    if (key.name !== ' ' || !lesson.player || key.cameFrom('button, input, textarea, select, [contenteditable], [role="slider"]')) return;
    key.stopTheUsualAction();
    lesson.player.playOrPause();
  }

  function stopThePlayer() {
    lesson.player?.stop();
    lesson.bar?.stop();
    (lesson.voices || []).forEach((voice) => voice.forget());
    Object.assign(lesson, { player: null, bar: null, voices: [] });
  }

  function leave() {
    if (!lesson.isOn) return;
    lesson.isOn = false;
    lesson.stopListening();
    stopThePlayer();
    showInside(lab.lessonCaptions);
    showInside(lab.lessonSpot);
    switchLook(lab.block, 'is-in-a-lesson', false);
    switchLook(lab.block, 'is-lesson-talking', false);
    remote.make('clear');
    remote.stop();
    captionPlace.goHome();
    whenLeft();
  }

  return { remote, whenTheTaskChanges, leave };
}
