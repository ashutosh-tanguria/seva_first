import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../../', import.meta.url);
const dist = new URL('app/dist/', root);
const assets = new URL('build/generated/atlas-assets/', import.meta.url);
const icons = new URL('build/generated/atlas-res/mipmap-xxxhdpi/', import.meta.url);
await readFile(new URL('index.html', dist)).catch(() => { throw new Error('Build the web app with npm --prefix app run build first.'); });
await rm(assets, { recursive: true, force: true });
await mkdir(new URL('api/snapshots/', assets), { recursive: true });
await mkdir(icons, { recursive: true });
await cp(dist, assets, { recursive: true, filter: path => !path.endsWith('/sw.js') });
await cp(new URL('atlas-192.png', dist), new URL('ic_atlas.png', icons));
for (const id of ['atlas-45', 'hero-routing', 'stockout-six', 'optimization-five']) {
  const manifestFile = new URL(`contracts/${id}-manifest.json`, root);
  const { entries: [entry] } = JSON.parse(await readFile(manifestFile, 'utf8'));
  const snapshot = new URL(`fixtures/${id}.json`, root);
  const bytes = await readFile(snapshot);
  if (bytes.length !== entry.bytes || createHash('sha256').update(bytes).digest('hex') !== entry.sha256) {
    throw new Error(`Starter snapshot hash failed for ${id}.`);
  }
  await mkdir(new URL(`api/datasets/${id}/`, assets), { recursive: true });
  await cp(manifestFile, new URL(`api/datasets/${id}/manifest`, assets));
  await cp(snapshot, new URL(entry.path.slice(1), assets));
}
