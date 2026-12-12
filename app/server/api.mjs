import { readFileSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';

const ids = ['atlas-45', 'hero-routing', 'stockout-six', 'optimization-five'];
export function createApi(revision = () => 1) {
  const manifests = new Map();
  const snapshots = new Map();
  for (const id of [...ids, 'atlas-45-v2']) {
    const manifest = JSON.parse(readFileSync(new URL(`../../contracts/${id}-manifest.json`, import.meta.url)));
    const bytes = readFileSync(new URL(`../../fixtures/${id === 'atlas-45-v2' ? 'updates/' : ''}${id}.json`, import.meta.url));
    const [entry] = manifest.entries;
    if (bytes.length !== entry.bytes || createHash('sha256').update(bytes).digest('hex') !== entry.sha256) {
      throw new Error(`Distributed snapshot checksum mismatch: ${id}`);
    }
    manifests.set(id, manifest);
    snapshots.set(entry.path, { bytes, digest: entry.sha256 });
  }
  return (req, res, next) => {
    const [path, query] = req.url.split('?', 2);
    if (!path.startsWith('/api/')) return next();
    const requestId = randomUUID();
    const json = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(JSON.stringify(body));
    };
    const error = (status, code, message) => json(status, { error: { code, message, request_id: requestId, retryable: status >= 500 } });
    if (req.method !== 'GET') return error(405, 'read_only', 'Synthetic API is read-only.');
    if (path === '/api/health') {
      const nonce = new URLSearchParams(query).get('nonce');
      if (!nonce || !/^[\w-]{1,100}$/.test(nonce)) return error(400, 'nonce_required', 'A valid health nonce is required.');
      return json(200, { service: 'snakebite-readiness', status: 'ok', nonce, schema_version: 1, server_time: new Date().toISOString() });
    }
    const manifestFor = id => manifests.get(id === 'atlas-45' && revision() === 2 ? 'atlas-45-v2' : id);
    if (path === '/api/datasets') {
      return json(200, ids.map(id => ({ dataset_id: id, label: id, mode: 'synthetic', version: manifestFor(id).version })));
    }
    const id = /^\/api\/datasets\/([a-z0-9-]+)\/manifest$/.exec(path)?.[1];
    if (id && ids.includes(id)) return json(200, manifestFor(id));
    const snapshot = snapshots.get(path);
    if (snapshot) {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=31536000, immutable',
        ETag: `"${snapshot.digest}"`, 'Content-Length': snapshot.bytes.length, 'X-Content-Type-Options': 'nosniff' });
      return res.end(snapshot.bytes);
    }
    return error(404, 'not_found', 'Dataset resource not found.');
  };
}
