const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const excluded = new Set(['node_modules','tests','scripts','test-results','playwright-report']);
function pages(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
    if (entry.name.startsWith('.') || excluded.has(entry.name)) return [];
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? pages(file) : file.endsWith('.html') ? [path.relative(root,file)] : [];
  });
}
for (const file of pages(root)) {
  test(file, async ({page,request}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/'+file, {waitUntil:'domcontentloaded'});
    const english = file === 'START_EN.html';
    const languageButton = () => page.getByLabel(english ? 'Switch to Japanese' : 'Switch to English', {exact:true}).first();
    await expect(languageButton()).toBeVisible();
    await expect(page.locator('h1').first()).toBeVisible();
    const check = await page.evaluate(async () => {
      const issues = [];
      if(document.documentElement.scrollWidth > innerWidth+1) issues.push('horizontal overflow');
      for(const img of document.images) {
        if(!img.currentSrc && !img.src) continue;
        img.loading='eager';
        try { await img.decode(); } catch { issues.push('image: '+img.src.slice(0,100)); }
      }
      const footer = document.querySelector('footer');
      for(const dest of ['contact.html','policy.html']) {
        if(![...(footer?.querySelectorAll('a') || [])].some(a=>a.pathname.endsWith('/'+dest))) issues.push('footer: '+dest);
      }
      return issues;
    });
    expect.soft(check).toEqual([]);
    const links = await page.locator('a[href],link[rel~="icon"]').evaluateAll(nodes =>
      [...new Set(nodes.map(n=>n.href).filter(s=>s.startsWith(location.origin+'/')))]);
    for(const link of links) {
      const response = await request.head(link);
      expect.soft(response.ok(),link).toBeTruthy();
    }
    if(file.includes('/cases/case_')) await expect(page.locator('main')).toContainText(/.{20}/);
    if(['index.html','training.html'].includes(file)) await expect(page.locator('iframe.mot-vimeo-frame')).toHaveAttribute('data-src',/player\.vimeo\.com/);
    await languageButton().click();
    await expect(page.locator('html')).toHaveAttribute('lang',english?'ja':'en');
    await page.getByLabel(english?'Switch to English':'Switch to Japanese',{exact:true}).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang',english?'en':'ja');
    expect(errors).toEqual([]);
  });
}
for(const line of fs.readFileSync(path.join(root,'_redirects'),'utf8').split('\n').filter(l=>l && !l.startsWith('#'))) {
  const [source,target,status] = line.split(/\s+/);
  test('redirect '+source, async ({request}) => {
    const response = await request.get(source,{maxRedirects:0});
    expect(response.status()).toBe(Number(status));
    expect(response.headers().location).toBe(target);
    expect((await request.get(target)).status()).toBe(200);
  });
}
