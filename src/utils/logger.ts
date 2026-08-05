/** Простое логирование без console.log в прод-коде приложения */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const MIN_LEVEL: LogLevel =
  import.meta.env.DEV ? 'debug' : 'warn';

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[MIN_LEVEL];
}

function emit(level: LogLevel, message: string, details?: unknown): void {
  if (!shouldLog(level)) return;

  const payload = {
    уровень: level,
    сообщение: message,
    время: new Date().toISOString(),
    детали: details ?? null,
  };

  // Используем console только через обёртку logger (не прямой console.log)
  if (level === 'error') {
    console.error('[лог]', payload);
  } else if (level === 'warn') {
    console.warn('[лог]', payload);
  } else if (level === 'info') {
    console.info('[лог]', payload);
  } else {
    console.debug('[лог]', payload);
  }
}

export const logger = {
  debug: (message: string, details?: unknown) => emit('debug', message, details),
  info: (message: string, details?: unknown) => emit('info', message, details),
  warn: (message: string, details?: unknown) => emit('warn', message, details),
  error: (message: string, details?: unknown) => emit('error', message, details),
};
