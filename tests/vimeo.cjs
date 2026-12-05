const {expect} = require('@playwright/test');

async function checkVimeo(frame) {
  await frame.scrollIntoViewIfNeeded();
  const video = frame.contentFrame().locator('video').first();
  await expect.poll(() => video.evaluate(el => ({
    playing: !el.paused && el.currentTime > 0,
    muted: el.muted || el.volume === 0
  }), undefined, {timeout: 1000}).catch(() => null), {
    timeout: 15000,
    message: 'Vimeo starts automatically with audio muted'
  }).toEqual({playing: true, muted: true});

  await expect(frame).toBeVisible();
  await expect(frame.locator('..')).not.toHaveClass(/mot-video-paused/);
  expect(await frame.evaluate(el => {
    const frameRect = el.getBoundingClientRect();
    const background = el.parentElement.getBoundingClientRect();
    return getComputedStyle(el).position === 'absolute' &&
      frameRect.width + 1 >= background.width && frameRect.height + 1 >= background.height;
  }), 'Vimeo fills the background container').toBe(true);

  // Keep playback running and move close to the end to exercise the actual wrap.
  await video.evaluate(el => {
    if (!Number.isFinite(el.duration) || el.duration <= 2) throw Error('Vimeo duration unavailable');
    el.currentTime = el.duration - 1;
  });
  await expect.poll(() => video.evaluate(el => !el.seeking && !el.paused &&
    el.currentTime > 0 && el.currentTime < el.duration / 2).catch(() => false), {
    timeout: 12000,
    message: 'Vimeo wraps to the beginning and keeps playing'
  }).toBe(true);
}

module.exports = {checkVimeo};
