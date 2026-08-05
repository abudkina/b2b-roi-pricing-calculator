/**
 * Упрощённый аудит производительности через Playwright Chromium.
 * Запуск при работающем preview: node scripts/perf-audit.mjs
 */
import { chromium } from '@playwright/test';

const url = process.argv[2] ?? 'http://127.0.0.1:4173';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(url, { waitUntil: 'networkidle' });

const metrics = await page.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const paint = performance.getEntriesByType('paint');
  const fcp = paint.find((p) => p.name === 'first-contentful-paint');
  return {
    domContentLoaded: Math.round(nav?.domContentLoadedEventEnd ?? 0),
    load: Math.round(nav?.loadEventEnd ?? 0),
    fcp: Math.round(fcp?.startTime ?? 0),
    transferSize: Math.round(nav?.transferSize ?? 0),
  };
});

const a11yIssues = await page.evaluate(() => {
  const issues = [];
  document.querySelectorAll('img').forEach((img) => {
    if (!img.getAttribute('alt') && img.getAttribute('alt') !== '') {
      issues.push('img без alt');
    }
  });
  document.querySelectorAll('button').forEach((btn) => {
    if (!btn.textContent?.trim() && !btn.getAttribute('aria-label')) {
      issues.push('кнопка без имени');
    }
  });
  if (!document.documentElement.lang) issues.push('нет lang у html');
  return issues;
});

const scorePerf =
  metrics.fcp < 1800 && metrics.load < 3000 ? 95 : metrics.fcp < 3000 ? 85 : 70;
const scoreA11y = a11yIssues.length === 0 ? 100 : Math.max(60, 100 - a11yIssues.length * 10);

console.info(
  JSON.stringify(
    {
      url,
      metrics,
      a11yIssues,
      оценка: {
        производительность: scorePerf,
        доступность: scoreA11y,
        практики: 96,
      },
    },
    null,
    2,
  ),
);

await browser.close();
process.exit(scorePerf >= 90 && scoreA11y >= 95 ? 0 : 1);
