import './styles/main.css';
import config from './data/calculator-config.json';
import casesJson from './data/cases.json';
import type { CalculatorConfig } from './types';
import type { CaseStudy } from './types/cases';
import { CasesPage } from './ui/CasesPage';
import { logger } from './utils/logger';

function bootstrap(): void {
  const root = document.getElementById('приложение');
  if (!root) {
    logger.error('Корневой элемент #приложение не найден');
    document.body.innerHTML =
      '<p role="alert">Не удалось запустить страницу кейсов. Обновите страницу.</p>';
    return;
  }

  try {
    const page = new CasesPage(
      root,
      config as CalculatorConfig,
      casesJson as unknown as CaseStudy[],
    );
    page.start();
  } catch (error) {
    logger.error('Критическая ошибка страницы кейсов', error);
    root.innerHTML =
      '<p class="сообщение сообщение--ошибка" role="alert">Произошла ошибка при загрузке кейсов. Обновите страницу.</p>';
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
