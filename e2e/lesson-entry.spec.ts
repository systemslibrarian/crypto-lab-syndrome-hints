import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const width of [390, 1280]) {
  test(`skip link focuses the lesson at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('.');

    const lesson = page.getByRole('main');
    const skipLink = page.getByRole('link', { name: 'Skip to content', exact: true });
    await expect(skipLink).toHaveCount(1);
    await page.keyboard.press('Tab');
    await expect(skipLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(lesson).toBeFocused();
    await expect(lesson.getByRole('heading', { name: 'Syndrome Hints', level: 1 })).toBeInViewport();

    await page.keyboard.press('Tab');
    await expect(lesson.locator(':focus')).toHaveCount(1);

    const scan = await new AxeBuilder({ page })
      .include('.cl-skip-link')
      .include('.cl-hero')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(scan.violations).toEqual([]);
  });
}
