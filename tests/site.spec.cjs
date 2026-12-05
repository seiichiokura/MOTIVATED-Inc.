const {checkVimeo} = require('./vimeo.cjs');
const { test, expect } = require('@playwright/test');
const {pages,root} = require('./pages.cjs');
const fs = require('node:fs');
const path = require('node:path');
for (const file of pages(root)) {
  for (const lang of ['ja','en']) test(file+' '+lang, async ({page,request}, info) => {
    const errors = [];
    const playerDiagnostics = [];
    page.on('pageerror', error => {
      const source = error.stack?.split('\n')[1] || '';
      const isVimeoFrameRestriction = source.includes('https://player.vimeo.com/cdn-cgi/challenge-platform/') &&
        error.message.includes('from accessing a frame with origin');
      if (isVimeoFrameRestriction) playerDiagnostics.push(error.stack);
      else errors.push(error.message);
    });
    const origin = new URL(info.project.use.baseURL).origin;
    page.on('console', msg => {
      if (msg.type() === 'error' && msg.location().url.startsWith(origin+'/')) errors.push(msg.text());
    });
    page.on('response', r => {
      if (r.url().startsWith(origin + '/') && r.status() >= 400) errors.push(r.status()+' '+r.url());
    });
    page.on('requestfailed', r => {
      if (r.url().startsWith(origin + '/') && !/abort|cancel/i.test(r.failure()?.errorText || ''))
        errors.push(r.failure()?.errorText+' '+r.url());
    });
    await page.goto('/'+file, {waitUntil:'domcontentloaded'});
    if (['START_EN.html','START_JA.html','cases_detail_template.html'].includes(file)) {
      await expect(page).toHaveURL(/\/index\.html(?:[?#]|$)/);
      await expect(page.locator('html')).toHaveAttribute('lang', file === 'START_EN.html' ? 'en' : 'ja');
    }
    if (await page.locator('html').getAttribute('lang') !== lang) {
      await page.getByLabel(lang === 'en' ? 'Switch to English' : 'Switch to Japanese', {exact:true}).first().click();
    }
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect.soft(page.locator('#intro-wipe')).toBeHidden({timeout:10000});
    await expect.soft(page.locator('h1:visible').first()).toBeVisible();
    const check = await page.evaluate(async () => {
      const issues = [];
      if(document.documentElement.scrollWidth > innerWidth+1) issues.push('horizontal overflow');
      for(const img of document.images) {
        if(!img.currentSrc && !img.src) continue;
        img.loading='eager';
        try { await img.decode(); } catch { issues.push('image: '+img.src.slice(0,100)); }
      }
      const backgrounds = new Set();
      for (const el of document.querySelectorAll('body *')) {
        const css = getComputedStyle(el).backgroundImage;
        for (const match of css.matchAll(/url\("([^"]+)"\)/g)) {
          if (match[1].startsWith(location.origin+'/')) backgrounds.add(match[1]);
        }
      }
      await Promise.all([...backgrounds].map(async src => {
        const image = new Image();
        image.src = src;
        try {await image.decode();} catch {issues.push('background: '+src);}
      }));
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
    const form = page.locator('#contactForm');
    if (await form.count()) {
      await form.getByRole('button', {name: /.+/}).click();
      expect(await form.evaluate(el => el.matches(':invalid'))).toBe(true);
      for (const [id,value] of Object.entries({lastName:'Test',firstName:'User',lastKana:'テスト',firstKana:'テスト',company:'Test',phone:'0312345678',email:'test@example.invalid',message:'Test'}))
        await form.locator('#'+id).fill(value);
      await form.locator('#privacy').check();
      expect.soft(await form.evaluate(el => el.checkValidity())).toBe(true);
      await form.evaluate(el => el.reset());
      await page.locator(':focus').evaluateAll(nodes => nodes.forEach(el => el.blur()));
    }
    const frame = page.locator('iframe.mot-vimeo-frame');
    const hasVideo = await frame.count() > 0;
    if (hasVideo) {
      await checkVimeo(frame).catch(error => errors.push(error.message));
    }
    await page.evaluate(async () => {
      for (let y=0; y<document.documentElement.scrollHeight; y+=innerHeight) {
        scrollTo({top:y,behavior:'instant'});
        await new Promise(requestAnimationFrame);
      }
      scrollTo({top:0,behavior:'instant'});
      await document.fonts.ready;
    });
    for (const mark of await page.locator('.how-formula > b, .creative-duality-symbol > span').all()) {
      await mark.scrollIntoViewIfNeeded();
      await expect.soft(mark).toHaveClass(/is-settled/);
    }
    await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
    const name = file.replaceAll('/', '--')+'-'+lang+'.png';
    const options = {fullPage:true, animations:'disabled', caret:'hide', mask:[frame]};
    await info.attach('Full page', {body:await page.screenshot(options),contentType:'image/png'});
    if (playerDiagnostics.length) await info.attach('Vimeo iframe diagnostics', {
      body: playerDiagnostics.join('\n\n'), contentType: 'text/plain'
    });
    expect(errors).toEqual([]);
    if (!info.errors.length) {
      if (hasVideo) {
        options.stylePath = path.join(__dirname,'video-screenshot.css');
        options.mask = [frame.locator('..')];
      }
      // Allow small rasterization differences while keeping dimensions and layout under comparison.
      await expect(page).toHaveScreenshot(name,{...options, maxDiffPixelRatio:0.0007, timeout:20000});
    }
  });
}
for(const line of fs.readFileSync(path.join(root,'_redirects'),'utf8').split('\n').filter(l=>l && !l.startsWith('#'))) {
  const [source,target,status] = line.split(/\s+/);
  test('redirect '+source, async ({request}) => {
    const response = await request.get(source,{maxRedirects:0});
    expect(response.status()).toBe(Number(status));
    expect(new URL(response.headers().location, response.url()).href).toBe(new URL(target,response.url()).href);
    expect((await request.get(target)).status()).toBe(200);
  });
}
