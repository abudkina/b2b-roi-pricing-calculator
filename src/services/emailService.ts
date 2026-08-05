import type { EmailPayload } from '../types';
import { isValidHttpUrl } from '../utils/validation';
import { logger } from '../utils/logger';

export interface EmailSendResult {
  ok: boolean;
  message: string;
}

/** Отправка результатов через Formspree (без API-ключей на клиенте) */
export async function sendResultsEmail(
  endpoint: string,
  payload: EmailPayload,
): Promise<EmailSendResult> {
  if (!isValidHttpUrl(endpoint)) {
    return {
      ok: false,
      message: 'Адрес сервиса отправки указан некорректно',
    };
  }

  if (!payload.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(payload.email)) {
    return {
      ok: false,
      message: 'Укажите корректный email для отправки отчёта',
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: payload.email,
        _replyto: payload.email,
        компания: payload.company ?? '',
        имя: payload.name ?? '',
        экономия: payload.heroValue,
        сводка: payload.summary,
        тема: 'Отчёт ROI-калькулятора',
      }),
    });

    if (!response.ok) {
      logger.warn('Formspree вернул ошибку', { status: response.status });
      if (response.status === 404 || response.status === 403) {
        return {
          ok: false,
          message:
            'Сервис отправки не настроен. Укажите свой Formspree-эндпоинт в конфигурации или скачайте PDF.',
        };
      }
      return {
        ok: false,
        message: 'Не удалось отправить письмо. Проверьте соединение и попробуйте снова.',
      };
    }

    return {
      ok: true,
      message: 'Отчёт отправлен на указанный email. Проверьте входящие и папку «Спам».',
    };
  } catch (error) {
    logger.error('Сеть недоступна при отправке email', error);
    return {
      ok: false,
      message:
        'Сервис отправки недоступен. Скачайте PDF и отправьте его самостоятельно.',
    };
  }
}
