import type { Answers, CalculatorConfig, CalculationResult } from '../types';
import { calculateSafe } from '../engine/calculator';
import { logger } from '../utils/logger';
import type { WorkerRequest, WorkerResponse } from '../workers/calc.worker';

/** Запуск расчёта в Web Worker с фолбэком на основной поток */
export function runCalculation(
  config: CalculatorConfig,
  answers: Answers,
): Promise<CalculationResult> {
  if (typeof Worker === 'undefined') {
    return Promise.resolve(runOnMain(config, answers));
  }

  return new Promise((resolve, reject) => {
    try {
      const worker = new Worker(
        new URL('../workers/calc.worker.ts', import.meta.url),
        { type: 'module' },
      );

      const id = `calc-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const timeout = window.setTimeout(() => {
        worker.terminate();
        logger.warn('Таймаут воркера, расчёт на основном потоке');
        try {
          resolve(runOnMain(config, answers));
        } catch (error) {
          reject(error);
        }
      }, 8000);

      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        window.clearTimeout(timeout);
        worker.terminate();
        const data = event.data;
        if (data.id !== id) return;
        if (data.type === 'result') {
          resolve(data.result);
        } else {
          reject(new Error(data.error));
        }
      };

      worker.onerror = (err) => {
        window.clearTimeout(timeout);
        worker.terminate();
        logger.warn('Воркер недоступен, расчёт на основном потоке', err);
        try {
          resolve(runOnMain(config, answers));
        } catch (error) {
          reject(error);
        }
      };

      const request: WorkerRequest = {
        type: 'calculate',
        id,
        config,
        answers,
      };
      worker.postMessage(request);
    } catch (error) {
      logger.warn('Не удалось создать воркер', error);
      try {
        resolve(runOnMain(config, answers));
      } catch (e) {
        reject(e);
      }
    }
  });
}

function runOnMain(
  config: CalculatorConfig,
  answers: Answers,
): CalculationResult {
  const outcome = calculateSafe(config, answers);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.result;
}
