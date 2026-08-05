import './styles/main.css';
import config from './data/calculator-config.json';
import type { CalculatorConfig } from './types';
import { App } from './ui/App';
import { logger } from './utils/logger';

function bootstrap(): void {
  const root = document.getElementById('приложение');
  if (!root) {
    logger.error('Корневой элемент #приложение не найден');
    document.body.innerHTML =
      '<p role="alert">Не удалось запустить приложение. Обновите страницу.</p>';
    return;
  }

  try {
    const app = new App(root, config as CalculatorConfig);
    app.start();
    logger.info('Приложение запущено');
  } catch (error) {
    logger.error('Критическая ошибка запуска', error);
    root.innerHTML =
      '<p class="сообщение сообщение--ошибка" role="alert">Произошла ошибка при запуске. Обновите страницу.</p>';
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
