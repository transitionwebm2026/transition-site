// Copies detect-gpu's benchmark data into /public so tiering never depends on a third-party CDN.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'node_modules', 'detect-gpu', 'dist', 'benchmarks');
const to = join(root, 'public', 'gpu-benchmarks');

if (!existsSync(from)) {
  console.warn('[copy-gpu-benchmarks] detect-gpu benchmarks not found, skipping');
  process.exit(0);
}
mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true });
console.log('[copy-gpu-benchmarks] copied to public/gpu-benchmarks');
