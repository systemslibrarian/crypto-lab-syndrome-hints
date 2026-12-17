import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the last unrevealed coordinate is distinct from fully revealed support', async ({ page }) => {
  await page.goto('.');
  const why = page.getByRole('complementary', { name: 'Why it matters' });
  await expect(why).toContainText('Every hint in the main slider reveals a nonzero error position');
  await expect(why).toContainText('Reading w arbitrary coordinates may leave nonzero positions unknown');
  await expect(page.locator('[aria-labelledby=intro-h]')).toContainText('A separate panel models the information in a noisy reading');
  const slider = page.locator('#hint-slider');
  const max = Number(await slider.getAttribute('max'));
  expect(max).toBe(11);
  const meter = page.locator('[aria-labelledby=attack-h] .meter-badge').first();
  const status = page.locator('#work-chart-desc');
  const errorRow = page.getByRole('group', { name: /The error vector/ });
  const unknownBits = errorRow.getByRole('img', { name: /unknown to the attacker/ });
  const inferredZeros = errorRow.getByRole('img', { name: /zero inferred from the known weight/ });
  await slider.fill(String(max - 1));
  await expect(unknownBits).toHaveCount(64 - (max - 1));
  await expect(page.locator('#hint-slider-2')).toHaveValue(String(max - 1));
  await expect(meter).toContainText('SUPPORT PARTLY REVEALED');
  await expect(status).toContainText('1 support coordinate remains unknown');
  await slider.fill(String(max));
  await expect(meter).toContainText('SUPPORT FULLY REVEALED');
  await expect(status).toContainText('same modelled work');
  const faq = page.locator('.faq-item').filter({ hasText: 'Is Stern really different from Prange' });
  await expect(faq).toContainText('The chart can show equal work estimates as hints accumulate.');
  const explanation = page.locator('details').filter({ has: page.getByText('How Stern differs from Prange (the mechanism)', { exact: true }) });
  await explanation.locator('summary').click();
  await expect(explanation).toContainText('or whether the estimates agree');
  await expect(status).toContainText('No support coordinates remain unknown');
  await expect(unknownBits).toHaveCount(0);
  await expect(inferredZeros).toHaveCount(64 - max);
  await slider.fill(String(max - 1));
  await expect(unknownBits).toHaveCount(64 - (max - 1));
  await expect(inferredZeros).toHaveCount(0);
});

test('the chart explains when a measured dot is absent and when a batch repeats', async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 844 });
  await page.goto('.');
  const caption = page.locator('#work-chart-cap');
  await expect(caption).toContainText('log₂ of teaching work units');
  await expect(caption).toContainText('They do not count individual bit operations.');
  await expect(caption).toContainText('The chart omits measured dots when every support position is already known.');
  await expect(caption).toContainText('Rerunning the same algorithm and hint count reuses the same 15 seeds.');
  const chart = page.locator('section[aria-labelledby="curve-h"]');
  await expect(chart.locator('svg text').filter({ hasText: 'log₂ work units' })).toBeVisible();
  await chart.getByRole('slider').press('End');
  await expect(page.locator('#work-chart-desc')).toContainText('No support coordinates remain unknown');
  await chart.locator('details summary').press('Enter');
  const rows = chart.getByRole('row');
  const finalCells = rows.last().getByRole('cell');
  await expect(finalCells.nth(0)).toHaveText('11');
  await expect(finalCells.nth(1)).toHaveText('53, 0');
  // The model's displayed floor is log2(40 × 40), rounded to one decimal.
  const floor = Math.log2(40 ** 2).toFixed(1);
  await expect(finalCells.nth(2)).toHaveText(floor);
  await expect(finalCells.nth(3)).toHaveText(floor);
  await expect(finalCells.nth(4)).toHaveText('—');
  await expect(finalCells.nth(5)).toHaveText('—');
});

test('the noisy-weight slider reports an information bound with explicit assumptions', async ({ page }) => {
  await page.goto('.');
  const noise = page.locator('#noise-slider');
  const reading = page.locator('#noise-out');
  const panel = page.locator('[aria-labelledby=approx-h]');
  await expect(panel).toContainText('studies the case where the number of ones in a block is known');
  await expect(panel).toContainText('An exact count generally leaves their positions uncertain');
  await expect(panel).toContainText('averaged over all possible noisy readings');
  await expect(panel).toContainText('prior entropy is only about 2.333 bits');
  await expect(panel).toContainText('gives about 1.333 bits of information');
  await expect(reading).toHaveAttribute('role', 'status');
  await expect(panel.getByRole('link', { name: 'Information-Set Decoding with Hints' }))
    .toHaveAttribute('href', 'https://doi.org/10.1007/978-3-030-98365-9_4');
  await noise.fill('0');
  await expect(reading).toContainText('upper bound of about 2.8 bits');
  await noise.fill('10');
  await expect(reading).toContainText('upper bound of about 1.8 bits');
  await expect(reading).toContainText('1.0 bits of average remaining uncertainty');
  await expect(noise).toHaveAttribute('aria-valuetext', '1.0 bits of average remaining uncertainty');
  await noise.fill('28');
  await expect(reading).toContainText('upper bound of about 0.007 bits');
  await noise.press('End');
  await expect(noise).toHaveAttribute('aria-valuetext', 'Maximum uncertainty, about 2.807 bits');
  await expect(reading).toContainText('upper bound of about 0.0 bits');
  await noise.press('Home');
  await expect(reading).toContainText('upper bound of about 2.8 bits');

  await expect(page.locator('[aria-labelledby=approx-h]')).toContainText('The bound does not predict decoding work');
  const reference = page.locator('[aria-labelledby=ref-h]');
  await reference.getByText('Sources', { exact: true }).click();
  await expect(reference).toContainText('studies known error locations and exact subblock weights');
  await expect(reference).toContainText('The separate noisy-weight slider bounds information about a weight and does not run a decoder.');
  await expect(reference.getByRole('link', { name: 'CBCrypto proceedings' }))
    .toHaveAttribute('href', 'https://doi.org/10.1007/978-3-030-98365-9_4');
  const { violations } = await new AxeBuilder({page}).include('[aria-labelledby=approx-h]').include('[aria-labelledby=curve-h]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(violations).toEqual([]);
});
