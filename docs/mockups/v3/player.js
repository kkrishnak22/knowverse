// Starts the v3 mockup: draws the world, loads each beat's voice and word timings, and runs the
// controls (play, pause, jump, drag the playhead, captions on/off, the "your turn" check).
// The clock only ticks while playing, so the screen is still when the film is paused.
(async function startThePlayer() {
  const byId = id => document.getElementById(id);
  byId('world').innerHTML = window.drawTheWorld();
  byId('far').innerHTML = window.drawTheFarLayer();

  // ?te plays the Telugish version: Telugish captions and the Telugu voice (voice/te/), same pictures
  const asked = new URLSearchParams(location.search), telugu = asked.has('te'), folder = telugu ? 'voice/te/' : 'voice/';
  // ?embed hides the top bar; ?poster a still frame (no voices loaded); ?from=13&at=4 starts 4 s into beat 13; ?play starts playing
  const poster = asked.has('poster');
  if (asked.has('embed') || poster) document.body.classList.add('embed');
  if (poster) document.body.classList.add('poster');
  const beats = telugu ? window.BEATS.map((beat, i) => ({ ...beat, ...window.BEATS_TE[i], say: window.BEATS_TE[i].te })) : window.BEATS, scenes = window.SCENES;
  const wordsIn = path => Promise.all(beats.map((_, i) => fetch(`${path}beat-${i + 1}.words.json`).then(r => (r.ok ? r.json() : null)).catch(() => null)));
  const wordsOfEachBeat = await wordsIn(folder), cueWordsOfEachBeat = telugu ? await wordsIn('voice/') : wordsOfEachBeat;
  // each clip is loaded whole into memory first, so the voice can jump to any word (a plain file server can't seek)
  const voices = await Promise.all(beats.map(async (_, i) => {
    if (poster) return new Audio();
    const whole = await fetch(`${folder}beat-${i + 1}.mp3`).then(r => (r.ok ? r.blob() : new Blob()));
    const voice = new Audio(URL.createObjectURL(whole)); voice.preload = 'auto'; return voice;
  }));
  const film = window.makeTheFilm({ beats, scenes, wordsOfEachBeat, cueWordsOfEachBeat, screen: { world: byId('world'), far: byId('far'), blur: byId('blur'), captions: byId('captions') } });

  // ---- the full sentences on the left ----
  const lines = beats.map((beat, b) => {
    const line = document.createElement('div');
    line.className = 'line';
    line.innerHTML = `<span class="n">${String(b + 1).padStart(2, '0')} · ${beat.title.toUpperCase()}</span>`;
    beat.captionWords.forEach(w => { const s = document.createElement('span'); s.textContent = w.text + (w.space ? ' ' : ''); line.append(s); });
    line.onclick = () => jumpTo(beat.start + .01);
    byId('script').append(line);
    return line;
  });

  // ---- the track: each beat is a clip, the yellow ticks are the words that fire animations ----
  const track = byId('track');
  beats.forEach((beat, b) => {
    const clip = document.createElement('div');
    clip.className = 'clip';
    clip.style.left = (beat.start / film.total * 100) + '%';
    clip.style.width = (beat.length / film.total * 100) + '%';
    clip.textContent = `${b + 1} ${beat.title}`;
    const ticks = document.createElement('div');
    ticks.className = 'ticks';
    beat.captionWords.filter(w => (beat.keys || []).some(k => k.toLowerCase() === w.text.toLowerCase().replace(/[^a-z0-9]/g, ''))).forEach(w => {
      const i = document.createElement('i'); i.style.left = (w.s / beat.length * 100) + '%'; ticks.append(i);
    });
    clip.append(ticks);
    track.insertBefore(clip, byId('head'));
  });
  const clips = [...track.querySelectorAll('.clip')];

  // ---- the clock ----
  let T = 0, playing = false, lastTick = 0, shownBeat = -1, voiceTimeLastFrame = -1;
  const useTimer = location.search.includes('timer');
  const nextFrame = fn => (useTimer ? setTimeout(() => fn(performance.now()), 16) : requestAnimationFrame(fn));
  const clockText = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;

  function draw() {
    const { beat: b, t } = film.show(T);
    byId('head').style.left = (T / film.total * 100) + '%';
    byId('time').textContent = `${clockText(T)} / ${clockText(film.total).slice(0, 5)}`;
    if (b !== shownBeat) {
      shownBeat = b;
      lines.forEach((l, i) => l.classList.toggle('on', i === b));
      clips.forEach((c, i) => c.classList.toggle('on', i === b));
      lines[b].scrollIntoView({ block: 'center', behavior: 'smooth' });
      byId('badge').textContent = `${b + 1} / ${beats.length} · ${beats[b].title.toUpperCase()}`;
      byId('turn').style.pointerEvents = b === beats.length - 1 ? 'auto' : 'none';
    }
    [...lines[b].children].slice(1).forEach((span, i) => {
      const w = beats[b].captionWords[i], next = beats[b].captionWords[i + 1];
      span.classList.toggle('said', t >= w.s);
      span.classList.toggle('now', t >= w.s && t < (next ? next.s : w.e + .35));
    });
    keepTheVoiceInStep(b, t);
  }
  function keepTheVoiceInStep(b, t) {
    voices.forEach((voice, i) => {
      const shouldPlay = playing && i === b && t >= 0 && !(t >= voice.duration);
      if (!shouldPlay) { if (!voice.paused) voice.pause(); return; }
      if (voice.paused && Math.abs(voice.currentTime - t) > .05) voice.currentTime = t;   // only move a voice that is not playing
      if (voice.paused) voice.play().catch(() => {});
    });
  }
  function tick(now) {
    if (!playing) return;
    // while a voice is playing, the film follows the voice (never the other way round), so no word is skipped
    const b = film.beatAt(T), voice = voices[b];
    const voiceIsMoving = !voice.paused && !voice.ended && voice.currentTime > 0 && voice.currentTime !== voiceTimeLastFrame;
    voiceTimeLastFrame = voice.currentTime;
    if (voiceIsMoving) T = Math.min(film.total, beats[b].start + voice.currentTime);
    else T = Math.min(film.total, T + Math.min(.1, (now - lastTick) / 1000));   // between voices, or the voice is stuck loading
    lastTick = now;
    if (T >= film.total) { setPlaying(false); }
    draw();
    if (playing) nextFrame(tick);
  }
  function setPlaying(on) {
    playing = on;
    byId('play').textContent = on ? '❚❚' : '▶';
    byId('big-play').classList.add('gone');
    if (on) { if (T >= film.total - .05) T = 0; lastTick = performance.now(); nextFrame(tick); }
    draw();
  }
  function jumpTo(seconds) { voices.forEach(v => v.pause()); T = Math.max(0, Math.min(film.total, seconds)); lastTick = performance.now(); draw(); }
  const beatStart = b => beats[Math.max(0, Math.min(beats.length - 1, b))].start + .01;

  byId('play').onclick = () => setPlaying(!playing);
  byId('big-play').onclick = () => setPlaying(true);
  byId('prev').onclick = () => { const b = film.beatAt(T); jumpTo(T - beats[b].start > 1.5 ? beatStart(b) : beatStart(b - 1)); };
  byId('next').onclick = () => jumpTo(beatStart(film.beatAt(T) + 1));
  byId('lang').textContent = telugu ? 'TE' : 'EN';
  byId('lang').onclick = () => { telugu ? asked.delete('te') : asked.set('te', ''); asked.delete('play'); asked.delete('at'); asked.set('from', film.beatAt(T) + 1); location.search = asked.toString(); };
  byId('cc').onclick = () => { byId('cc').classList.toggle('on'); byId('captions').classList.toggle('off'); };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT') return;
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
    if (e.code === 'ArrowRight') byId('next').onclick();
    if (e.code === 'ArrowLeft') byId('prev').onclick();
  });
  const seekFrom = e => { const box = track.getBoundingClientRect(); jumpTo((e.clientX - box.left) / box.width * film.total); };
  track.onpointerdown = e => { track.setPointerCapture(e.pointerId); seekFrom(e); track.onpointermove = seekFrom; };
  track.onpointerup = () => { track.onpointermove = null; };

  // ---- your turn ----
  byId('t-check').onclick = () => {
    const picked = [0, 1, 2].map(i => byId('t-' + i).value), right = picked.join('|') === 'Category|is|Hardware';
    byId('t-answer').className = 'answer ' + (right ? 'good' : 'bad');
    Object.assign(byId('bf-ag-set').style, { opacity: right ? 1 : 0, visibility: right ? '' : 'hidden', transition: 'opacity .4s' });
    byId('t-answer').textContent = right ? '✓ Saved. Every new Hardware incident now goes to the Hardware team. No code.'
      : picked.includes('-- field --') || picked.includes('-- check --') || picked.includes('-- value --') ? 'Pick all three menus first.'
      : `Not quite: “${picked.join(' ')}” would catch the wrong incidents. Which field says what kind of problem it is?`;
  };

  // ---- the stage keeps its 16:9 shape and fills the room it has ----
  function fitTheStage() {
    const box = byId('stage-wrap').getBoundingClientRect(), scale = Math.min((box.width - 28) / 960, (box.height - 28) / 540);
    byId('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  addEventListener('resize', fitTheStage);
  fitTheStage();
  window.film = film; window.jumpTo = jumpTo;
  if (asked.has('from')) jumpTo(beatStart(+asked.get('from') - 1) + +(asked.get('at') || 0));   // &at=4 = 4 s into that beat
  draw();
  if (asked.has('play')) setPlaying(true);
})();
