// Copy just the game files from the pinned CLI template. Never overwrite an existing project.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const name = process.argv[2];
if (process.argv.length !== 3 || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(name ?? '')) {
  throw new Error('Choose a new folder name with lowercase letters, digits and hyphens, e.g. my-game.');
}
const root = new URL('../../../', import.meta.url);
const template = new URL('template/', import.meta.resolve('@playzip/cli/package.json'));
const files = new Map();
for (const path of ['index.html', 'p2freestyle.json', 'src/main.js', 'src/items.js', 'src/style.css', 'vite.config.js', '_gitignore']) {
  const text = await readFile(new URL(path, template), 'utf8');
  files.set(path === '_gitignore' ? '.gitignore' : path, text.replaceAll('{{name}}', name));
}
for (const path of ['package.json', 'package-lock.json']) {
  const pkg = JSON.parse(await readFile(new URL(path, root), 'utf8'));
  pkg.name = name;
  if (pkg.packages) pkg.packages[''].name = name;
  files.set(path, JSON.stringify(pkg, null, 2) + '\n');
}
await mkdir(name);
await mkdir(join(name, 'src'));
for (const [path, text] of files) await writeFile(join(name, path), text, { flag: 'wx' });
console.log('Created ' + name + '. Install the locked game dependencies in that directory.');
