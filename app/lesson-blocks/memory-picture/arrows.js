// The glowing arrows of the memory picture (./memory-picture.js): one from each name tag to the value
// it names, and one from a tray's slot to a value inside it that has a block of its own. They bend
// up over the floor and follow the pieces as they move.
//
//   const arrows = makeTheArrows(scene)
//   arrows.replace(links, colourFor)   arrows.follow(values)   arrows.throwAway()
// A link is { kind: 'name', tag, to } (tag: the name tag's actor) or { kind: 'inside', from, slot, to };
// from and to are value ids, `values` the Map of value actors (./actors.js).

import * as THREE from '../../../outside-libraries/three.js';
import { spotOfAnItem } from './plan.js';

const UP = new THREE.Vector3(0, 1, 0);

function whereTheArrowStarts(link, values) {
  if (link.kind === 'name') {
    const tag = link.tag.piece;
    return tag.position.clone().add(new THREE.Vector3((tag.userData.width / 2) * tag.scale.x, 0.12, 0));
  }
  const tray = values.get(link.from)?.piece;
  return tray && tray.position.clone().add(new THREE.Vector3(spotOfAnItem(tray.userData.width, link.slot), 0.4, 0.3));
}

/** A name's arrow ends at the block's left side; an arrow from a slot comes down on the block's back. */
function whereTheArrowEnds(link, block) {
  if (link.kind === 'inside') return new THREE.Vector3(block.position.x, 0.6, block.position.z - 0.5 * block.scale.z);
  return block.position.clone().add(new THREE.Vector3(-(block.userData.width / 2) * block.scale.x - 0.12, 0.25, 0));
}

function bendTheArrow(arrow, values) {
  const target = values.get(arrow.link.to);
  const start = whereTheArrowStarts(arrow.link, values);
  if (!target || !start) return;
  const end = whereTheArrowEnds(arrow.link, target.piece);
  const top = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  top.y += 0.9 + start.distanceTo(end) * 0.12;
  const line = new THREE.QuadraticBezierCurve3(start, top, end);
  arrow.tube.geometry.dispose();
  arrow.tube.geometry = new THREE.TubeGeometry(line, 28, 0.035, 8, false);
  const howGrown = Math.min(arrow.link.kind === 'name' ? arrow.link.tag.size : 1, target.size);
  arrow.tube.visible = arrow.head.visible = howGrown > 0.3;
  arrow.head.position.copy(end);
  arrow.head.quaternion.setFromUnitVectors(UP, line.getTangent(1).normalize());
}

export function makeTheArrows(scene) {
  let arrows = [];
  const removeThemAll = () => {
    for (const { tube, head } of arrows) {
      scene.remove(tube, head);
      tube.geometry.dispose();
      head.geometry.dispose();
      tube.material.dispose();
    }
    arrows = [];
  };
  return {
    /** New arrows for these links, each in the colour of the value it points to. */
    replace(links, colourFor) {
      removeThemAll();
      arrows = links.map((link) => {
        const colour = new THREE.Color(colourFor(link.to));
        const glowingPaint = new THREE.MeshStandardMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.8, roughness: 0.3 });
        const tube = new THREE.Mesh(new THREE.BufferGeometry(), glowingPaint);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 14), glowingPaint);
        scene.add(tube, head);
        return { link, tube, head };
      });
    },
    follow(values) {
      for (const arrow of arrows) bendTheArrow(arrow, values);
    },
    throwAway: removeThemAll,
  };
}
