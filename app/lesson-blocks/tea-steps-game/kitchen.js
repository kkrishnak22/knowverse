// The tea game's kitchen (app/lesson-blocks/tea-steps-game/tea-steps-game.js): the steps, the levels, what each step does to the kettle
// and the cup, and the drawing. The kitchen robot does each step exactly as written: it boils an
// empty kettle or pours cold water without complaining.

export const TEA_STEPS = {
  fill: { label: 'Fill the kettle with water', tip: 'Puts cold water in the kettle' },
  boil: { label: 'Boil the kettle', tip: 'Heats whatever is in the kettle' },
  leaves: { label: 'Put tea leaves in the cup', tip: 'Drops tea leaves into the cup' },
  pour: { label: 'Pour the kettle into the cup', tip: 'Pours whatever is in the kettle into the cup' },
  sugar: { label: 'Add sugar to the cup', tip: 'Drops a spoon of sugar into the cup' },
  stir: { label: 'Stir the cup', tip: 'Stirs whatever is in the cup right now' },
};

/** Each level starts with its steps in the wrong order. */
export const TEA_LEVELS = [
  { title: 'Make a cup of tea', start: ['pour', 'boil', 'leaves', 'fill'] },
  { title: 'Make sweet tea', start: ['stir', 'pour', 'sugar', 'boil', 'leaves', 'fill'] },
];

/** An empty kettle and an empty cup. */
export const anEmptyKitchen = () => ({ kettle: { water: false, hot: false }, cup: { water: null, leaves: false, sugar: false, mixed: false } });

/**
 * Do one step exactly as written (it changes the kitchen). Gives back { text, odd }: a sentence
 * saying what happened, and odd when the robot did something silly because of the order.
 */
export function doTheTeaStep(kitchen, step) {
  const { kettle, cup } = kitchen;
  switch (step) {
    case 'fill':
      kitchen.kettle = { water: true, hot: false };
      return { text: 'Cold water goes into the kettle.' };
    case 'boil':
      if (!kettle.water) return { text: 'The kettle is <b>empty</b>, so nothing gets hot. The robot does not stop to ask why.', odd: true };
      kettle.hot = true;
      return { text: 'The water in the kettle is now hot.' };
    case 'leaves':
      cup.leaves = true;
      return { text: 'Tea leaves go into the cup.' };
    case 'pour':
      if (!kettle.water) return { text: '<b>Nothing comes out.</b> The kettle is empty. The robot tips it anyway.', odd: true };
      cup.water = kettle.hot ? 'hot' : 'cold';
      kettle.water = false;
      return cup.water === 'hot' ? { text: 'Hot water goes into the cup.' } : { text: '<b>Cold</b> water goes into the cup. The robot was never told to boil it first.', odd: true };
    case 'sugar':
      cup.sugar = true;
      cup.mixed = false;
      return { text: 'Sugar drops to the bottom of the cup.' };
    default: // stir
      if (!cup.water) return { text: 'The robot stirs a cup with <b>no water</b> in it.', odd: true };
      if (!cup.sugar) return { text: 'The robot stirs, but there is <b>no sugar</b> in the cup yet.', odd: true };
      cup.mixed = true;
      return { text: 'The sugar mixes into the tea.' };
  }
}

/** Look at the cup when the program ends: { win, text }. */
export function lookAtTheCup(kitchen, level) {
  const { cup } = kitchen;
  const shouldBeSweet = TEA_LEVELS[level].start.includes('sugar');
  if (!cup.water) return { win: false, text: '<b>The cup has no water in it.</b> The kettle was poured before it was filled.' };
  if (cup.water === 'cold') return { win: false, text: '<b>Cold water and tea leaves. That is not tea.</b> The water was poured before it was boiled.' };
  if (shouldBeSweet && !cup.mixed) return { win: false, text: '<b>The sugar is sitting at the bottom.</b> The cup was stirred before the sugar went in.' };
  return { win: true, text: '<b>A perfect cup of tea!</b> Same steps as before. Only the order changed.' };
}

/**
 * The kitchen, drawn in SVG (the browser's language for drawings). The tea game shows what is in
 * the kettle and the cup with details on the drawing (data-kwater, data-cwater …) that app/learn/learn.css styles.
 */
export const KITCHEN_DRAWING = `
<svg viewBox="0 0 520 300" role="img" aria-label="A kettle on a stove and a cup on a table">
  <defs>
    <clipPath id="kv-tea-kettle"><rect x="84" y="150" width="92" height="68" rx="12"/></clipPath>
    <clipPath id="kv-tea-cup"><path d="M338 150h84l-8 82a8 8 0 0 1-8 7h-52a8 8 0 0 1-8-7z"/></clipPath>
  </defs>
  <rect x="20" y="244" width="480" height="10" rx="5" fill="#1c2236"/>
  <g class="t-stove"><rect x="62" y="226" width="136" height="18" rx="6" fill="#232a40"/><rect x="74" y="231" width="112" height="4" rx="2" class="t-ring"/></g>
  <g class="t-flames"><path d="M100 226c-6-10 4-12 2-22 9 6 10 14 6 22zM130 226c-8-12 5-15 2-28 12 8 13 18 7 28zM160 226c-6-10 4-12 2-22 9 6 10 14 6 22z" fill="#fb923c"/></g>
  <g class="t-kettle">
    <path d="M108 138c0-26 44-26 44 0" fill="none" stroke="#8b93a7" stroke-width="7" stroke-linecap="round"/>
    <path d="M176 168l34-16 4 9-38 26z" fill="#aab3c9"/>
    <rect x="80" y="146" width="100" height="76" rx="16" fill="#aab3c9"/>
    <g clip-path="url(#kv-tea-kettle)"><rect x="84" y="150" width="92" height="68" fill="#0b0e17"/><rect class="t-kwater" x="84" y="218" width="92" height="52"/></g>
    <rect x="118" y="136" width="24" height="12" rx="5" fill="#8b93a7"/>
    <g class="t-ksteam"><path d="M214 140c-8-10 8-14 0-26M226 144c-8-10 8-14 0-26" fill="none" stroke="#e7eaf3" stroke-width="3" stroke-linecap="round"/></g>
  </g>
  <path class="t-stream" d="M336 96q28 6 44 60" fill="none" stroke-width="7" stroke-linecap="round"/>
  <g class="t-cup">
    <g clip-path="url(#kv-tea-cup)">
      <rect x="336" y="148" width="90" height="94" fill="#0b0e17"/>
      <rect class="t-cwater" x="336" y="242" width="90" height="74"/>
      <g class="t-sugar"><path d="M352 239q28-22 56 0z" fill="#f8fafc"/></g>
      <g class="t-leaves" fill="#3f6212"><ellipse cx="358" cy="232" rx="7" ry="3" transform="rotate(-20 358 232)"/><ellipse cx="376" cy="235" rx="7" ry="3" transform="rotate(15 376 235)"/><ellipse cx="394" cy="231" rx="7" ry="3" transform="rotate(-10 394 231)"/><ellipse cx="406" cy="236" rx="6" ry="3" transform="rotate(25 406 236)"/><ellipse cx="368" cy="226" rx="6" ry="3" transform="rotate(40 368 226)"/></g>
    </g>
    <path d="M338 150h84l-8 82a8 8 0 0 1-8 7h-52a8 8 0 0 1-8-7z" fill="none" stroke="#e7eaf3" stroke-width="4" stroke-linejoin="round"/>
    <path d="M421 168c26-4 26 40-4 38" fill="none" stroke="#e7eaf3" stroke-width="4" stroke-linecap="round"/>
    <g class="t-spoon"><rect x="377" y="96" width="5" height="120" rx="2.5" fill="#cbd5e1"/></g>
    <g class="t-csteam"><path d="M362 138c-8-10 8-14 0-26M380 134c-8-10 8-14 0-26M398 138c-8-10 8-14 0-26" fill="none" stroke="#e7eaf3" stroke-width="3" stroke-linecap="round"/></g>
  </g>
  <g class="t-drop t-drop-leaves" fill="#4d7c0f"><ellipse cx="372" cy="80" rx="7" ry="3"/><ellipse cx="388" cy="70" rx="7" ry="3"/><ellipse cx="380" cy="92" rx="6" ry="3"/></g>
  <g class="t-drop t-drop-sugar" fill="#f8fafc"><rect x="372" y="76" width="7" height="7" rx="1.5"/><rect x="384" y="68" width="7" height="7" rx="1.5"/><rect x="378" y="88" width="7" height="7" rx="1.5"/></g>
  <g class="t-tap"><rect x="122" y="40" width="16" height="50" rx="4" fill="#8b93a7"/><rect class="t-tapwater" x="127" y="90" width="6" height="52" rx="3" fill="#38bdf8"/></g>
  <text x="130" y="276" class="t-cap">KETTLE</text><text x="380" y="276" class="t-cap">CUP</text>
</svg>`;
