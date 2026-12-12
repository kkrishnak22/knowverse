// The NASA rover model (media/rover-3d-model/rover.glb), loaded and made ready to place: scaled so its longest
// side is `span` units, turned to face -Z, standing on y = 0, centred on x/z, casting shadows, and
// with its textures shrunk to `maxTexture` px in the background (it is never shown big enough to
// need its 2k ones, and small textures upload to the graphics card many times faster).
// Used by the rover game's scene and the journey map, so both show the same rover.

import * as THREE from '../../../outside-libraries/three.js';

/** @returns {Promise<THREE.Group>} the model, and the set of its textures in `model.userData.textures`. */
export async function loadRoverModel({ span = 0.96, maxTexture = 512 } = {}) {
  // The model is Draco-compressed: the decoder (outside-libraries/draco/, ~250 KB) loads only for it.
  const draco = new THREE.DRACOLoader().setDecoderPath(new URL('../../../outside-libraries/draco/', import.meta.url).href);
  const loader = new THREE.GLTFLoader().setDRACOLoader(draco);
  const gltf = await loader.loadAsync('./media/rover-3d-model/rover.glb').finally(() => draco.dispose());
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  model.scale.setScalar(span / (Math.max(size.x, size.z) || 1));
  model.rotation.y = Math.PI; // the model faces +Z; the game and the map drive it towards -Z
  model.updateMatrixWorld(true);
  const scaled = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  scaled.getCenter(center);
  model.position.set(-center.x, -scaled.min.y, -center.z);
  const textures = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    [o.material].flat().forEach((mat) => mat && Object.values(mat).forEach((v) => v?.isTexture && textures.add(v)));
  });
  await Promise.all([...textures].map(async (tex) => {
    const img = tex.image;
    const w = img?.width || 0;
    const h = img?.height || 0;
    if (Math.max(w, h) <= maxTexture || typeof createImageBitmap !== 'function') return;
    const k = maxTexture / Math.max(w, h);
    tex.image = await createImageBitmap(img, { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'high' });
    img.close?.();
  }));
  model.userData.textures = textures;
  return model;
}
