// On-page frame meter, shown in the dev panel (?perf or ?dev before the #).
//
// It measures what the user's own browser is doing: frames per second, the slowest recent
// frame, how many frames were dropped, and which script caused any long frame. "Copy report"
// puts the numbers on the clipboard so they can be pasted into a bug report.
//
// This is the one place allowed to call requestAnimationFrame directly: it has to observe
// every frame, including the ones the shared loop chooses to skip.

const WINDOW_MS = 1000;

/** Measure frames and draw the numbers into `host`. Returns a stop function. */
export function startPerfMeter(host) {
  const el = document.createElement('div');
  el.className = 'dev-meter';
  el.title = 'Double-click to reset the counts';
  const text = document.createElement('pre');
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copy report';
  el.append(text, copy);
  host.append(el);
  const listeners = new AbortController();
  let stopped = false;

  const frames = []; // { t, dt } for the last second
  const longFrames = []; // attributed long frames, newest last
  const session = { frames: 0, dropped: 0, worst: 0, scrollFrames: 0, scrollDropped: 0, scrollWorst: 0 };
  let last = performance.now();
  let lastScroll = -Infinity;
  let refresh = 16.7; // estimated display frame time: the shortest frame seen

  // Capture phase catches scrolling in any container.
  document.addEventListener('scroll', () => (lastScroll = performance.now()), { capture: true, passive: true, signal: listeners.signal });

  let observer = null;
  try {
    observer = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        const script = [...(e.scripts || [])].sort((a, b) => b.duration - a.duration)[0];
        const where = script ? `${(script.sourceURL || '').split('/').slice(-2).join('/').split('?')[0]} ${script.sourceFunctionName || script.invoker || ''}`.trim() : 'rendering (no script)';
        longFrames.push({ ms: Math.round(e.duration), where });
        if (longFrames.length > 8) longFrames.shift();
      }
    });
    observer.observe({ type: 'long-animation-frame', buffered: true });
  } catch {
    /* not supported in this browser: the frame counts still work */
  }

  function tick(now) {
    if (stopped) return;
    const dt = now - last;
    last = now;
    if (dt > 4 && dt < refresh) refresh = dt;
    frames.push({ t: now, dt });
    while (frames.length && now - frames[0].t > WINDOW_MS) frames.shift();
    const dropped = dt > refresh * 1.5 ? Math.round(dt / refresh) - 1 : 0;
    const scrolling = now - lastScroll < 150;
    session.frames++;
    session.dropped += dropped;
    session.worst = Math.max(session.worst, dt);
    if (scrolling) {
      session.scrollFrames++;
      session.scrollDropped += dropped;
      session.scrollWorst = Math.max(session.scrollWorst, dt);
    }
    if (session.frames % 10 === 0) render();
    requestAnimationFrame(tick);
  }

  function report() {
    const worst = Math.max(0, ...frames.map((f) => f.dt));
    const pct = (a, b) => (b ? ((a / (a + b)) * 100).toFixed(1) : '0.0');
    return [
      `fps ${frames.length}   worst frame ${worst.toFixed(0)} ms   display ${(1000 / refresh).toFixed(0)} Hz`,
      `all:    ${session.dropped} dropped of ${session.frames + session.dropped} (${pct(session.dropped, session.frames)}%), worst ${session.worst.toFixed(0)} ms`,
      `scroll: ${session.scrollDropped} dropped of ${session.scrollFrames + session.scrollDropped} (${pct(session.scrollDropped, session.scrollFrames)}%), worst ${session.scrollWorst.toFixed(0)} ms`,
      ...longFrames.slice(-3).map((f) => `long ${f.ms} ms: ${f.where}`),
    ].join('\n');
  }

  const render = () => (text.textContent = report());
  copy.addEventListener('click', () => {
    const full = `${report()}\n${location.hash}  ${innerWidth}x${innerHeight} @${devicePixelRatio}x  ${navigator.userAgent.match(/(Chrome|Firefox|Edg|Safari)\/[\d.]+/g)?.join(' ') || ''}`;
    navigator.clipboard?.writeText(full).then(() => (copy.textContent = 'Copied'), () => (copy.textContent = 'Copy failed'));
    setTimeout(() => (copy.textContent = 'Copy report'), 1500);
  });
  el.addEventListener('dblclick', () => Object.assign(session, { frames: 0, dropped: 0, worst: 0, scrollFrames: 0, scrollDropped: 0, scrollWorst: 0 }));
  requestAnimationFrame(tick);
  return () => {
    stopped = true;
    listeners.abort();
    observer?.disconnect();
    el.remove();
  };
}
