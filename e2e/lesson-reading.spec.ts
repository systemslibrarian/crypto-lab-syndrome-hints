import { test, expect } from '@playwright/test';

test('the primer, matrix and chart describe the displayed instance', async ({ page }) => {
  await page.goto('.');
  const matrix = page.locator('table.matrix');
  const columns = await matrix.getByRole('columnheader').count();
  expect(columns).toBe(64);
  await expect(matrix.getByRole('rowheader')).toHaveCount(40);
  await expect(matrix.locator('caption')).toContainText('A middle dot represents 0.');
  await expect(matrix.getByRole('cell', { name: '0', exact: true }).first()).toBeVisible();
  await expect(page.getByText(/This exercise supplies H directly/)).toBeVisible();
  await expect(page.getByText(/A middle dot represents 0 and that position is skipped/)).toBeVisible();
  const activity = page.locator('details.hand-decode');
  await expect(activity.locator('summary')).toContainText(`${columns} toggles`);
  await activity.locator('summary').click();
  await expect(activity.locator('.bit-row button')).toHaveCount(columns);
  await expect(page.getByText(/The planted vector gives one solution/)).toBeVisible();
  const faq = page.locator('.faq-item').filter({ hasText: 'Why is the measured dot not exactly on the curve?' });
  await expect(faq).toContainText('median of 15 runs');
  await expect(page.getByRole('link', { name: 'NIST selection notice' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'ISO/IEC amendment' })).toBeVisible();
});
