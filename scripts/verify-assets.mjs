// Run against the local Workers server or an approved preview of the same commit.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const baseURL = new URL(process.env.SITE_TEST_URL || 'http://127.0.0.1:8787');
const files = JSON.parse(await readFile(new URL('./public-files.json', import.meta.url)));
for (const file of files.filter(name => name !== '_redirects')) {
  const expected = await readFile(new URL('../dist/'+file,import.meta.url));
  const paths = ['/'+file];
  if (file === 'index.html' || file.endsWith('/index.html')) paths.push('/'+file.slice(0,-10));
  for (const url of paths) {
    const response = await fetch(new URL(url,baseURL),{redirect:'manual'});
    assert.equal(response.status,200,url);
    assert.ok(expected.equals(Buffer.from(await response.arrayBuffer())),url+' content differs from dist');
  }
}
for (const url of ['/.env','/.git/config','/AGENTS.md','/wrangler.jsonc','/tests/site.spec.cjs',
  '/.verification/report/index.html','/scripts/public-files.json','/node_modules/playwright/package.json',
  '/package-lock.json','/_redirects','/missing-page.html']) {
  const response = await fetch(new URL(url,baseURL),{redirect:'manual'});
  assert.equal(response.status,404,url);
}
const rules = await readFile(new URL('../_redirects',import.meta.url),'utf8');
for (const line of rules.split('\n').filter(s => s && !s.startsWith('#'))) {
  const [source,target,status] = line.split(/\s+/);
  const response = await fetch(new URL(source+'?language=en',baseURL),{redirect:'manual'});
  assert.equal(response.status,Number(status),source);
  assert.equal(new URL(response.headers.get('Location'),baseURL).href,new URL(target+'?language=en',baseURL).href);
}
console.log('Verified public files, directory indexes, exclusions and legacy redirects on '+baseURL.origin);
