// Copies three.js's Draco decoder into outside-libraries/draco/ (run by npm run vendor:three).
// The NASA rover model (media/rover-3d-model/rover.glb) is Draco-compressed and cannot load without it.
import { copyFileSync, mkdirSync } from 'node:fs';

const from = 'node_modules/three/examples/jsm/libs/draco/gltf/';
mkdirSync('outside-libraries/draco', { recursive: true });
for (const f of ['draco_decoder.wasm', 'draco_wasm_wrapper.js']) copyFileSync(from + f, `outside-libraries/draco/${f}`);
console.log('outside-libraries/draco: decoder copied');
