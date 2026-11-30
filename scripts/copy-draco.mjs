// Copies three.js's Draco decoder into vendor/draco/ (run by npm run vendor:three).
// The NASA rover model (assets/rover.glb) is Draco-compressed and cannot load without it.
import { copyFileSync, mkdirSync } from 'node:fs';

const from = 'node_modules/three/examples/jsm/libs/draco/gltf/';
mkdirSync('vendor/draco', { recursive: true });
for (const f of ['draco_decoder.wasm', 'draco_wasm_wrapper.js']) copyFileSync(from + f, `vendor/draco/${f}`);
console.log('vendor/draco: decoder copied');
