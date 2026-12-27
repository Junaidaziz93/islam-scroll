import { test, expect, type Page } from '@playwright/test';

/* Checks for this site. Point SITE at any copy of it:
   SITE=https://example.com/ npx playwright test */
const site = process.env.SITE ?? 'http://localhost:8000/';
const chapter = (page: Page, i: number) => page.locator(`.say[data-i="${i}"]`);
const go = (page: Page, p: number) => page.evaluate(p => scrollTo(0, (window as any).eval('story').toScroll(p)), p);

test.beforeEach(async ({ page }) => { await page.goto(site); });

test('says who this is on the first screen', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Junaid Aziz');
  await expect(chapter(page, 0)).toContainText('Senior SQA engineer');
});

for (const [name, width, height] of [['phone', 360, 640], ['laptop', 1280, 760]] as const)
  test(`every chapter fits and lines up on a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const lefts = new Set<number>();
    for (let i = 0; i <= 9; i++) {
      await go(page, i + .5);
      await expect(chapter(page, i)).toHaveClass(/\bon\b/);
      const b = (await chapter(page, i).boundingBox())!;
      expect(b.y).toBeGreaterThan(height * .3 * (name === 'phone' ? 1 : .2));
      expect(b.y + b.height).toBeLessThanOrEqual(height);
      lefts.add(Math.round(b.x));
    }
    expect(lefts.size).toBe(1);
  });

test('nothing is wider than the screen', async ({ page }) => {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('the contact links lead to the contact panel', async ({ page }) => {
  await page.getByRole('navigation').getByRole('link', { name: 'Contact' }).click();
  await expect(page.getByRole('link', { name: 'junaid.aziz93@gmail.com' })).toBeInViewport();
});

test('everything still reads when 3D is not available', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.reload();
  await expect(chapter(page, 5)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Skills' })).toBeVisible();
});

test('the ball and camera never jump while scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 780 });
  const worst = await page.evaluate(() => {
    const story = (window as any).eval('story');
    let a: any, speed: any, most = 0, seen = true;
    for (let p = 0; p < 10; p += .01) {
      const b = story.probe(p);
      seen &&= b.x > 0 && b.x < 412 && b.y > 50 && b.y < 480;
      if (a) { const v = [b.x - a.x, b.y - a.y]; if (speed) most = Math.max(most, Math.hypot(v[0] - speed[0], v[1] - speed[1])); speed = v; }
      a = b;
    }
    return { most, seen };
  });
  expect(worst.seen).toBe(true);
  expect(worst.most).toBeLessThan(8);
});
