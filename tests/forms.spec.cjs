const { test, expect } = require('@playwright/test');

for (const lang of ['ja','en']) {
  test('assessment workflow '+lang, async ({page}) => {
    await page.goto('/assessment.html', {waitUntil:'domcontentloaded'});
    if (lang === 'en') await page.getByLabel('Switch to English',{exact:true}).first().click();
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await page.locator('#dept').fill('Preview');
    await page.locator('#role').selectOption({index:1});
    await page.locator('[onclick="startSurvey()"]').click();
    const finish = page.locator('[onclick="finishSurvey()"]');
    await finish.click();
    await expect(page.locator('#formError')).toContainText(/\S/);
    const answers = page.locator('#questions label').filter({has:page.locator('input[value="3"]')});
    await expect(answers).toHaveCount(30);
    for (const answer of await answers.all()) await answer.click();
    await expect(page.locator('#progressLabel')).toHaveText('30 / 30');
    await finish.click();
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#trio')).toContainText(/\d/);
  });
}

for (const lang of ['ja','en']) {
  test('contact submit feedback '+lang, async ({page,context}) => {
    const writes = [];
    await context.route('**/*', route => {
      if (!['GET','HEAD','OPTIONS'].includes(route.request().method())) {
        writes.push(route.request().url());
        return route.abort();
      }
      return route.continue();
    });
    await page.goto('/contact.html', {waitUntil:'domcontentloaded'});
    if (lang === 'en') await page.getByLabel('Switch to English',{exact:true}).first().click();
    const form = page.locator('#contactForm');
    const fields = {lastName:'Test',firstName:'User',lastKana:'テスト',firstKana:'テスト',company:'Test',phone:'0312345678',email:'test@example.invalid',message:'Test'};
    for (const [id,value] of Object.entries(fields)) await form.locator('#'+id).fill(value);
    await form.locator('#privacy').check();
    await form.locator('[type=submit]').click();
    await expect(form.locator('#formError')).toBeVisible();
    await expect(form.locator('#formError')).toContainText(/\S/);
    expect(writes).toEqual([]);
  });
}
