// A film's captions, the way short videos show them: the sentence appears a few words at a time,
// the word being spoken grows and brightens, key words turn yellow, then the group leaves.

import { make, showInside } from '../../shared/page-pieces.js';
import { switchLook, playTheLookAgain, removeLook, findAllOnPage } from '../../shared/browser-words.js';

const plainWord = (word) => word.toLowerCase().replace(/[^a-z0-9]/g, '');

/** A beat's caption words in groups: at most 4 words, about 24 letters, ending at punctuation or a pause. */
export function captionGroupsOf(captionWords) {
  const groups = [];
  let group = [];
  captionWords.forEach((word, i) => {
    group.push(word);
    const next = captionWords[i + 1];
    const letters = group.reduce((count, w) => count + w.text.length + 1, 0);
    const endsHere = !next || group.length >= 4 || /[.,:;?!]$/.test(word.text) || letters > 24 || next.s - word.e > 0.45;
    if (endsHere) {
      groups.push(group);
      group = [];
    }
  });
  return groups;
}

export function makeTheCaptions(box, beats) {
  const groupsOfEachBeat = beats.map((beat) => captionGroupsOf(beat.captionWords));
  const isAKeyWord = (beat, word) => (beat.keys || []).some((key) => plainWord(key) === plainWord(word.text));
  let shownGroup = null;

  function showTheGroup(beat, group) {
    shownGroup = group;
    showInside(box, ...(group || []).map((word) => make('span', { class: isAKeyWord(beat, word) ? 'key' : '' }, word.text)));
    if (group) playTheLookAgain(box, 'enter');
    else removeLook(box, 'enter');
  }

  /** Show the captions for beat b at t seconds into it. */
  return function showTheCaptions(b, t) {
    const groups = groupsOfEachBeat[b];
    let group = null;
    for (const candidate of groups) if (candidate[0].s - 0.05 <= t) group = candidate;
    const last = groups[groups.length - 1];
    if (group === last && t > last[last.length - 1].e + 0.9) group = null;
    if (group !== shownGroup) showTheGroup(beats[b], group);
    if (!group) return;
    findAllOnPage('span', box).forEach((span, i) => {
      const word = group[i];
      const next = group[i + 1];
      switchLook(span, 'said', t >= word.s - 0.03);
      switchLook(span, 'now', t >= word.s - 0.03 && t < (next ? next.s - 0.03 : word.e + 0.35));
    });
  };
}
