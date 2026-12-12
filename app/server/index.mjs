import { createServer } from 'node:http';
import { readdirSync, statSync, createReadStream } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi } from './api.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.ATLAS_PORT ?? 4173);
const revision = Number(process.env.ATLAS_VERSION ?? 1);
if (!Number.isInteger(port) || port < 1 || port > 65535 || ![1, 2].includes(revision)) {
  throw new Error('Set ATLAS_PORT to a valid port and ATLAS_VERSION to 1 or 2.');
}
try { statSync(resolve(dist, 'index.html')); } catch {
  process.stderr.write('Build the application first with npm run build.\n');
  process.exit(1);
}

const api = createApi(() => revision);
const files = new Map(readdirSync(dist, { recursive: true }).flatMap(name => {
  const file = resolve(dist, name);
  return statSync(file).isFile() ? [['/' + name, file]] : [];
}));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json' };

const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  api(req, res, () => {
    const path = req.url.split('?', 1)[0];
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    const file = ['/', '/planner', '/offline', '/community', '/field', '/evidence'].includes(path) ? files.get('/index.html') : files.get(path);
    if (!file) return res.writeHead(404, { 'Cache-Control': 'no-store' }).end('Resource unavailable.');
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-store' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  });
});
server.on('error', error => {
  process.stderr.write(error.code === 'EADDRINUSE' ? `Port ${port} is occupied. Set ATLAS_PORT or stop the existing local server.\n` : `${error.message}\n`);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => process.stdout.write(`Readiness Atlas on http://127.0.0.1:${port} · publisher Atlas v${revision}\n`));
