import { expect, test, type Locator, type Page } from '@playwright/test';

async function expectWithinViewport(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  await expect.poll(async () => {
    const box = await control.boundingBox();
    if (!box) return false;
    return box.x >= 0 && box.x + box.width <= page.viewportSize()!.width;
  }).toBe(true);
}

async function stubModerator(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('dm-token', 'fixture.' + btoa(JSON.stringify({ role: 'ADMIN' })) + '.fixture');
    sessionStorage.setItem('dm-user', JSON.stringify({ name: 'Synthetic Moderator' }));
  });
  await page.route('**/api/v1/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/me')) {
      await route.fulfill({ json: { name: 'Synthetic Moderator', can_moderate: true } });
    } else if (path.endsWith('/notifications')) {
      await route.fulfill({ json: { items: [], unread_count: 0 } });
    } else if (path.endsWith('/me/evidence')) {
      await route.fulfill({ json: { roles: [] } });
    } else {
      await route.fulfill({ json: [] });
    }
  });
}

test('welcome navigation fits a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/welcome');
  await page.evaluate(() => document.fonts.ready);
  const getStarted = page.getByRole('button', { name: 'Get started', exact: true }).first();
  await expectWithinViewport(page, getStarted);
  const brand = page.getByText(/^Digital\s*Mohalla$/).first();
  const brandBox = await brand.boundingBox();
  for (const control of [
    page.getByRole('button', { name: 'Toggle dark mode' }),
    page.getByRole('button', { name: 'Log in', exact: true }),
    getStarted,
  ]) {
    await expectWithinViewport(page, control);
    const box = await control.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(brandBox!.x + brandBox!.width);
    expect(Math.abs(box!.y + box!.height / 2 - (brandBox!.y + brandBox!.height / 2))).toBeLessThan(2);
  }
  await expect(page.getByText('Search & discovery', { exact: true })).toBeVisible();
  await expect(page.getByText(/Iteration 2/)).toHaveCount(0);
  await getStarted.click();
  await expect(page).toHaveURL(/\/register$/);
});

test('Activity heading and actions fit a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await stubModerator(page);
  await page.goto('/activity');
  await page.evaluate(() => document.fonts.ready);
  await expectWithinViewport(page, page.getByRole('heading', { name: 'Activity' }));
  await expectWithinViewport(page, page.getByRole('button', { name: 'My listings' }));
  await expectWithinViewport(page, page.getByRole('tab', { name: 'Activity' }));
});

test('moderator navigation fits at the desktop breakpoint', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await stubModerator(page);
  await page.goto('/activity');
  await page.evaluate(() => document.fonts.ready);
  await expectWithinViewport(page, page.getByRole('button', { name: 'Moderator console' }));
  await expectWithinViewport(page, page.getByRole('button', { name: 'Your account' }));
  const search = page.getByRole('button', { name: 'Search Digital Mohalla' });
  await expectWithinViewport(page, search);
  await search.click();
  await expect(page).toHaveURL(/\/borrow$/);
});


test('all admin console tabs fit a 320 px phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await stubModerator(page);
  await page.goto('/console');
  await page.evaluate(() => document.fonts.ready);
  for (const name of ['Cases', 'Join requests', 'Audit log', 'Scheduled jobs']) {
    await expectWithinViewport(page, page.getByRole('tab', { name }));
  }
  await page.getByRole('tab', { name: 'Scheduled jobs' }).click();
  await expect(page).toHaveURL(/\/console\/jobs$/);
});
