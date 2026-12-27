import { test, expect, type Page } from '@playwright/test';

/* The real checks behind the story. Run against any copy of the site:
   SITE=https://example.com/ npx playwright test */
const site = process.env.SITE ?? 'http://localhost:8000/';
const chapter = (page: Page, i: number) => page.locator(`.say[data-i="${i}"]`);

test.beforeEach(async ({ page }) => { await page.goto(site); });

test('says at once that the breakage is part of the story', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This website shipped without testing.');
  await expect(chapter(page, 0)).toContainText('Scroll, and my tests will fix it.');
});

test('the broken contact button dodges a tap, the repaired one does not', async ({ page }) => {
  await page.locator('#runaway').click({ force: true });
  await expect(page.locator('#runaway')).not.toHaveText('Contact me');
  expect(await page.evaluate(() => scrollY)).toBe(0);

  await page.locator('#tests button').last().click();
  await expect(chapter(page, 7)).toHaveClass(/\bon\b/);
  await chapter(page, 7).getByRole('link', { name: 'Contact me' }).click();
  await expect(page.locator('#contact')).toBeInViewport();
});

test('every chapter ends with its test passed', async ({ page }) => {
  for (let i = 1; i <= 7; i++) {
    await page.evaluate(p => scrollTo(0, (window as any).eval('story').toScroll(p)), i + .92);
    await expect(chapter(page, i)).toHaveClass(/\bpass\b/);
    await expect(page.locator('#tests .pass')).toHaveCount(i);
  }
});

test('captions never cover the animation on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (let i = 0; i <= 7; i++) {
    await page.evaluate(p => scrollTo(0, (window as any).eval('story').toScroll(p)), i + .4);
    await expect(chapter(page, i)).toHaveClass(/\bon\b/);
    const bottom = await chapter(page, i).evaluate(s => Math.max(...[...s.children].map(c => c.getBoundingClientRect().bottom)));
    expect(bottom).toBeLessThan(640 * .4);
  }
});

test('nothing is wider than the screen', async ({ page }) => {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('the story still reads when 3D is not available', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.reload();
  await expect(chapter(page, 5)).toBeVisible();
  await expect(page.getByText('Senior SQA Engineer', { exact: true })).toBeVisible();
});
