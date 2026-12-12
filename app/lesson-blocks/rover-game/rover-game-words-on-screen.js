// Part of the rover game (rover-game.js): every fixed word on screen, the tool buttons and the mission tabs.
// Every part shares one `game` object, holding the game's
// values (game.mi, game.busy …), its screen pieces and its functions.

import { make, showInside, makeIcon } from '../../shared/page-pieces.js';
import { chosenLanguage, languageTagFor } from '../../shared/language.js';
import { MISSIONS, localizeMission } from './missions.js';
import { termify } from '../../notes/underlined-words.js';
import { t, KEY_GLYPHS } from './rover-game-basics.js';

/** Adds every fixed word on screen, the tool buttons and the mission tabs to the game. */
export function addTheWordsOnScreen(game) {
  const { brand, coverHow, coverKicker, coverNote, coverPlay, coverText, coverTitle, def, defNote, demoNextBtn, demoPrevBtn, demoSkip, demoSpeedBtn, demoText, director, dock, dockToggle, el, final, focusBtn, fullBtn, helpBtn, howBtn, keysStrip, langBtn, legend, missionNoteText, notesBtn, notesClose, notesKicker, notesPanel, pad, padKeys, padUndo, pathBtn, poster, posterText, recenterBtn, resetBtn, resetFab, root, sfx, solved, soundBtn, speedInput, speedLabel, speedText, stepBtn, stepFab, tabs, teachBtn, teleLabel, unlocked, viewBtn, wordsLabel, zoomInBtn, zoomOutBtn } = game;
  const m = () => localizeMission(MISSIONS[game.mi], chosenLanguage());
  const tip = (el, text) => {
    el.title = text;
    el.setAttribute('aria-label', text);
  };

  /** Every fixed piece of text, in the current language. */
  function renderStatic() {
    root.lang = languageTagFor();
    // The logo stays plain text: underlined words belong in sentences, not in a logo.
    showInside(brand, t('brand'), make('b', {}, t('brandSub')));
    tabs.setAttribute('aria-label', t('missions'));
    showInside(helpBtn, makeIcon('play'), t('howToPlay'));
    helpBtn.title = t('howTitle');
    showInside(teachBtn, makeIcon('learn'), t('teachBtn'));
    teachBtn.title = t('teachTitle');
    showInside(notesBtn, makeIcon('book'), t('notesBtn'));
    notesBtn.title = t('notesTitle');
    notesKicker.textContent = t('notesKicker');
    showInside(notesClose, makeIcon('x'));
    notesClose.title = notesClose.ariaLabel = t('notesClose');
    notesPanel.setAttribute('aria-label', t('notesTitle'));
    game.drawNotesExpand();
    showInside(langBtn, makeIcon('globe'), t('langSwitch'));
    langBtn.title = t('langSwitchTitle');
    showInside(fullBtn, makeIcon('fit'), t('fullScreen'));
    fullBtn.title = t('fullTitle');
    viewBtn.title = t('viewTitle');
    soundBtn.title = t('soundTitle');
    demoText.textContent = t('followCursor');
    demoPrevBtn.textContent = t('demoPrev');
    demoNextBtn.textContent = t('demoNext');
    demoSpeedBtn.title = t('demoSpeedTitle');
    demoSkip.textContent = t('skipEsc');
    director.setHints({ paused: t('demoPausedHint'), step: t('demoStepHint'), hover: t('demoHoverHint') });
    game.syncDemoControls();
    tip(padKeys.forward, t('padAdd', 'forward', '↑'));
    tip(padKeys.left, t('padAdd', 'left', '←'));
    tip(padKeys.right, t('padAdd', 'right', '→'));
    tip(padUndo, t('padUndo'));
    pad.setAttribute('aria-label', t('padGroup'));
    tip(stepFab, t('stepFab'));
    tip(resetFab, t('resetFab'));
    tip(zoomInBtn, t('zoomIn'));
    tip(zoomOutBtn, t('zoomOut'));
    tip(recenterBtn, t('recenter'));
    defNote.textContent = t('defNote');
    def.title = t('defNote');
    posterText.textContent = 'failed' in poster.dataset ? t('noScene') : t('landing');
    legend.flag.textContent = t('legendFlag');
    legend.sample.textContent = t('legendSample');
    legend.rock.textContent = t('legendRock');
    showInside(missionNoteText, termify(t('missionNote')));
    showInside(howBtn, makeIcon('play'), t('showMe'));
    howBtn.title = t('showMeTitle');
    showInside(stepBtn, makeIcon('skip'), t('step'));
    stepBtn.title = t('stepTitle');
    showInside(resetBtn, makeIcon('reset'), t('reset'));
    resetBtn.title = t('resetTitle');
    speedText.textContent = t('speed');
    speedInput.setAttribute('aria-label', t('speedAria'));
    speedLabel.textContent = t('speeds')[game.speed];
    keysStrip.setAttribute('aria-label', t('keysAria'));
    showInside(keysStrip, KEY_GLYPHS.map((k, i) => make('span', {}, make('kbd', {}, k), t('keys')[i])));
    // Short labels so the panel header fits in one line at any width; the longer line is the hover text.
    showInside(teleLabel, termify(t('telemetry')));
    teleLabel.title = t('teleLabel');
    wordsLabel.textContent = t('words');
    wordsLabel.title = t('wordsLabel');
    showInside(dockToggle, t('hide'), makeIcon('chevron'));
    dockToggle.title = t('hideTitle');
    dock.setAttribute('aria-label', t('checkpointAria'));
    coverKicker.textContent = t('coverKicker');
    showInside(coverTitle, t('coverTitle'));
    showInside(coverText, termify(t('coverText')));
    showInside(coverPlay, makeIcon('play'), t('coverPlay'));
    showInside(coverHow, makeIcon('eye'), t('howToPlay'));
    coverNote.textContent = t('coverNote');
  }

  function renderTools() {
    showInside(viewBtn, makeIcon(game.view === 'mission' ? 'eye' : 'globe'), game.view === 'mission' ? t('view3d') : t('planView'));
    showInside(soundBtn, makeIcon(sfx.on ? 'sparkles' : 'x'), sfx.on ? t('soundOn') : t('soundOff'));
    viewBtn.classList.toggle('on', game.view === 'plan');
    soundBtn.classList.toggle('on', sfx.on);
    // Mission 4 is about working the route out in your head, so the preview stays off there.
    const hidden = Boolean(m().delay);
    showInside(pathBtn, makeIcon('arrowRight'), game.showPath && !hidden ? t('pathOn') : t('pathOff'));
    pathBtn.classList.toggle('on', game.showPath && !hidden);
    pathBtn.disabled = hidden;
    pathBtn.title = hidden ? t('pathHidden') : t('pathTitle');
    showInside(focusBtn, makeIcon(game.focused ? 'x' : 'unfold'), game.focused ? t('exitFocus') : t('focusMode'));
    focusBtn.title = game.focused ? t('focusOnTitle') : t('focusOffTitle');
    fullBtn.hidden = !game.focused || !document.fullscreenEnabled;
  }

  /** Mission tabs: every mission is always visible and one click away. */
  function renderTabs() {
    const inFinal = final.classList.contains('show');
    const hold = game.demoing || game.busy; // no jumping away mid-run or mid-demo
    const allDone = unlocked.size === MISSIONS.length;
    showInside(tabs, MISSIONS.map((mission, i) => {
      const x = localizeMission(mission, chosenLanguage());
      const state = unlocked.has(i) ? 'done' : solved.has(i) ? 'solved' : '';
      return make('button', {
        class: `kvx-tab ${state} ${i === game.mi && !inFinal ? 'on' : ''}`, type: 'button', disabled: hold,
        'aria-current': i === game.mi && !inFinal ? 'step' : null,
        title: t('tabTitle', i + 1, x.title, state),
        onclick: () => goMission(i),
      }, make('b', {}, unlocked.has(i) ? makeIcon('check') : String(i + 1)), make('span', {}, t('tabShort')[i]));
    }), make('button', {
      class: `kvx-tab final ${inFinal ? 'on' : ''}`, type: 'button', disabled: hold || !allDone,
      title: allDone ? t('finalTitleOn') : t('finalTitleOff'),
      onclick: () => game.startFinal(),
    }, make('b', {}, '★'), make('span', {}, t('final'))));
  }

  function goMission(i) {
    if (game.demoing || game.busy) return;
    game.leaveFinal();
    game.loadMission(i);
  }

  Object.assign(game, { m, tip, renderStatic, renderTools, renderTabs, goMission });
}
