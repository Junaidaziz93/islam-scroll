import { test, expect, type Page } from '@playwright/test';

/* Checks for this site. Point SITE at any copy of it:
   SITE=https://example.com/ npx playwright test */
const site = process.env.SITE ?? 'http://localhost:8000/';
const LAST = 11;
const panels = (page: Page) => page.locator('#story .panel');

test.beforeEach(async ({ page }) => { await page.goto(site); });

test('says who this is on the first screen', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Junaid Aziz');
  await expect(page.locator('.hero')).toContainText('Senior SQA engineer');
});

for (const [name, width, height] of [['phone', 360, 640], ['laptop', 1280, 760]] as const)
  test(`every panel scrolls through and lines up on a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(panels(page)).toHaveCount(LAST);
    await page.evaluate(() => (window as any).eval('story').hold(0)); // layout only, so the drawing can rest
    const lefts = new Set<number>();
    for (const panel of await panels(page).all()) {
      await panel.scrollIntoViewIfNeeded();
      await expect(panel).toBeInViewport();
      const b = (await panel.boundingBox())!;
      expect(b.x + b.width).toBeLessThanOrEqual(width);
      lefts.add(Math.round(b.x));
    }
    expect(lefts.size).toBe(1);
  });

test('the story keeps step with the panels', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 780 });
  const steps = await page.evaluate(() => {
    const story = (window as any).eval('story'), out: number[] = [], end = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; y <= end; y += 40) out.push(story.fromScroll(y));
    return out;
  });
  for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
  expect(steps.at(-1)).toBeGreaterThan(LAST);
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
  await expect(page.getByRole('heading', { name: 'DPL' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Skills' })).toBeVisible();
});

test('the alarm grows until the bug is caught, then stops', async ({ page }) => {
  const red = await page.evaluate(() => [0, 4, 7, 9.7, 10.6].map(p => { (window as any).eval('story').hold(p); return +getComputedStyle(document.querySelector('#alarm')!).opacity; }));
  for (let i = 1; i < 4; i++) expect(red[i]).toBeGreaterThan(red[i - 1]);
  expect(red[4]).toBe(0);
});

test('sound is off until it is asked for, and can be turned off again', async ({ page }) => {
  const on = () => page.evaluate(() => (window as any).eval('story').sound.on);
  expect(await on()).toBe(false);
  await page.locator('.hush').click();
  await expect.poll(on).toBe(true);
  await page.getByRole('navigation').getByRole('button', { name: 'Turn sound off' }).click();
  await expect.poll(on).toBe(false);
});

test('the bug and camera never jump while scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 780 });
  const worst = await page.evaluate(() => {
    const story = (window as any).eval('story');
    let a: any, speed: any, most = 0, seen = true;
    for (let p = 0; p < 11.7; p += .01) {
      const b = story.probe(p);
      seen &&= b.x > 0 && b.x < 412 && b.y > 50 && b.y < 500;
      if (a) { const v = [b.x - a.x, b.y - a.y]; if (speed) most = Math.max(most, Math.hypot(v[0] - speed[0], v[1] - speed[1])); speed = v; }
      a = b;
    }
    return { most, seen };
  });
  expect(worst.seen).toBe(true);
  expect(worst.most).toBeLessThan(8);
});
