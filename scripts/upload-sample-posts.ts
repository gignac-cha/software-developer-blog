// Uploads every Markdown file in samples/posts to the R2 bucket as posts/<file>.
// Usage: node scripts/upload-sample-posts.ts --local | --remote
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const BUCKET_NAME = 'software-developer-blog-posts';
const SAMPLE_DIRECTORY = 'samples/posts';

const target = process.argv[2] ?? '--local';
if (target !== '--local' && target !== '--remote') {
  throw new Error(`Unknown target "${target}". Use --local or --remote.`);
}

const files = readdirSync(SAMPLE_DIRECTORY).filter((file) => file.endsWith('.md'));

for (const file of files) {
  execFileSync(
    'pnpm',
    [
      'exec', 'wrangler', 'r2', 'object', 'put', `${BUCKET_NAME}/posts/${file}`,
      '--file', join(SAMPLE_DIRECTORY, file),
      '--content-type', 'text/markdown; charset=utf-8',
      target,
    ],
    { stdio: 'inherit' },
  );
}
