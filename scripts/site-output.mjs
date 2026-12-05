import { readFile, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import manifest from './public-files.json' with { type: 'json' };

const root = await realpath(process.cwd());
const allowedDirectories = new Set(['assets', 'growth', 'marketing', 'operations', 'organization']);
const filePath = /^(?:[\w-]+\/)*[\w-]+\.(?:html|css|png|ico|jpg|webp|svg)$/;
const privateKey = /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|AKIA[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{32,}|sk-proj-[A-Za-z0-9_-]{32,}/;

export const publicFiles = Object.freeze(manifest);

export function isContentPage(file) {
  return file.endsWith('.html') && path.basename(file) !== 'index.html';
}

export async function readPublicFile(file) {
  if (file !== '_redirects' && !filePath.test(file)) {
    throw new Error('Invalid public path: ' + file);
  }
  if (file.includes('/') && !allowedDirectories.has(file.split('/')[0])) {
    throw new Error('Not a public directory: ' + file);
  }
  const source = path.resolve(root, file);
  if (await realpath(source) !== source || !(await lstat(source)).isFile()) {
    throw new Error('Invalid source: ' + file);
  }
  const bytes = await readFile(source);
  if (privateKey.test(bytes.toString('latin1'))) {
    throw new Error('Possible credential in ' + file);
  }
  if (file !== '_redirects') return bytes;

  // Serve directory indexes alongside literal .html paths on Cloudflare.
  const rules = [''];
  for (const indexFile of publicFiles.filter(name => path.basename(name) === 'index.html')) {
    const directory = '/' + indexFile.slice(0, -'index.html'.length);
    rules.push(directory + ' /' + indexFile + ' 200');
    if (directory !== '/') rules.push(directory.slice(0, -1) + ' ' + directory + ' 301');
  }
  return Buffer.concat([bytes, Buffer.from(rules.join('\n') + '\n')]);
}
