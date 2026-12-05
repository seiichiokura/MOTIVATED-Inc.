import {readFile, mkdir, copyFile, lstat, realpath, rm, appendFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const privateKey = /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|AKIA[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{32,}|sk-proj-[A-Za-z0-9_-]{32,}/;
const files = JSON.parse(await readFile(new URL('./public-files.json', import.meta.url)));
for (const file of files) {
  const source = path.resolve(root, file);
  if (!/^(?:[\w-]+\/)*[\w-]+\.(?:html|css|png|ico|jpg|webp|svg)$/.test(file) && file !== '_redirects')
    throw Error('Invalid public path: '+file);
  if (file.includes('/') && !['assets','growth','marketing','operations','organization'].includes(file.split('/')[0]))
    throw Error('Not a public directory: '+file);
  if (await realpath(source) !== source || !(await lstat(source)).isFile()) throw Error('Invalid source: '+file);
  if (privateKey.test(await readFile(source,'latin1'))) throw Error('Possible credential in '+file);
}
await rm(dist, {recursive:true,force:true});
for (const file of files) {
  const output = path.join(dist,file);
  await mkdir(path.dirname(output),{recursive:true});
  await copyFile(path.join(root,file),output);
}
// Preserve directory index URLs alongside the literal .html URLs.
let rules = '\n';
for (const file of files.filter(f => path.basename(f) === 'index.html')) {
  const directory = '/'+file.slice(0,-'index.html'.length);
  rules += directory+' /'+file+' 200\n';
  if (directory !== '/') rules += directory.slice(0,-1)+' '+directory+' 301\n';
}
await appendFile(path.join(dist,'_redirects'),rules);
console.log(files.length+' public files in dist');
