import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const fontSize of [16, 32]) {
  test(`the strip marks the inspected exhibit at a ${fontSize}px root font`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto('.');
    await page.addStyleTag({ content: `html { font-size: ${fontSize}px; }` });
    const strip = page.getByRole('navigation', { name: 'Exhibits', exact: true });
    const inspect = strip.getByRole('link', { name: 'Inspect the instance' });
    await inspect.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#exhibit-3$/);
    await expect(inspect).toHaveAttribute('aria-current', 'true');
    await expect(strip.locator('[aria-current="true"]')).toHaveCount(1);
    const matrix = page.getByRole('table', { name: /Parity-check matrix H/ });
    await expect(matrix).toHaveAccessibleName(/A middle dot represents 0/);
    await expect(matrix.getByRole('cell', { name: '0', exact: true }).first()).toBeAttached();
    const scan = await new AxeBuilder({ page }).include('.exhibit-strip')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(scan.violations).toEqual([]);
  });
}
