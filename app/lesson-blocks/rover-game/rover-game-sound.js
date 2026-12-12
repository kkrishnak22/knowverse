// The rover game's sound effects, made in code (no sound files).

export function createSound() {
  let ctx = null;
  let on = true;
  try {
    on = localStorage.getItem('knowverse.sound') !== 'off';
  } catch {
    /* storage blocked: keep the default */
  }
  const tone = (f, d = 0.08, type = 'square', vol = 0.04, slide = 0) => {
    if (!on) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + d + 0.02);
    } catch {
      /* audio unavailable */
    }
  };
  return {
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      try {
        localStorage.setItem('knowverse.sound', on ? 'on' : 'off');
      } catch {
        /* ignore */
      }
      return on;
    },
    add: () => tone(660, 0.05, 'square', 0.022),
    remove: () => tone(330, 0.05, 'square', 0.022),
    move: () => tone(170, 0.18, 'sawtooth', 0.018, 120),
    turn: () => tone(420, 0.09, 'triangle', 0.035, 560),
    crash: () => (tone(140, 0.4, 'sawtooth', 0.08, 40), tone(90, 0.3, 'square', 0.04, 30)),
    error: () => tone(170, 0.22, 'square', 0.045, 110),
    pick: () => (tone(880, 0.08, 'sine', 0.06), setTimeout(() => tone(1320, 0.14, 'sine', 0.05), 70)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.05), i * 110)),
    unlock: () => (tone(784, 0.1, 'triangle', 0.06), setTimeout(() => tone(1175, 0.3, 'triangle', 0.06), 90)),
    tick: () => tone(1400, 0.012, 'sine', 0.012),
  };
}

