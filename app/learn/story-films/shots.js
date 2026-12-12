// What happens in each shot of the "Instructions" story. The shot list (framing, which beat, why
// the camera moves) is in ./film-scripts.js; here is the acting: Mars from space, down through the
// clouds to the base, into the hangar where the rover sleeps, the astronaut knocks and kicks and
// shrugs, prints three command cards, feeds them in, and the rover wakes and drives out to the flag.
//
//   const shots = makeTheShots(film)   await shots[shot.id](shot)
// `film` is { castNow, moves, camera, screen, tween, wait, sayTheBig, commands, handle, fadeTheVeil }.

import { ease } from './film-scripts.js';
import { PLACES } from './film-set/set.js';
import { standStill, setTheRoverEyes } from './film-set/cast-pieces.js';
import { WHERE, SUN_OVER_THE_CRATER, SUN_SEEN_FROM_SPACE, lightTheFilmFrom } from './cast.js';

const CLOUD_GLOW = '#f4b79c';
const slowingDown = (share) => 1 - (1 - share) ** 2;
const steady = (share) => share;
/** Fast up, a long hang in the air, then down: the rover's joyful jump. */
const slowMotionHop = (share) => (share < 0.5 ? 0.5 * Math.pow(share * 2, 0.45) : 0.5 + 0.5 * Math.pow((share - 0.5) * 2, 2.2));

/** Mars from space, down through the clouds, into the hangar. */
function arrivingShots({ castNow, camera, wait, handle, fadeTheVeil }) {
  const hangar = () => castNow().set.hangar;
  return {
    async space(shot) {
      const { set } = castNow();
      set.space.visible = true;
      set.sky.uniforms.space.value = 1;
      set.ground.visible = false;
      lightTheFilmFrom(handle, SUN_SEEN_FROM_SPACE);
      camera.setTheDrift(1);
      await Promise.all([camera.move(shot.to, 3600, slowingDown), wait(3150).then(() => fadeTheVeil(1, 450, CLOUD_GLOW))]); // into the glow of the air
    },
    async descend(shot) {
      const { set } = castNow();
      set.space.visible = false;
      set.sky.uniforms.space.value = 0;
      set.ground.visible = true;
      lightTheFilmFrom(handle, SUN_OVER_THE_CRATER);
      set.clouds.visible = true;
      hangar().front.visible = true;
      await Promise.all([fadeTheVeil(0, 900, CLOUD_GLOW), camera.move(shot.to, 4200, ease.out)]);
      set.clouds.visible = false;
    },
    async hangar() {
      hangar().front.visible = false;
      await wait(2600);
    },
    snooze: (shot) => camera.move(shot.to, 3400, steady),
  };
}

/** The astronaut comes in and tries to wake the rover: knock, kick, shrug. */
function tryingToWakeItShots({ castNow, moves, tween, wait }) {
  const { bend, walk, hop, onTheGround, turnTowards } = moves;
  return {
    async door() {
      const { astronaut, set } = castNow();
      astronaut.visible = true;
      astronaut.position.set(...onTheGround(...WHERE.outsideTheDoor));
      set.hangar.sideGlow.visible = true;
      await Promise.all([bend(set.hangar.sideDoor, 'y', 1.75, 650, ease.out), tween(650, (share) => (set.hangar.sideLight.intensity = 26 * share))]);
      await walk(WHERE.justInside, 1700);
    },
    async knock() {
      const { astronaut, astronautRig, rig } = castNow();
      astronaut.position.set(...onTheGround(...WHERE.knockingSpot));
      astronaut.rotation.y = turnTowards(astronaut, -6.0, 0.05);
      const arm = astronautRig.arms[1];
      await Promise.all([bend(arm.shoulder, 'x', -2.0, 300, ease.out), bend(arm.elbow, 'x', -1.1, 300)]);
      for (let knock = 0; knock < 3; knock++) {
        await bend(arm.elbow, 'x', -0.55, 110);
        rig.head.rotation.x = 0.06;
        await bend(arm.elbow, 'x', -1.1, 140);
        rig.head.rotation.x = 0;
      }
      await Promise.all([moves.snoreAs(1.6, 400), bend(arm.shoulder, 'x', 0, 400), bend(arm.elbow, 'x', -0.25, 400)]); // it snores louder
    },
    async kick() {
      const { astronaut, astronautRig } = castNow();
      await walk(WHERE.kickingSpot, 450);
      astronaut.rotation.y = turnTowards(astronaut, -6.14, 0.56);
      const [leftArm, rightArm] = astronautRig.arms;
      const leg = astronautRig.legs[1];
      await bend(leg, 'x', 0.5, 220); // wind up
      await bend(leg, 'x', -0.9, 160, ease.out); // kick!
      await Promise.all([bend(leg, 'x', -0.4, 200), bend(leftArm.shoulder, 'z', -1.2, 200), bend(rightArm.shoulder, 'z', 1.2, 200)]);
      for (let ow = 0; ow < 2; ow++) await hop(astronaut, 0.12, 260);
      await Promise.all([bend(leg, 'x', 0, 200), bend(leftArm.shoulder, 'z', -0.18, 200)]);
      astronaut.rotation.y = turnTowards(astronaut, -3.5, 1.2); // points at the door: "go!"
      await Promise.all([bend(rightArm.shoulder, 'x', -1.55, 260, ease.out), bend(rightArm.shoulder, 'z', 0.2, 260), bend(rightArm.elbow, 'x', 0, 260)]);
      await wait(500);
    },
    async shrug() {
      const { astronaut, astronautRig } = castNow();
      standStill(astronautRig);
      astronaut.rotation.y = turnTowards(astronaut, -5.0, 3.1); // to us: "what now?"
      const [right, left] = astronautRig.arms;
      await Promise.all([
        bend(right.shoulder, 'z', -0.85, 280, ease.out), bend(left.shoulder, 'z', 0.85, 280, ease.out),
        bend(right.elbow, 'x', -1.5, 280), bend(left.elbow, 'x', -1.5, 280),
        bend(astronautRig.head, 'z', 0.22, 280), tween(280, (share) => (astronautRig.hips.position.y = 0.44 - 0.03 * share)),
      ]);
      await wait(700);
      await Promise.all([bend(right.shoulder, 'z', -0.18, 300), bend(left.shoulder, 'z', 0.18, 300), bend(right.elbow, 'x', -0.25, 300), bend(left.elbow, 'x', -0.25, 300), bend(astronautRig.head, 'z', 0, 300)]);
    },
  };
}

/** The astronaut prints three command cards and feeds them into the rover. */
function cardShots({ castNow, moves, tween, wait, screen, sayTheBig, commands }) {
  const { bend, walk, onTheGround, turnTowards, holdTheCards } = moves;
  return {
    async printer() {
      const { astronaut, astronautRig, set } = castNow();
      await walk(WHERE.atThePrinter, 1350);
      await moves.turn(astronaut, Math.PI - 0.35, 250);
      const arm = astronautRig.arms[1];
      await bend(arm.shoulder, 'x', -1.4, 220, ease.out);
      set.printer.button.position.z = 0.2; // click
      set.printer.screenMat.map = set.printer.screenTex[1];
      set.printer.light.intensity = 0.6;
      await wait(160);
      set.printer.button.position.z = 0.22;
      await bend(arm.shoulder, 'x', 0, 260);
    },
    async print() {
      const { cards, set } = castNow();
      const [slotX, slotY, slotZ] = set.printer.slot;
      for (const [number, card] of cards.entries()) {
        if (!number) screen.shout(sayTheBig(2), 'hot');
        card.visible = true;
        card.rotation.set(-0.25, 0, 0);
        await tween(700, (share) => {
          card.position.set(slotX + (number - 1) * 0.04, slotY - 0.04 - share * 0.02 + number * 0.012, slotZ + share * 0.22);
          card.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * share));
        }, ease.out);
        const startX = card.position.x; // slides aside for the next: three cards in a row, away from the astronaut
        await tween(300, (share) => (card.position.x = startX + (-(2 - number) * 0.42 - (number - 1) * 0.04) * share), ease.out);
      }
      await wait(500);
    },
    async cardhold() {
      const { astronaut, astronautRig } = castNow();
      astronaut.rotation.y = turnTowards(astronaut, -8.1, 0.4);
      astronautRig.arms.forEach((arm) => ((arm.shoulder.rotation.x = -1.1), (arm.elbow.rotation.x = -0.6)));
      holdTheCards();
      await tween(400, (share) => holdTheCards(Math.sin(Math.PI * share) * 0.06));
      await wait(1800);
    },
    async slot() {
      const { astronaut, astronautRig, cards, rig, rover } = castNow();
      astronaut.position.set(...onTheGround(...WHERE.byTheSlot));
      astronaut.rotation.y = Math.PI / 2 - 0.2; // towards the slot
      holdTheCards();
      screen.showTheProgram();
      const slot = [rover.position.x - 0.72, 0.66, rover.position.z];
      for (const [number, card] of cards.entries()) {
        const [from, turnedFrom] = [card.position.clone(), card.rotation.clone()];
        await tween(520, (share) => {
          card.position.set(from.x + (slot[0] - from.x) * share, from.y + (slot[1] - from.y) * share + Math.sin(Math.PI * share) * 0.12, from.z + (slot[2] - from.z) * share);
          card.rotation.set(turnedFrom.x + (-Math.PI / 2 - turnedFrom.x) * share, turnedFrom.y + (Math.PI / 2 - turnedFrom.y) * share, turnedFrom.z * (1 - share));
          card.scale.setScalar(1 - 0.35 * share);
        }, ease.inOut);
        card.visible = false;
        rig.slotLights[number].material.emissiveIntensity = 2.2; // it takes the card in
        rig.slotMat.emissiveIntensity = 2.2;
        screen.addAProgramLine(commands[number]);
        await tween(200, (share) => (rig.slotMat.emissiveIntensity = 2.2 - 2 * share));
      }
      astronautRig.arms.forEach((arm) => ((arm.shoulder.rotation.x = 0), (arm.elbow.rotation.x = -0.25)));
      await wait(250);
    },
  };
}

/** The rover wakes, the big door opens, it drives out and up to the flag, and everyone cheers. */
function wideAwakeShots({ castNow, moves, camera, tween, wait, screen, commands }) {
  const { bend, hop, onTheGround } = moves;
  async function runTheCommand(number) {
    screen.lightTheProgramLine(number);
    screen.shout(commands[number], 'code');
    await wait(200);
  }
  return {
    async wake(shot) {
      const { rover, rig, astronaut } = castNow();
      astronaut.visible = false; // stepped back, out of the hero shot
      const eyesOpenAndJump = async () => {
        await wait(350);
        await tween(500, (share) => (setTheRoverEyes(rig, 0.15 + 0.85 * share), (rig.eyeMat.emissiveIntensity = 0.15 + 1.6 * share)), ease.outBack);
        await Promise.all([
          tween(1500, (share) => ((rig.beaconMat.emissiveIntensity = 0.3 + Math.sin(Math.PI * share) * 4), (rig.beaconLight.intensity = Math.sin(Math.PI * share) * 2.5 + 0.4 * share)), steady),
          hop(rover, 0.22, 1500, 0, slowMotionHop),
        ]);
        await tween(500, (share) => (rig.head.rotation.y = Math.sin(share * Math.PI * 2) * 0.3));
      };
      await Promise.all([camera.move(shot.to, 2900, steady), moves.snoreAs(0, 400), eyesOpenAndJump()]);
    },
    async dooropen() {
      const { rover, astronaut, astronautRig, set } = castNow();
      rover.add(astronaut); // climbed on the back: rides along, arms out for balance
      astronaut.visible = true;
      astronaut.position.set(-0.32, 0.86, 0);
      astronaut.rotation.y = Math.PI / 2;
      standStill(astronautRig);
      astronautRig.arms[0].shoulder.rotation.z = -1.1;
      astronautRig.arms[1].shoulder.rotation.z = 1.1;
      set.hangar.bigGlow.visible = true;
      await wait(300);
      await tween(2300, (share) => {
        set.hangar.bigDoor.position.y = 2.25 * share;
        set.hangar.bigDoor.scale.y = 1 - 0.85 * share;
        set.hangar.doorLight.intensity = 70 * share;
      }, ease.inOut);
      await wait(500);
    },
    async out() {
      castNow().set.hangar.front.visible = true;
      screen.showTheProgram();
      await runTheCommand(0);
      await moves.drive(PLACES.park, PLACES.turn, 4000, 0);
    },
    async arch(shot) {
      await runTheCommand(1);
      await Promise.all([camera.move(shot.to, 2400, ease.inOut), moves.turn(castNow().rover, Math.PI / 2, 1300, ease.inOut)]);
    },
    async climb() {
      await runTheCommand(2);
      await moves.drive(PLACES.turn, PLACES.rim, 4200, 2);
      screen.allProgramLinesDone();
    },
    async cheer() {
      const { rover, astronaut, astronautRig, rig, set } = castNow();
      set.root.attach(astronaut); // jumps down by the flag; both turn to us and celebrate
      const from = astronaut.position.clone();
      const [toX, toY, toZ] = onTheGround(...WHERE.landingAtTheFlag);
      const ripples = moves.rippleTheFlag(3600);
      await tween(450, (share) => astronaut.position.set(from.x + (toX - from.x) * share, from.y + (toY - from.y) * share + Math.sin(Math.PI * share) * 0.6, from.z + (toZ - from.z) * share), steady);
      moves.faceTowards(astronaut, 3.9, -5.6);
      const roverIsHappy = (async () => {
        await moves.turn(rover, Math.PI * 1.5 + 0.2, 750, ease.outBack); // spins round to face us
        await hop(rover, 0.16, 360, rover.position.y);
        await hop(rover, 0.16, 360, rover.position.y);
        await tween(500, (share) => (rig.head.rotation.x = Math.sin(Math.PI * share) * 0.2));
      })();
      const astronautCheers = (async () => {
        await Promise.all([bend(astronautRig.arms[0].shoulder, 'z', -2.6, 280, ease.out), bend(astronautRig.arms[1].shoulder, 'z', 2.6, 280, ease.out)]);
        for (let jump = 0; jump < 3; jump++) await hop(astronaut, 0.22, 340, toY);
      })();
      await Promise.all([ripples, roverIsHappy, astronautCheers]);
    },
    rise: (shot) => Promise.all([camera.move(shot.to, 4600, ease.inOut), moves.rippleTheFlag(4600)]),
  };
}

export function makeTheShots(film) {
  return { ...arrivingShots(film), ...tryingToWakeItShots(film), ...cardShots(film), ...wideAwakeShots(film) };
}
