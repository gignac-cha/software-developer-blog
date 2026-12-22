// Bundles sources/browser and copies sources/assets into outputs/assets, which the Worker serves as static assets.
// Wrangler runs this before `wrangler dev` and `wrangler deploy` (see `build` in wrangler.jsonc).
// Usage: node scripts/build-browser-assets.ts
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

const OUTPUT_DIRECTORY = 'outputs/assets';

rmSync(OUTPUT_DIRECTORY, { recursive: true, force: true });
cpSync('sources/assets', OUTPUT_DIRECTORY, { recursive: true });

await build({
  entryPoints: {
    highlight: 'sources/browser/highlight.ts',
    'highlight-worker': 'sources/browser/highlight-worker.ts',
  },
  outdir: OUTPUT_DIRECTORY,
  chunkNames: 'chunks/[name]-[hash]',
  bundle: true,
  // Every Shiki language becomes its own file that is downloaded only when a post uses it.
  splitting: true,
  format: 'esm',
  target: 'es2024',
  minify: true,
  logLevel: 'warning',
});

// File names under chunks/ contain a content hash, so browsers can keep them.
writeFileSync(
  join(OUTPUT_DIRECTORY, '_headers'),
  '/chunks/*\n  Cache-Control: public, max-age=31556952, immutable\n',
);
