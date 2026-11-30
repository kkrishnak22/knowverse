// Background thread that builds the Mars landscape (terrain.js) so opening the game never freezes
// the page: about 4 million noise samples per grid size. Messages: { n } in, terrainData(n) out.

import { terrainData } from './terrain.js';

self.onmessage = ({ data }) => {
  const t = terrainData(data.n);
  self.postMessage(t, [t.heights.buffer, t.normals.buffer, t.colors.buffer, t.stones.buffer]);
};
