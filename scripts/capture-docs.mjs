import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const base = 'http://127.0.0.1:5173';

await mkdir(docs, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

await page.goto(base, { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear());
await page.goto(base, { waitUntil: 'networkidle' });
await page.locator('#поле-industry').selectOption('saas');
await page.getByLabel('50–250 сотрудников').check();
await page.getByLabel('Да', { exact: true }).first().check();
await page.screenshot({ path: join(docs, 'screenshot-wizard.png'), fullPage: true });

await page.getByRole('button', { name: 'Далее' }).click();
await page.locator('#поле-ticketsPerMonth').fill('2500');
await page.locator('#поле-avgHandleMinutes').fill('10');
await page.getByRole('button', { name: 'Далее' }).click();
await page.locator('#поле-agentsCount').fill('12');
await page.locator('#поле-avgSalary').fill('1300');
await page.locator('#поле-toolsCost').fill('400');
await page.getByRole('button', { name: 'Далее' }).click();
await page.locator('#поле-botMonthlyCost').fill('499');
await page.locator('#поле-implementationCost').fill('3000');
await page.getByRole('button', { name: 'Рассчитать экономию' }).click();
await page.getByRole('heading', { name: 'Отчёт об экономии' }).waitFor({ timeout: 15000 });
await page.waitForTimeout(1800);
await page.screenshot({ path: join(docs, 'screenshot-results.png'), fullPage: true });

await browser.close();
console.info('Скриншоты сохранены');
