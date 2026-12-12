import atlas from '../../fixtures/atlas-45.json';
import hero from '../../fixtures/hero-routing.json';
import stockout from '../../fixtures/stockout-six.json';
import optimizer from '../../fixtures/optimization-five.json';
import atlasManifest from '../../contracts/atlas-45-manifest.json';
import heroManifest from '../../contracts/hero-routing-manifest.json';
import stockoutManifest from '../../contracts/stockout-six-manifest.json';
import optimizerManifest from '../../contracts/optimization-five-manifest.json';
import type { DatasetVersion } from './domain/model';
import { validateSnapshot } from './domain/validation';

const inputs = [
  { label: 'Atlas / 45 villages', raw: atlas, manifest: atlasManifest },
  { label: 'Hero / routing', raw: hero, manifest: heroManifest },
  { label: 'Stockout / 6 villages', raw: stockout, manifest: stockoutManifest },
  { label: 'Optimization / 5 villages', raw: optimizer, manifest: optimizerManifest },
];
export const datasets: readonly (DatasetVersion & { label: string })[] = inputs.map(({ raw, label, manifest }) => {
  const snapshot = validateSnapshot(raw);
  if (manifest.dataset_id !== snapshot.dataset_id || manifest.mode !== snapshot.mode || manifest.as_of !== snapshot.as_of) {
    throw new Error(`Manifest identity differs from ${snapshot.dataset_id}`);
  }
  return { label, snapshot, version: manifest.version, digest: manifest.entries[0].sha256, source: 'bundled fixture' };
});
