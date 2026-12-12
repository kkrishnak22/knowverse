// The scenes of Explain's teaching stage (idea-explainer.js), one per name in SCENE_NAMES: each
// draws its beat from scratch and animates it on the demo's clock. Made by makeTheScenes(st, helpers).

import { BIG, C, S, T, W, at, back, ease, lerp, op, rover, waitForATap } from './idea-explainer-drawing.js';

export function makeTheScenes(st, helpers) {
  const { svg, tryBox, el, L, pick, sound, showSpace } = st;
  const { fadeIn, highlight, headline, tryRow, say, waitForTheRightOption, strip, dropIn, pulse, puzzled, codePanel, typeRows, exactRows, shot, inset, signal } = helpers;

  const scenes = {
    async hook(tw, until, beat) {
      if (!st.rv) return;
      st.rv.reset();
      shot('close');
      const lines = pick(beat.headline);
      const jobs = [headline(tw, lines)];
      // The headline already quotes the message, so the rover only answers with a "?".
      if (beat.bubble) jobs.push(tw(1400).then(() => puzzled(tw, st.rv.start())));
      else jobs.push(tw(900).then(() => pulse(tw, st.rv.start())));
      await Promise.all(jobs);
    },

    async guess(tw, until, beat) {
      if (st.rv) {
        st.rv.reset();
        shot('close');
      } else await showSpace(tw);
      const { buttons, note } = tryRow(beat.try.options, { label: L().guess });
      await waitForATap(tryBox, until, beat.try.options, (b, opt, done) => {
        for (const x of buttons) x.disabled = true;
        b.classList.add(opt.ok ? 'right' : 'picked');
        say(note, pick(opt.why), opt.ok ? 'right' : 'info');
        sound(opt.ok ? 'pick' : 'add');
        tw(1700).then(done, () => {});
      });
    },

    async word(tw, until, beat) {
      if (!st.rv) return;
      st.rv.reset();
      shot(beat.shot);
      if (beat.panel === 'exact') await tw(2400).then(() => exactRows(tw));
      else await pulse(tw, st.rv.start(), 2600);
    },

    async act(tw, until, beat) {
      if (!st.rv) return;
      st.rv.reset();
      shot('close');
      let lightUp;
      if (beat.lines) {
        const panel = codePanel(24, 24, L().roverLang.toUpperCase(), beat.lines);
        op(panel.g, 0);
        await fadeIn(tw, panel.g, 400);
        await typeRows(tw, panel.rows);
        lightUp = (i) => panel.rows.forEach((r, j) => r.setAttribute('fill', j === beat.lineOf[i] ? C.orange : '#ffd2b8'));
      } else {
        const cards = strip(beat.cards.map((c) => `${c}()`));
        await dropIn(tw, cards);
        lightUp = (i) => cards.forEach((c, j) => highlight(c, j === i));
      }
      await tw(250);
      shot('follow');
      const sim = await st.rv.run(beat.cmds, tw, lightUp);
      lightUp(-1);
      if (beat.mark) st.rv.mark([sim.end.x, sim.end.y]);
      if (sim.crashed) {
        const crash = T(W / 2, 140, L().crash, { 'text-anchor': 'middle', fill: C.red, 'font-size': 46, 'font-weight': 800, ...BIG, opacity: 0 });
        svg.append(crash);
        await tw(380, (k) => (op(crash, k), crash.setAttribute('transform', `translate(${W / 2} 140) scale(${back(k).toFixed(3)}) translate(${-W / 2} -140)`)));
      }
      await tw(500);
    },

    /** Predict on the map: tap the square where the rover will stop, then watch it go there. */
    async map(tw, until, beat) {
      if (!st.rv) return;
      const { setup, cmds, answer, right, wrong } = beat.try;
      const ready = async () => {
        st.rv.reset();
        if (setup.length) await st.rv.run(setup, tw, null, { fast: true });
        shot('wide');
      };
      await ready();
      const { note } = tryRow([], { label: L().tryLabel });
      const ask = () => say(note, L().tapSquare, 'ask');
      ask();
      el.classList.add('picking');
      let busy = false;
      await until((done) => {
        const onDown = async (e) => {
          if (busy || e.target.closest('.kvx-idea-try')) return;
          const tile = st.rv.tileAt(e.clientX, e.clientY);
          if (!tile) return;
          busy = true;
          el.classList.remove('picking');
          sound('pick');
          st.rv.mark([tile.x, tile.y]);
          say(note, '', '');
          try {
            await tw(350);
            shot('follow');
            const sim = await st.rv.run([...setup, ...cmds], tw, null, { from: setup.length });
            const ok = sim.end.x === answer[0] && sim.end.y === answer[1] && tile.x === answer[0] && tile.y === answer[1];
            say(note, pick(ok ? right : wrong), ok ? 'right' : 'wrong');
            sound(ok ? 'win' : 'error');
            if (ok) {
              await tw(1700);
              done();
              return;
            }
            await tw(1500);
            await ready();
            ask();
            el.classList.add('picking');
          } catch {
            /* left the beat mid-move: the next beat resets the rover */
          } finally {
            busy = false;
          }
        };
        el.addEventListener('pointerdown', onDown);
        return () => el.removeEventListener('pointerdown', onDown);
      });
    },

    /** Spot it: tap the one line the rover cannot understand. */
    async pick(tw, until, beat) {
      if (!st.rv) return;
      st.rv.reset();
      shot('close');
      const row = tryRow(beat.try.options, { code: Boolean(beat.try.code) });
      await waitForTheRightOption(until, beat, row, 'fine', () => {
        sound('win');
        return puzzled(tw, st.rv.start()).then(() => tw(1600));
      });
    },

    // ---- mission 4: Earth and Mars in 3D
    async space(tw, until, beat) {
      const s = await showSpace(tw);
      s.setSignal(null);
      const hl = beat.headline ? headline(tw, pick(beat.headline)) : null;
      await tw(900, (k) => (s.spin(k), s.render()));
      await Promise.all([signal(tw, s, 5200), hl]);
      await tw(600);
    },
    async joystick(tw) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      const ins = inset();
      let crashed = false;
      await signal(tw, s, 4200, {
        tag: L().stop,
        to: 0.45,
        onFrame: (k) => {
          const x = lerp(60, 238, Math.min(1, k * 1.15));
          at(ins.r, x, 120, k > 0.86 ? ` rotate(${Math.sin(k * 60) * 6})` : '');
          if (k > 0.86 && !crashed) {
            crashed = true;
            ins.label.textContent = L().crash;
            ins.label.setAttribute('fill', C.red);
            sound('crash');
          }
        },
      });
      await tw(900);
    },
    async plan(tw) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      const ins = inset();
      op(ins.flag, 1);
      await signal(tw, s, 3600, { tag: L().plan });
      sound('move');
      // The plan has arrived: the rover drives around the rock and on to the flag, on its own.
      await tw(2600, (k) => {
        const x = lerp(60, 380, ease(k));
        const y = 120 - Math.sin(Math.min(1, Math.max(0, (x - 190) / 160)) * Math.PI) * 58;
        at(ins.r, x, y);
      });
      sound('win');
    },
    async predict(tw, until, beat) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      s.setSignal(null);
      s.render();
      const ins = inset();
      at(ins.r, 200, 120);
      await waitForTheRightOption(until, beat, tryRow(beat.try.options), 'wrong', () =>
        signal(tw, s, 1800, { tag: L().stop, to: 0.2, onFrame: (k) => at(ins.r, lerp(200, 238, Math.min(1, k * 3)), 120) })
          .then(() => ((ins.label.textContent = L().crash), ins.label.setAttribute('fill', C.red), sound('crash'), tw(1600))));
    },
    async alone(tw) {
      const s = await showSpace(tw);
      svg.classList.add('over3d');
      s.setSignal(1);
      s.setClock(L().minutes(20));
      s.setTag(L().plan);
      s.render();
      const ins = inset();
      op(ins.flag, 1);
      at(ins.r, 380, 120);
      const ok = S('g', { opacity: 0 }, S('circle', { cx: 0, cy: 0, r: 22, fill: 'rgba(61,220,151,0.2)', stroke: C.green, 'stroke-width': 3 }), S('path', { d: 'M-9 0 L-2 8 L10 -8', stroke: C.green, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }));
      at(ok, 380, 40);
      ins.g.append(ok);
      await fadeIn(tw, ok, 500);
      await tw(1600, (k) => (s.spin(k), s.render()));
    },
  };
  return scenes;
}
