import { describe, it, expect } from 'vitest';
import { calculate, buildVariables, calculateSafe } from '../../src/engine/calculator';
import configJson from '../../src/data/calculator-config.json';
import type { CalculatorConfig, Answers } from '../../src/types';

const config = configJson as CalculatorConfig;

const baseAnswers: Answers = {
  industry: 'saas',
  companySize: 'medium',
  hasSupportTeam: 'yes',
  ticketsPerMonth: 2000,
  avgHandleMinutes: 8,
  peakSeason: false,
  agentsCount: 10,
  avgSalary: 1200,
  toolsCost: 350,
  automationRate: 45,
  deflectionBoost: 20,
  botMonthlyCost: 499,
  implementationCost: 3000,
};

describe('калькулятор ROI', () => {
  it('собирает переменные из ответов', () => {
    const vars = buildVariables(config, baseAnswers);
    expect(vars.industryFactor).toBe(1.05);
    expect(vars.sizeFactor).toBe(1);
    expect(vars.tickets).toBe(2000);
    expect(vars.agents).toBe(10);
    expect(vars.autoRate).toBe(45);
  });

  it('берёт agents из поля совмещения ролей', () => {
    const vars = buildVariables(config, {
      ...baseAnswers,
      hasSupportTeam: 'no',
      agentsCountShared: 4,
    });
    expect(vars.agents).toBe(4);
  });

  it('считает положительную годовую экономию для типового сценария', () => {
    const result = calculate(config, baseAnswers);
    expect(result.heroValue).toBeGreaterThan(0);
    expect(result.values.monthlySavingsNet).toBeDefined();
    expect(result.values.roiPercent).toBeGreaterThan(0);
    expect(result.values.paybackMonths).toBeLessThan(999);
    expect(result.chartData.length).toBe(2);
    expect(result.breakdown.length).toBeGreaterThan(5);
  });

  it('учитывает сезонные пики', () => {
    const without = calculate(config, baseAnswers);
    const withPeak = calculate(config, {
      ...baseAnswers,
      peakSeason: true,
      peakMultiplier: 2,
    });
    expect(withPeak.values.effectiveTickets).toBeGreaterThan(
      without.values.effectiveTickets!,
    );
  });

  it('возвращает безопасную ошибку при битой формуле', () => {
    const broken: CalculatorConfig = {
      ...config,
      formulas: [
        {
          id: 'broken',
          label: 'Сломанная',
          expression: 'это не формула (((',
        },
      ],
      heroFormulaId: 'broken',
    };
    const outcome = calculateSafe(broken, baseAnswers);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.error).toContain('Ошибка расчёта');
    }
  });

  it('считает срок окупаемости как «не окупается» при нулевой экономии', () => {
    const result = calculate(config, {
      ...baseAnswers,
      automationRate: 10,
      botMonthlyCost: 50000,
      implementationCost: 100000,
      ticketsPerMonth: 50,
      avgHandleMinutes: 1,
      avgSalary: 200,
    });
    expect(result.values.paybackMonths).toBe(999);
  });
});
