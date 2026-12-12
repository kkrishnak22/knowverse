// Background thread that builds the Mars landscape (./mars-landscape-heights.js) so opening the game never freezes
// the page: about 4 million noise samples per grid size. Messages: { n } in, terrainData(n) out.

import { terrainData } from './mars-landscape-heights.js';

self.onmessage = ({ data }) => {
  const t = terrainData(data.n);
  self.postMessage(t, [t.heights.buffer, t.normals.buffer, t.colors.buffer, t.stones.buffer]);
};
