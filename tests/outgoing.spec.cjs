const { test, expect } = require('@playwright/test');
const {pages,root} = require('./pages.cjs');
const fs = require('node:fs');
const path = require('node:path');

// Check each distinct outgoing destination once, including redirects.
const outgoing = new Set();
for (const file of pages(root)) {
  const html = fs.readFileSync(path.join(root,file),'utf8');
  for (const match of html.matchAll(/<a\b[^>]*?\bhref=["'](https?:\/\/[^"']+)/gi)) outgoing.add(match[1].replaceAll('&amp;', '&'));
}
for (const url of outgoing) {
  test('external link '+url, async ({request}) => {
    const response = await request.get(url,{timeout:20000});
    expect(response.ok(),url+' returned '+response.status()).toBeTruthy();
  });
}
