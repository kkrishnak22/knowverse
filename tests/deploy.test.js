// The live site is only what the deploy copies (.github/workflows/deploy.yml, "Assemble site").
// A top-level folder the code loads files from but the deploy leaves out works locally (npm start
// serves everything) and 404s on GitHub Pages — this is how the rover voice, model and textures
// once went missing live. So: every top-level folder named in a path in app/ must be copied.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : [];
});

test('the deploy copies every top-level folder the site loads files from', () => {
  const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
  const cp = workflow.match(/cp -r ([^\n]+) _site\//);
  assert.ok(cp, 'deploy.yml has a "cp -r … _site/" line');
  const copied = new Set(cp[1].trim().split(/\s+/));

  const topDirs = readdirSync('.').filter((n) => statSync(n).isDirectory() && !n.startsWith('.'));
  const used = new Set();
  for (const f of files('app').filter((p) => !p.includes(`${join('app', 'developer-tools')}`))) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/['"`](?:\.\/|(?:\.\.\/)+)?([A-Za-z0-9_-]+)\/[^'"`\s]*\.(?:mp3|json|glb|gltf|jpe?g|png|webp|svg|md|wasm|js|css)['"`]/g)) {
      if (topDirs.includes(m[1])) used.add(m[1]);
    }
  }
  const missing = [...used].filter((d) => !copied.has(d));
  assert.deepEqual(missing, [], `deploy.yml does not copy: ${missing.join(', ')}`);
});
