import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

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
  await expect(page.getByText(/parity of the error bits selected by the ones in that matrix row/)).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Verified', exact: true })).toBeAttached();
  await expect(page.locator('#work-chart-cap')).toContainText('including any seed that stopped without a verified candidate');
  const faq = page.locator('.faq-item').filter({ hasText: 'Why is the measured dot not exactly on the curve?' });
  await expect(faq).toContainText('median of 15 runs');
  await expect(page.locator('#work-chart-cap')).toContainText('The model assumes a single target solution');
  await expect(page.locator('#work-chart-cap')).toContainText('the floor is a reference value');
  await expect(page.getByText(/Each permutation’s estimate includes elimination/)).toContainText(
    'both candidate lists, and expected collision checks',
  );

  await expect(page.locator('#work-chart-cap')).toContainText('can differ from the planted error');
  const candidateFaq = page.locator('.faq-item').filter({ hasText: 'What does a verified candidate establish?' });
  await expect(candidateFaq).toContainText('one error vector that matches the syndrome and meets the weight bound');
  await expect(candidateFaq).toContainText('A different vector can pass the same checks.');
  await expect(page.getByText('stern_iters = C(n,w)', { exact: false }))
    .toHaveText('stern_iters = C(n,w) / [ C(⌊k/2⌋,p)·C(⌈k/2⌉,p)·C(r−ℓ,w−2p) ]');
  await expect(page.getByText(/The curves estimate expected work from one target solution/))
    .toContainText('The dots report the median work spent over the sampled runs');

  await expect(page.getByRole('link', { name: 'NIST selection notice' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'ISO/IEC amendment' })).toBeVisible();
});

test('the toy comparison announces its candidate verification and zero-iteration scope', async ({ page }) => {
  await page.goto('.');
  const comparison = page.locator('section[aria-labelledby="compare-h"]');
  await expect(comparison).toContainText('whether Prange verified the candidate');
  await expect(comparison).toContainText('Zero search iterations can still include a verification check.');
  await expect(comparison).toContainText('that secret-vector weight cannot supply the error weight for this toy rule');
  await expect(comparison).toContainText('The toy results cannot rank the two schemes.');
  const faq = page.locator('.faq-item').filter({ hasText: 'Is HQC more hint-fragile than Classic McEliece?' });
  await expect(faq).toContainText('This demo cannot determine which scheme is more sensitive to hints.');
  await expect(comparison.getByRole('status')).toHaveCount(2);
  for (const result of await comparison.getByRole('status').all()) {
    await expect(result).toBeEmpty();
  }
  const { violations } = await new AxeBuilder({ page }).include('section[aria-labelledby="compare-h"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations).toEqual([]);
});

for (const width of [1280, 380]) {
  test(`matrix primer retains keyboard focus and checks candidate parity at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('.');
    const activity = page.locator('details.hand-decode');
    await activity.locator('summary').press('Enter');
    const bits = activity.locator('button.bit');
    const status = activity.getByRole('status');
    const rows = await page.locator('table.matrix tr').evaluateAll((entries) =>
      entries.slice(1).map((row) => Array.from(row.querySelectorAll('td'), (cell) => Number(cell.classList.contains('one')))),
    );
    await expect(status).toContainText(`H·e = ${'0'.repeat(rows.length)}`);
    const firstName = await bits.nth(0).getAttribute('aria-label');
    await bits.nth(0).press('Space');
    await expect(bits.nth(0)).toHaveAccessibleName(firstName ?? 'Position 0');
    await expect(bits.nth(0)).toHaveAccessibleName('Position 0');
    await expect(bits.nth(0)).toBeFocused();
    await expect(bits.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(status).toContainText(`H·e = ${rows.map((row) => row[0]).join('')}`);
    await page.keyboard.press('Tab');
    await expect(bits.nth(1)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(status).toContainText(`H·e = ${rows.map((row) => (row[0] + row[1]) % 2).join('')}`);

    await activity.getByRole('button', { name: 'Load the planted example' }).press('Enter');
    await expect(status).toContainText('a valid solution');
    const pressed = await activity.locator('button.bit[aria-pressed=true]').count();
    await expect(activity.locator('button.bit.support')).toHaveCount(pressed);
    const plantedBit = activity.locator('button.bit.support').first();
    const plantedName = await plantedBit.getAttribute('aria-label');
    await expect(plantedBit).toHaveAccessibleDescription('Set in the planted example.');
    await activity.getByRole('button', { name: 'Hide example highlights' }).press('Enter');
    await expect(activity.locator('button.bit.support')).toHaveCount(0);
    const stillPressed = activity.getByRole('button', { name: plantedName ?? '', exact: true });
    await expect(stillPressed).toHaveAttribute('aria-pressed', 'true');
    await expect(stillPressed).not.toHaveAccessibleDescription('Set in the planted example.');
    await expect(activity.locator('button.bit[aria-pressed=true]')).toHaveCount(pressed);
    await activity.getByRole('button', { name: 'Clear', exact: true }).press('Enter');
    await expect(status).toContainText(`H·e = ${'0'.repeat(rows.length)}`);
    await expect(status).not.toContainText('a valid solution');
    const { violations } = await new AxeBuilder({ page })
      .include('details.hand-decode')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(violations).toEqual([]);
  });
}
