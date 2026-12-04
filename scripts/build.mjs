import { cp, copyFile, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'build');

await rm(output, { recursive: true, force: true });
await cp(path.join(root, 'frontend'), output, {
  recursive: true,
  filter: source => !['.DS_Store', 'Themify Icons.html'].includes(path.basename(source)),
});
await mkdir(path.join(output, 'assets'), { recursive: true });
await copyFile(path.join(root, 'backend/data/results.json'), path.join(output, 'assets/results.json'));
console.log('Static deployment built in build/');
