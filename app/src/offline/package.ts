import { manifestShape } from '../domain/shapes.generated.mjs';
import { datasets } from '../datasets';
import { validateSnapshot } from '../domain/validation';
import type { Snapshot } from '../domain/model';

type Entry = { path: string; sha256: string; bytes: number; kind: 'snapshot' };
export interface Manifest {
  dataset_id: string; version: number; schema_version: 1; min_app_schema: 1;
  mode: 'synthetic'; as_of: string; entries: [Entry];
}
export interface Backup { manifest: Manifest; content: string }
export interface StoredPackage extends Backup { syncedAt: string }
export interface ReadyPackage extends StoredPackage { snapshot: Snapshot }

const bytesOf = (text: string) => new TextEncoder().encode(text);
export const maxBackupBytes = 16_000_000;

export function checkManifest(value: unknown, requestedId?: string): Manifest {
  if (!manifestShape(value)) throw new Error('Invalid manifest or unsupported schema version.');
  if (value.dataset_id !== (requestedId ?? value.dataset_id) || !datasets.some(item => item.snapshot.dataset_id === value.dataset_id)) {
    throw new Error('Unexpected dataset identity.');
  }
  if (!Number.isSafeInteger(value.version) || value.entries.length !== 1) {
    throw new Error('Unsupported snapshot version or asset list.');
  }
  const [entry] = value.entries;
  if (entry.kind !== 'snapshot' || entry.path !== `/api/snapshots/${entry.sha256}.json`) {
    throw new Error('Unexpected snapshot entry path.');
  }
  return value;
}

export async function hashBytes(bytes: Uint8Array<ArrayBuffer>) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function verify(pack: StoredPackage, id?: string): Promise<ReadyPackage> {
  const manifest = checkManifest(pack.manifest, id);
  const [entry] = manifest.entries;
  if (typeof pack.content !== 'string' || pack.content.length > entry.bytes) throw new Error('Snapshot size mismatch.');
  const bytes = bytesOf(pack.content);
  if (bytes.length !== entry.bytes || await hashBytes(bytes) !== entry.sha256) throw new Error('Snapshot integrity check failed.');
  const snapshot = validateSnapshot(JSON.parse(pack.content));
  if (snapshot.dataset_id !== manifest.dataset_id || snapshot.as_of !== manifest.as_of) {
    throw new Error('Snapshot provenance differs from its manifest.');
  }
  // Restrict packages to the known invented directory, including imported backups.
  const seed = datasets.find(item => item.snapshot.dataset_id === manifest.dataset_id)!.snapshot;
  for (const kind of ['villages', 'facilities'] as const) {
    const names = new Map(seed[kind].map(row => [row.id, row.name]));
    if (snapshot[kind].length !== names.size || snapshot[kind].some(row => names.get(row.id) !== row.name)) {
      throw new Error('Package contains records outside the synthetic directory.');
    }
  }
  return { ...pack, manifest, snapshot };
}

export async function readBounded(response: Response, max: number) {
  if (!response.ok) throw new Error(`Backend returned HTTP ${response.status}.`);
  if (!/^application\/json\b/i.test(response.headers.get('Content-Type') ?? '') || !response.body) {
    throw new Error('Expected a JSON response from the backend.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const parts: string[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return parts.join('') + decoder.decode();
      bytes += value.byteLength;
      if (bytes > max) throw new Error('Download exceeds its expected size.');
      parts.push(decoder.decode(value, { stream: true }));
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

export async function fetchPackage(id: string, stage: (message: string) => void, signal: AbortSignal) {
  const options: RequestInit = { cache: 'no-store', signal, redirect: 'error', headers: { Accept: 'application/json' } };
  stage('Checking publisher version…');
  const response = await fetch(`/api/datasets/${encodeURIComponent(id)}/manifest`, options);
  const manifest = checkManifest(JSON.parse(await readBounded(response, 32_768)), id);
  const [entry] = manifest.entries;
  stage(`Downloading v${manifest.version} · ${entry.bytes.toLocaleString()} bytes…`);
  const content = await readBounded(await fetch(entry.path, options), entry.bytes);
  stage('Validating size, hash and records…');
  return verify({ manifest, content, syncedAt: new Date().toISOString() }, id);
}

export async function makeLocalPackage(snapshot: Snapshot, version: number): Promise<ReadyPackage> {
  const content = JSON.stringify(snapshot);
  const bytes = bytesOf(content);
  const sha256 = await hashBytes(bytes);
  const manifest: Manifest = {
    dataset_id: snapshot.dataset_id, as_of: snapshot.as_of, schema_version: 1, min_app_schema: 1,
    mode: 'synthetic', version, entries: [{ path: `/api/snapshots/${sha256}.json`, sha256, bytes: bytes.length, kind: 'snapshot' }],
  };
  return verify({ manifest, content, syncedAt: new Date().toISOString() });
}
