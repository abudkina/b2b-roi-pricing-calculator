import { test, expect } from '@playwright/test';

test.describe('Калькулятор ROI — критический сценарий', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.goto('/');
  });

  test('проходит мастер и показывает экономию', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'ROI Калькулятор',
    );

    // Шаг 1 — компания
    await page.locator('#поле-industry').selectOption('saas');
    await page.getByLabel('50–250 сотрудников').check();
    await page.getByLabel('Да', { exact: true }).first().check();
    await page.getByRole('button', { name: 'Далее' }).click();

    // Шаг 2 — объём
    await expect(page.getByRole('heading', { name: 'Объём обращений' })).toBeVisible();
    await page.locator('#поле-ticketsPerMonth').fill('2500');
    await page.locator('#поле-avgHandleMinutes').fill('10');
    await page.getByRole('button', { name: 'Далее' }).click();

    // Шаг 3 — затраты
    await expect(page.getByRole('heading', { name: 'Стоимость поддержки' })).toBeVisible();
    await page.locator('#поле-agentsCount').fill('12');
    await page.locator('#поле-avgSalary').fill('1300');
    await page.locator('#поле-toolsCost').fill('400');
    await page.getByRole('button', { name: 'Далее' }).click();

    // Шаг 4 — автоматизация
    await expect(page.getByRole('heading', { name: 'Автоматизация' })).toBeVisible();
    await page.locator('#поле-botMonthlyCost').fill('499');
    await page.locator('#поле-implementationCost').fill('3000');
    await page.getByRole('button', { name: 'Рассчитать экономию' }).click();

    // Результаты
    await expect(page.getByRole('heading', { name: 'Отчёт об экономии' })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator('.герой-цифра')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Скачать PDF' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Отправить отчёт на почту' })).toBeVisible();
  });

  test('показывает ошибку валидации на пустом шаге', async ({ page }) => {
    // industry может иметь пустое значение
    await page.evaluate(() => {
      const sel = document.querySelector('#поле-industry') as HTMLSelectElement | null;
      if (sel) sel.value = '';
    });
    await page.getByRole('button', { name: 'Далее' }).click();
    await expect(page.getByRole('alert').first()).toBeVisible();
  });

  test('условное поле пиков появляется при большом объёме', async ({ page }) => {
    await page.locator('#поле-industry').selectOption('ecommerce');
    await page.getByLabel('До 50 сотрудников').check();
    await page.getByLabel('Нет, совмещают роли').check();
    await page.getByRole('button', { name: 'Далее' }).click();

    await page.locator('#поле-ticketsPerMonth').fill('100');
    await expect(
      page.getByText('Есть сезонные пики нагрузки', { exact: false }),
    ).toHaveCount(0);

    await page.locator('#поле-ticketsPerMonth').fill('800');
    await page.locator('#поле-ticketsPerMonth').dispatchEvent('input');
    await expect(
      page.getByText('Есть сезонные пики нагрузки', { exact: false }),
    ).toBeVisible({ timeout: 5000 });
  });

  test('кнопка «Назад» возвращает на предыдущий шаг', async ({ page }) => {
    await page.locator('#поле-industry').selectOption('finance');
    await page.getByLabel('Более 250 сотрудников').check();
    await page.getByLabel('Да', { exact: true }).first().check();
    await page.getByRole('button', { name: 'Далее' }).click();
    await expect(page.getByRole('heading', { name: 'Объём обращений' })).toBeVisible();
    await page.getByRole('button', { name: 'Назад' }).click();
    await expect(page.getByRole('heading', { name: 'О компании' })).toBeVisible();
  });

  test('адаптив 320px — основные элементы видны', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Далее' })).toBeVisible();
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(bodyWidth).toBeLessThanOrEqual(340);
  });
});
