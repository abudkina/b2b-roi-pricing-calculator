import { test, expect } from '@playwright/test';

test.describe('Страница кейсов', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/cases.html');
  });

  test('показывает заголовок, график сравнения и карточки кейсов', async ({ page }) => {
    await expect(
      page.getByRole('heading', { level: 1, name: 'Кейсы и примеры расчётов' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Сравнение годовой экономии по кейсам' }),
    ).toBeVisible();
    await expect(page.getByRole('list')).toBeVisible();
    await expect(page.locator('.кейс')).toHaveCount(4);
    await expect(page.getByRole('link', { name: 'Открыть калькулятор' })).toBeVisible();
  });

  test('навигация ведёт на калькулятор', async ({ page }) => {
    await page.getByRole('navigation', { name: 'Основная навигация' })
      .getByRole('link', { name: 'Калькулятор' })
      .click();
    await expect(page).toHaveURL(/index\.html\/?$|\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('ROI Калькулятор');
  });

  test('с калькулятора можно открыть кейсы', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Основная навигация' })
      .getByRole('link', { name: 'Кейсы' })
      .click();
    await expect(page).toHaveURL(/cases\.html/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Кейсы и примеры расчётов' }),
    ).toBeVisible();
  });
});
