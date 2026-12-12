import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { defineConfig } from 'vitest/config';
import { createApi } from './server/api.mjs';

const dist = new URL('./dist/', import.meta.url);
export default defineConfig({
  server: { fs: { allow: [fileURLToPath(new URL('../', import.meta.url))] } },
  test: { include: ['tests/**/*.test.ts'] },
  plugins: [{
    name: 'atlas-local-api-and-shell',
    configureServer(server) { server.middlewares.use(createApi(() => Number(process.env.ATLAS_VERSION ?? 1))); },
    async closeBundle() {
      const assets = (await readdir(dist, { recursive: true, withFileTypes: true }))
        .filter(entry => entry.isFile() && entry.name !== 'sw.js')
        .map(entry => '/' + relative(fileURLToPath(dist), resolve(entry.parentPath, entry.name)))
        .sort();
      const worker = await readFile(new URL('./server/sw-source.mjs', import.meta.url), 'utf8');
      const hash = createHash('sha256').update(worker);
      for (const path of assets) hash.update(await readFile(new URL('.' + path, dist)));
      await writeFile(new URL('sw.js', dist), `const BUILD = "${hash.digest('hex').slice(0, 16)}";\nconst ASSETS = ${JSON.stringify(assets)};\n${worker}`);
    },
  }],
});
