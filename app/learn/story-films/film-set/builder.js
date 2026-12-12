// What the "Instructions" film's set and cast are built with: shapes placed in groups, and paints.
// Every paint and picture made is kept in `ownPaints`, so the film can free them when it ends.
//
//   const build = makeAFilmBuilder(ownPaints, { roughness: 0.8 })
//   build.shape(parent, shape, paint, x, y, z, { turned, stretched, castsAShadow, takesShadows })
//   build.group(parent, x, y, z)   build.paint(colour, settings)   build.keep(paintOrPicture)

import * as THREE from '../../../../outside-libraries/three.js';

export function makeAFilmBuilder(ownPaints, { roughness = 0.5 } = {}) {
  const keep = (paintOrPicture) => (ownPaints.push(paintOrPicture), paintOrPicture);
  return {
    keep,
    /** A plain paint in a colour (shiny or matt by `roughness`), with any other settings. */
    paint: (colour, settings = {}) => keep(new THREE.MeshStandardMaterial({ color: colour, roughness, ...settings })),
    /** One shape in a group, placed, turned ([x, y, z]) and stretched ([x, y, z]) if asked. */
    shape(parent, shape, paint, x = 0, y = 0, z = 0, { turned = null, stretched = null, castsAShadow = true, takesShadows = true } = {}) {
      const piece = new THREE.Mesh(shape, paint);
      piece.position.set(x, y, z);
      if (turned) piece.rotation.set(...turned);
      if (stretched) piece.scale.set(...stretched);
      piece.castShadow = castsAShadow;
      piece.receiveShadow = takesShadows;
      parent.add(piece);
      return piece;
    },
    group(parent, x = 0, y = 0, z = 0) {
      const made = new THREE.Group();
      made.position.set(x, y, z);
      parent.add(made);
      return made;
    },
  };
}
