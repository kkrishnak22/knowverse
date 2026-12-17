// Recorded sound (a lesson's voice, a story's lines, a film's voice), with the browser's words kept here.
//
//   const voice = makeASound('notes/voice/see.mp3', { whenItEnds: playTheNextClip });
//   voice.play();  voice.pause();  voice.fromTheStart();  voice.isPlaying()
//
// A sound starts downloading as soon as it is made, so it is ready when it is needed. play()
// never fails loudly: when the browser will not play it yet (no click on the page so far), it
// gives back false and the page carries on in silence.

export function makeASound(address, { whenItEnds } = {}) {
  const sound = new Audio(address);
  sound.preload = 'auto';
  if (whenItEnds) sound.addEventListener('ended', whenItEnds);
  return {
    /** Play from where it is. Gives back (later) true if it plays, false if the browser would not. */
    play: () => sound.play().then(() => true, () => false),
    pause: () => sound.pause(),
    /** Go back to the start (without playing). */
    fromTheStart: () => (sound.currentTime = 0),
    isPlaying: () => !sound.paused && !sound.ended,
  };
}

/**
 * A voice that can jump to any moment, for films: the whole recording is downloaded first (a plain
 * file server cannot jump inside a sound that is still streaming), then it plays from memory.
 *
 *   const voice = await downloadAVoiceThatCanJump('voice/beat-1.mp3');
 *   voice.jumpTo(2.5); voice.play(); voice.timeNow(); voice.length(); voice.setSpeed(1.25); voice.forget()
 *
 * A recording that is missing gives a silent voice, so a film still plays with captions only.
 */
export async function downloadAVoiceThatCanJump(address) {
  const answer = await fetch(address).catch(() => null);
  const whole = answer?.ok ? await answer.blob() : null;
  const kept = whole ? URL.createObjectURL(whole) : '';
  const sound = new Audio(kept);
  sound.preload = 'auto';
  return {
    exists: Boolean(whole),
    play: () => (whole ? sound.play().then(() => true, () => false) : Promise.resolve(false)),
    pause: () => sound.pause(),
    isPlaying: () => !sound.paused && !sound.ended,
    timeNow: () => sound.currentTime,
    jumpTo: (seconds) => {
      if (whole) sound.currentTime = seconds;
    },
    length: () => (whole && Number.isFinite(sound.duration) ? sound.duration : 0),
    setSpeed: (times) => { sound.playbackRate = times; }, // faster or slower, at the same pitch
    forget: () => {
      sound.pause();
      if (kept) URL.revokeObjectURL(kept);
    },
  };
}
