// Keeps room for the box between the words over it and the words under it. On a wide screen the
// line over the box (the question, its answers, the paint swatches) and the rows under it (the
// count, an open hint, a part's note, the view bar) float in the box's space. They grow and
// shrink as the task goes on, so their heights are measured every time they change, and the box
// is given only the room left between them: it shrinks a little when a hint opens instead of
// disappearing under it. On a phone everything stacks, and the phone styles set their own room.

import { whenTheSizeChanges, sizeOf } from '../../shared/screen-words.js';
import { setLookSetting } from '../../shared/browser-words.js';

const GAP = 10; // pixels kept clear between the box and the words round it

/** Keep `stage` clear of `over` (top) and `under` (bottom), both inside `space`. Gives back a stop. */
export function keepRoomForTheBox({ space, stage, over, under }) {
  function measureTheRoom() {
    const roomAbove = over.offsetTop + sizeOf(over).height;
    const roomBelow = sizeOf(space).height - under.offsetTop;
    setLookSetting(stage, '--room-above', `${Math.max(0, roomAbove) + GAP}px`);
    setLookSetting(stage, '--room-below', `${Math.max(0, roomBelow) + GAP}px`);
  }
  const stops = [over, under, space].map((thing) => whenTheSizeChanges(thing, measureTheRoom));
  return { stop: () => stops.forEach((stop) => stop()) };
}
