// Part of the rover game (rover-game.js): the checkpoint after a win, the final challenge and restarting.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { chosenLanguage } from '../../shared/language.js';
import { toPython, report } from './game-rules.js';
import { MISSIONS, definition, localizeMission } from './missions.js';
import { termify } from '../../notes/underlined-words.js';
import { t } from './rover-game-basics.js';

/** Adds the checkpoint after a win, the final challenge and restarting to the game. */
export function addTheCheckpointAndFinal(game) {
  const { dockKicker, final, level, m, main, root, sfx, solved, unlocked } = game;
  function debrief(sim, run) {
    game.lastDebrief = [sim, run];
    const mission = m();
    const items = report(mission, sim, run, chosenLanguage());
    const status = make('p', { class: 'kvx-why' });
    const next = make('div', { class: 'kvx-actions' });
    const already = unlocked.has(game.mi);
    const options = mission.check.options.map((text, i) => make('button', { class: 'kvx-answer', type: 'button', onclick: (e) => answer(i, e.currentTarget) }, make('i', {}, 'ABC'[i]), make('span', {}, text)));
    const optionBox = make('div', { class: 'kvx-options' }, options);
    const showNext = () => {
      const last = game.mi === MISSIONS.length - 1;
      showInside(next,
        level
          ? make('button', { class: 'kvx-run guide', type: 'button', onclick: () => level.onFinish?.() }, t('finishLevel'), makeIcon('arrowRight'))
          : make('button', { class: 'kvx-run guide', type: 'button', onclick: () => (last ? startFinal() : game.goMission(game.mi + 1)) }, last ? t('finalChallenge') : t('nextMission'), makeIcon('arrowRight')),
        make('button', { class: 'kvx-btn', type: 'button', title: t('resetFab'), onclick: () => game.resetRun() }, makeIcon('reset'), t('playAgain')));
    };
    game.showDock('check', already ? t('completeUnlocked', game.mi + 1) : t('complete', game.mi + 1), already ? mission.title : mission.check.q, [
      make('ul', { class: 'kvx-chips' }, items.map((it) => make('li', { class: it.ok ? 'ok' : '' }, makeIcon(it.ok ? 'check' : 'info'), make('span', {}, termify(it.text))))),
      already
        ? make('p', { class: 'kvx-why ok' }, make('b', {}, t('checkpointDone')), termify(mission.check.why))
        : [make('div', { class: 'kvx-hint cmd' }, t('checkpointHint')), optionBox],
      status, next], already ? t('pillNext') : t('pillWaiting'));
    if (already) showNext();

    function answer(i, btn) {
      if (i === mission.check.answer) {
        btn.classList.add('right');
        options.forEach((b) => (b.disabled = true));
        showInside(status, make('b', {}, t('correct')), termify(mission.check.why));
        status.className = 'kvx-why ok';
        unlocked.add(game.mi);
        level?.onProgress?.('quiz');
        game.renderDefinition(game.mi);
        game.renderTabs();
        sfx.unlock();
        dockKicker.textContent = t('completeUnlocked', game.mi + 1);
        game.setPill(t('pillNext'));
        showNext();
      } else {
        btn.classList.add('wrong');
        btn.disabled = true;
        sfx.error();
        showInside(status, make('b', {}, t('notQuite')), termify(mission.check.wrong[i]), t('tryAgain'));
        status.className = 'kvx-why bad';
      }
    }
  }

  function startFinal() {
    if (game.demoing || game.busy) return;
    game.hideDock();
    main.hidden = true;
    root.querySelector('.kvx-def').hidden = true;
    final.classList.add('show');
    const parts = MISSIONS.map((x) => localizeMission(x, chosenLanguage()).part);
    const blanks = parts.map(() => make('span', { class: 'kvx-blank' }));
    let at = 0;
    blanks[0].classList.add('next');
    const msg = make('p', { class: 'kvx-why' });
    const after = make('div', { class: 'kvx-after' });
    const bank = make('div', { class: 'kvx-bank guide' }, [...parts].sort(() => Math.random() - 0.5).map((p) => {
      const b = make('button', { class: 'kvx-btn', type: 'button', onclick: () => {
        if (p !== parts[at]) {
          b.classList.remove('shake');
          void b.offsetWidth;
          b.classList.add('shake');
          sfx.error();
          showInside(msg, t('notYet'));
          msg.className = 'kvx-why bad';
          return;
        }
        blanks[at].textContent = p;
        blanks[at].className = 'kvx-blank filled';
        b.disabled = true;
        sfx.unlock();
        at++;
        showInside(msg);
        if (at < parts.length) return blanks[at].classList.add('next');
        bank.classList.remove('guide');
        sfx.win();
        showInside(msg, make('b', {}, t('perfect')));
        msg.className = 'kvx-why ok';
        showInside(after,
          make('h3', { class: 'kvx-title' }, t('didIt')),
          make('p', { class: 'kvx-brief' }, termify(t('pythonIntro'))),
          make('pre', { class: 'kvx-py' }, toPython(game.finalProgram, 'Mission 4: reach the flag on Mars')),
          make('p', { class: 'kvx-brief' }, make('b', {}, t('thinkLabel')), t('thinkText')),
          make('button', { class: 'kvx-btn', type: 'button', onclick: restart }, makeIcon('undo'), t('replay')));
      } }, p);
      return b;
    }));
    showInside(final,
      make('div', { class: 'kvx-kicker' }, t('finalChallenge')),
      make('h3', { class: 'kvx-title' }, t('finalTitle')),
      make('p', { class: 'kvx-brief' }, t('finalBrief')),
      make('p', { class: 'kvx-sentence' }, definition(chosenLanguage()).map((part) => (typeof part === 'string' ? part : blanks[part]))),
      bank, msg, after);
    game.renderTabs();
  }

  function leaveFinal() {
    if (!final.classList.contains('show')) return;
    final.classList.remove('show');
    main.hidden = false;
    root.querySelector('.kvx-def').hidden = false;
  }

  function restart() {
    unlocked.clear();
    solved.clear();
    game.finalProgram = [];
    leaveFinal();
    game.loadMission(level ? level.mission : 0);
  }

  Object.assign(game, { debrief, startFinal, leaveFinal, restart });
}
