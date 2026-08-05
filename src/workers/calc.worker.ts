import type { Answers, CalculatorConfig, CalculationResult } from '../types';
import { calculateSafe } from '../engine/calculator';

export type WorkerRequest = {
  type: 'calculate';
  id: string;
  config: CalculatorConfig;
  answers: Answers;
};

export type WorkerResponse =
  | { type: 'result'; id: string; result: CalculationResult }
  | { type: 'error'; id: string; error: string };

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type !== 'calculate') return;

  const outcome = calculateSafe(msg.config, msg.answers);
  if (outcome.ok) {
    const response: WorkerResponse = {
      type: 'result',
      id: msg.id,
      result: outcome.result,
    };
    self.postMessage(response);
  } else {
    const response: WorkerResponse = {
      type: 'error',
      id: msg.id,
      error: outcome.error,
    };
    self.postMessage(response);
  }
};
