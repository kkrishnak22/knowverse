// The memory picture's two platforms (NAMES on the left, OBJECTS IN MEMORY on the right), the words
// painted on the floor behind them, and where the camera aims. They grow and slide to fit whatever
// stands on them (sizes from platformsAround in ./plan.js).
//
//   const platforms = makeThePlatforms(scene)
//   platforms.fitAround(namePieces, valuePieces)   platforms.moveThisFrame(share) → still moving?
//   platforms.jumpToPlace()   platforms.aim → { x, z, span }   platforms.touchable   platforms.throwAway()

import { platformsAround } from './plan.js';
import { makeAPlatform, wordsOnTheFloor, throwAwayThePiece } from './pieces.js';

const STILL_ENOUGH = 0.002;

export function makeThePlatforms(scene) {
  const names = makeAPlatform('#151b2c');
  const values = makeAPlatform('#121827');
  names.userData.tip = 'Names: the words your code uses to find its values.';
  values.userData.tip = 'Memory: where Python keeps every value.';
  const namesWords = wordsOnTheFloor('NAMES', 54);
  const valuesWords = wordsOnTheFloor('OBJECTS IN MEMORY', 54);
  scene.add(names, values, namesWords, valuesWords);
  let goal = platformsAround([], []);
  const aim = { ...goal.aim };

  function moveThisFrame(share) {
    let moving = false;
    const glide = (thing, part, to) => {
      thing[part] += (to - thing[part]) * share;
      if (Math.abs(to - thing[part]) > STILL_ENOUGH) moving = true;
    };
    for (const part of ['x', 'z', 'span']) glide(aim, part, goal.aim[part]);
    for (const [platform, to] of [[names, goal.names], [values, goal.values]]) {
      glide(platform.position, 'x', to.x);
      glide(platform.position, 'z', to.z);
      glide(platform.scale, 'x', to.width);
      glide(platform.scale, 'z', to.depth);
    }
    namesWords.position.set(names.position.x, 0.06, goal.wordsZ);
    valuesWords.position.set(values.position.x, 0.06, goal.wordsZ);
    return moving;
  }

  moveThisFrame(1);
  return {
    aim,
    touchable: [names, values],
    fitAround(namePieces, valuePieces) {
      goal = platformsAround(namePieces, valuePieces);
    },
    moveThisFrame,
    jumpToPlace: () => moveThisFrame(1),
    throwAway() {
      for (const piece of [names, values, namesWords, valuesWords]) {
        scene.remove(piece);
        throwAwayThePiece(piece);
      }
    },
  };
}
