import { describe, it, expect } from 'vitest';
import { calculate } from '../../src/engine/calculator';
import { buildCumulativeSavings } from '../../src/ui/CasesPage';
import configJson from '../../src/data/calculator-config.json';
import casesJson from '../../src/data/cases.json';
import type { CalculatorConfig } from '../../src/types';
import type { CaseStudy } from '../../src/types/cases';

const config = configJson as CalculatorConfig;
const cases = casesJson as unknown as CaseStudy[];

describe('кейсы и примеры расчётов', () => {
  it('содержит не меньше трёх готовых сценариев', () => {
    expect(cases.length).toBeGreaterThanOrEqual(3);
  });

  it('каждый кейс даёт положительную годовую экономию', () => {
    for (const study of cases) {
      const result = calculate(config, study.answers);
      expect(result.heroValue, study.id).toBeGreaterThan(0);
      expect(result.values.monthlySavingsNet, study.id).toBeGreaterThan(0);
    }
  });

  it('строит накопительную экономию по месяцам', () => {
    const series = buildCumulativeSavings(1000, 3000);
    expect(series).toEqual([-2000, 0, 3000, 6000, 9000]);
  });
});
