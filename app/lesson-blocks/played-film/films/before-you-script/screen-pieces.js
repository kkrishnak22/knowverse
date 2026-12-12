// The page pieces of the "Before you script" film that are not part of the moving world: the
// counters and the side-by-side comparison drawn over the world (HUD), the script editor of
// beat 1, and the ServiceNow-like screen of beats 13–14 with its Condition Builder and "your turn"
// menus. Our own drawings of the screen, no ServiceNow logos or screenshots. Each piece with an
// id can be moved by the scenes (scenes.js); data-x / data-y / data-s / data-r / data-o say where it rests.
// The look is in played-film.css (every class starts with film-, so nothing clashes with the site).

import { findOnPage, whenClicked, valueOf, setText, setTheLooks } from '../../../../shared/browser-words.js';
import { setSeeThrough, keepOutOfSight } from '../../../../shared/screen-words.js';

/** Drawn over the world, inside the film's drawing (it does not move with the camera). */
export const DRAWN_OVER_THE_WORLD = `
            <g id="b6-years" data-x="480" data-y="70" data-o="0"><rect x="-130" y="-24" width="260" height="48" rx="24" fill="#0f172a" stroke="#34407a"/><text id="b6-years-text" x="0" y="8" font-size="20" font-weight="800" fill="#fde047" text-anchor="middle">1 upgrade a year</text></g>
            <g id="b9-count" data-x="480" data-y="64" data-o="0"><rect x="-150" y="-30" width="300" height="60" rx="30" fill="#0f172a" stroke="#34407a"/><text id="b9-count-text" x="0" y="11" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">1 script</text></g>
            <g id="b9-weeks" data-x="820" data-y="120" data-o="0" data-s="0"><rect x="-70" y="-60" width="140" height="120" rx="14" fill="#f8fafc"/><rect x="-70" y="-60" width="140" height="34" rx="14" fill="#ef4444"/><rect x="-70" y="-38" width="140" height="12" fill="#ef4444"/><text x="0" y="-36" font-size="14" font-weight="800" fill="#fff" text-anchor="middle">TESTING</text><text id="b9-week" x="0" y="30" font-size="30" font-weight="900" fill="#0b1022" text-anchor="middle">Week 1</text></g>
            <g id="b11-count" data-x="480" data-y="64" data-o="0"><rect x="-120" y="-30" width="240" height="60" rx="30" fill="#0f172a" stroke="#34407a"/><text id="b11-count-text" x="0" y="11" font-size="28" font-weight="900" fill="#fff" text-anchor="middle">1 script</text></g>
            <g id="split" data-o="0">
              <rect x="0" y="0" width="960" height="540" fill="#070a18"/>
              <line x1="480" y1="40" x2="480" y2="500" stroke="#34407a" stroke-width="2"/>
              <text x="240" y="62" font-size="18" font-weight="800" fill="#f59e0b" text-anchor="middle">Your edited copy</text>
              <text x="720" y="62" font-size="18" font-weight="800" fill="#7cc4ff" text-anchor="middle">ServiceNow’s new copy</text>
              <g font-family="ui-monospace, Consolas, monospace" font-size="20" fill="#cbd5e1">
                <rect id="diff-0" x="36" y="156" width="410" height="34" rx="6" fill="#f59e0b" opacity="0"/><rect id="diff-1" x="514" y="156" width="410" height="34" rx="6" fill="#22c55e" opacity="0"/>
                <rect id="diff-2" x="514" y="236" width="410" height="34" rx="6" fill="#22c55e" opacity="0"/>
                <text x="54" y="140">if (urgent) {</text><text x="54" y="180">  notify('Ravi');</text><text x="54" y="220">  saveRecord();</text><text x="54" y="260">}</text>
                <text x="532" y="140">if (urgent) {</text><text x="532" y="180">  notify(team);</text><text x="532" y="220">  saveRecord();</text><text x="532" y="260">  logSafely(); // new fix</text><text x="532" y="300">}</text>
              </g>
              <g id="keep" data-x="480" data-y="380" data-o="0" data-s="0"><rect x="-210" y="-30" width="420" height="60" rx="30" fill="#0f172a" stroke="#22c55e" stroke-width="2"/><text x="0" y="8" font-size="20" font-weight="800" fill="#22c55e" text-anchor="middle">keep this?  keep that?  by hand</text></g>
              <g id="mag" data-x="140" data-y="160"><circle r="40" fill="rgba(124,196,255,.15)" stroke="#e2e8f0" stroke-width="6"/><rect x="28" y="22" width="40" height="11" rx="5" fill="#e2e8f0" transform="rotate(40 28 22)"/></g>
            </g>
            <g id="quote" data-x="480" data-y="96" data-o="0" data-s=".9"><rect x="-300" y="-40" width="600" height="80" rx="16" fill="#0f172a" stroke="#34407a"/><text x="0" y="-4" font-size="17" font-weight="700" fill="#e8eaf6" text-anchor="middle">“Low and no-code approaches to logic are easier</text><text x="0" y="20" font-size="17" font-weight="700" fill="#e8eaf6" text-anchor="middle">to debug and upgrade” — ServiceNow docs</text></g>
            <rect id="flash" width="960" height="540" fill="#fff" data-o="0"/>`;

/** Page pieces laid over the drawing: the editor, the screen, the "now the real screen" chip. */
export const SCREEN_PIECES = `
        <div class="film-editor" id="editor" data-o="0">
          <div class="film-chrome"><i></i><i></i><i></i><div class="film-url">https://<b>google.service-now.com</b>/sys_script.do</div></div>
          <div class="film-ed-head"><div class="film-ed-look" id="ed-look-0" style="background:#1f2937" data-o="0"></div><div class="film-ed-look" id="ed-look-1" style="background:#0f766e" data-o="0"></div><div class="film-ed-look" id="ed-look-2" style="background:#4338ca" data-o="0"></div>
            <span class="film-ed-title">Business Rule · <b>Assign hardware</b></span><span class="film-ed-save">Update</span></div>
          <div class="film-ed-body"><div class="film-ed-nav" id="ed-nav"><i></i><i></i><i></i><i></i><i></i></div>
            <div class="film-ed-code"><div class="film-ed-tab">Advanced · Script</div>
              <pre><span class="film-ed-n">1</span><span id="ed-l0"></span>
<span class="film-ed-n">2</span><span id="ed-l1"></span>
<span class="film-ed-n">3</span><span id="ed-l2"></span>
<span class="film-ed-n">4</span><span id="ed-l3"></span>
<span class="film-ed-n">5</span><span id="ed-l4"></span>
<span class="film-ed-n">6</span><span id="ed-l5"></span><span class="film-ed-caret">▍</span></pre>
              <div class="film-ed-why" id="ed-why" data-s="0" data-o="0">wait… why not?</div>
            </div></div>
          <div class="film-ed-stamp" id="ed-stamp-0" data-s="2" data-o="0" data-r="-8">XANADU</div>
          <div class="film-ed-stamp" id="ed-stamp-1" data-s="2" data-o="0" data-r="6">YOKOHAMA</div>
          <div class="film-ed-stamp" id="ed-stamp-2" data-s="2" data-o="0" data-r="-5">ZURICH</div>
          <div class="film-ed-strip" id="ed-strip" data-o="0"><span>new version</span><span>new version</span><span>new version</span></div>
        </div>
        <div class="film-scrim" id="scrim" data-o="0"></div>
        <div class="film-browser" id="browser" data-o="0">
          <div class="film-chrome"><i></i><i></i><i></i><div class="film-url">https://<b>google.service-now.com</b>/incident.do</div></div>
          <div class="film-page">
            <div class="film-panel" id="bf-form">
              <h4>Incident <small>INC0010042</small></h4>
              <div class="film-row"><label>Short description</label><div class="film-val">Laptop screen is broken</div></div>
              <div class="film-row" id="bf-cat-row"><label>Category</label><div class="film-val">Hardware</div></div>
              <div class="film-row"><label>Urgency</label><div class="film-val">2 - Medium</div></div>
              <div class="film-row"><label>Assignment group</label><div class="film-val" style="color:#9aa0b4; position:relative">(empty)<b id="bf-ag-set" data-o="0" style="position:absolute; inset:0; padding:0 8px; display:flex; align-items:center; background:#dcfce7; color:#15803d; border-radius:5px">Hardware</b></div></div>
              <div class="film-ring" id="ring-ticket" data-o="0" style="inset:4px"></div>
              <div class="film-ring" id="ring-fields" data-o="0" style="left:6px; right:6px; top:36px; bottom:6px"></div>
              <div class="film-ring" id="ring-cat" data-o="0" style="left:6px; right:6px; top:72px; height:34px"></div>
              <span class="film-tag" id="tag-ticket" data-o="0" style="position:absolute; right:110px; top:13px">← a ticket</span>
            </div>
            <div class="film-panel film-demo" id="bf-rule" data-x="40" data-o="0">
              <h4>Business Rule <small>Assign hardware</small></h4>
              <span class="film-label">WHEN TO RUN</span><span class="film-tick"><i>✓</i> Insert (a new incident)</span>
              <span class="film-label">FILTER CONDITIONS · THE CONDITION BUILDER</span>
              <div class="film-menus" id="bf-menus"><div class="film-menu"><i class="film-ring" id="ring-m0" data-o="0" style="inset:-6px"></i><span class="film-ph">-- field --</span><b id="m-0" data-o="0">Category</b></div><div class="film-menu" style="min-width:90px"><i class="film-ring" id="ring-m1" data-o="0" style="inset:-6px"></i><span class="film-ph">-- check --</span><b id="m-1" data-o="0">is</b></div><div class="film-menu"><i class="film-ring" id="ring-m2" data-o="0" style="inset:-6px"></i><span class="film-ph">-- value --</span><b id="m-2" data-o="0">Hardware</b></div></div>
              <span class="film-label">ACTIONS · SET FIELD VALUES</span>
              <div class="film-menus"><div class="film-menu"><span class="film-ph">-- field --</span><b id="m-3" data-o="0">Assignment group</b></div><div class="film-menu" style="min-width:60px">To</div><div class="film-menu"><span class="film-ph">-- value --</span><b id="m-4" data-o="0">Hardware</b></div></div>
              <div class="film-nocode" id="nocode" data-s="0" data-o="0">✓ No code at all</div>
            </div>
            <div class="film-panel film-turn film-turn-panel" id="turn" data-o="0" style="position:absolute; left:332px; top:50px; width:472px">
              <h4>Your turn <small>new Hardware incidents → Hardware team</small></h4>
              <span class="film-label">FILTER CONDITIONS</span>
              <div class="film-menus"><select id="t-0"><option>-- field --</option><option>Category</option><option>Urgency</option><option>Caller</option></select>
                <select id="t-1" style="min-width:90px"><option>-- check --</option><option>is</option><option>is not</option><option>contains</option></select>
                <select id="t-2"><option>-- value --</option><option>Software</option><option>Hardware</option><option>Network</option></select></div>
              <span class="film-label">ACTIONS · SET FIELD VALUES</span>
              <div class="film-menus"><select id="t-3"><option>-- field --</option><option>Assignment group</option><option>Priority</option><option>State</option></select>
                <div class="film-menu" style="min-width:60px">To</div>
                <select id="t-4"><option>-- value --</option><option>Software</option><option>Hardware</option><option>Network</option></select></div>
              <button id="t-check">Check my rule</button><div class="film-answer" id="t-answer"></div>
            </div>
          </div>
          <div class="film-cursor" id="cur" data-x="760" data-y="420"></div>
          <div class="film-ripple" id="rip" data-o="0" data-s=".3"></div>
        </div>

<div class="film-real-chip" id="real-chip" data-o="0">Now the real ServiceNow screen</div>`;

const ANSWERS = {
  right: { en: '✓ Saved. Every new Hardware incident now goes to the Hardware team. No code.', te: '✓ Save ayyindi. Prathi kotha Hardware incident ippudu Hardware team ki veltundi. Code ledu.' },
  missing: { en: 'Fill in both parts first: the condition, and then the action.', te: 'Mundu rendu parts fill cheyyandi: condition, tarvata action.' },
  wrongAction: { en: 'The condition is right. Now, which field says which team works on the incident?', te: 'Condition correct. Ippudu, incident meeda ye team pani chestundo ye field cheptundi?' },
  wrong: { en: (picked) => `Not quite: “${picked}” would catch the wrong incidents. Which field says what kind of problem it is?`, te: (picked) => `Inka kaadu: “${picked}” thappu incidents ni pattukuntundi. Problem ye type o ye field cheptundi?` },
};

/** The "your turn" menus at the end (the condition, then the action): check the learner's rule when they press the button. Gives back a function that stops it. */
export function startYourTurn(stage, language) {
  const button = findOnPage('#t-check', stage);
  const answer = findOnPage('#t-answer', stage);
  const groupIsSet = findOnPage('#bf-ag-set', stage);
  return whenClicked(button, () => {
    const picked = [0, 1, 2, 3, 4].map((i) => valueOf(findOnPage('#t-' + i, stage)));
    const conditionIsRight = picked.slice(0, 3).join('|') === 'Category|is|Hardware';
    const right = conditionIsRight && picked.slice(3).join('|') === 'Assignment group|Hardware';
    const missing = picked.some((choice) => choice.startsWith('--'));
    setTheLooks(answer, 'film-answer ' + (right ? 'film-good' : 'film-bad'));
    setSeeThrough(groupIsSet, right ? 1 : 0);
    keepOutOfSight(groupIsSet, !right);
    if (right) setText(answer, ANSWERS.right[language]);
    else if (missing) setText(answer, ANSWERS.missing[language]);
    else if (conditionIsRight) setText(answer, ANSWERS.wrongAction[language]);
    else setText(answer, ANSWERS.wrong[language](picked.slice(0, 3).join(' ')));
  });
}
