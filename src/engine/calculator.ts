import { create, all } from 'mathjs';
import type {
  Answers,
  CalculatorConfig,
  CalculationResult,
  FormulaDefinition,
} from '../types';
import { getVisibleFields } from './branching';
import { logger } from '../utils/logger';

// Math.js: только числовые выражения; категории резолвим заранее
const math = create(all as Parameters<typeof create>[0], {
  number: 'number',
  precision: 64,
});

const INDUSTRY_FACTORS: Record<string, number> = {
  ecommerce: 1.15,
  saas: 1.05,
  finance: 1.2,
  telecom: 1.1,
  other: 1,
};

const SIZE_FACTORS: Record<string, number> = {
  small: 0.95,
  medium: 1,
  large: 1.08,
};

/** Маппинг ответов формы → числовые переменные формул */
export function buildVariables(
  config: CalculatorConfig,
  answers: Answers,
): Record<string, number | boolean> {
  const industry = String(answers.industry ?? 'other');
  const size = String(answers.companySize ?? 'medium');

  const vars: Record<string, number | boolean> = {
    industryFactor: INDUSTRY_FACTORS[industry] ?? 1,
    sizeFactor: SIZE_FACTORS[size] ?? 1,
    peakFlag: Boolean(answers.peakSeason) ? 1 : 0,
    peakMult: Number(answers.peakMultiplier ?? 1.5),
    tickets: Number(answers.ticketsPerMonth ?? 0),
    handleMinutes: Number(answers.avgHandleMinutes ?? 0),
    salary: Number(answers.avgSalary ?? 0),
    tools: Number(answers.toolsCost ?? 0),
    autoRate: Number(answers.automationRate ?? 0),
    speedBoost: Number(answers.deflectionBoost ?? 0),
    botCost: Number(answers.botMonthlyCost ?? 0),
    implCost: Number(answers.implementationCost ?? 0),
    agents: 0,
  };

  for (const step of config.steps) {
    for (const field of getVisibleFields(step.fields, answers)) {
      if (!field.variable) continue;
      if (field.variable === 'industry' || field.variable === 'size') continue;

      const val = answers[field.id];
      if (typeof val === 'boolean') {
        vars[field.variable] = val ? 1 : 0;
      } else if (typeof val === 'number') {
        vars[field.variable] = val;
      } else if (val !== undefined && val !== '') {
        const num = Number(val);
        if (Number.isFinite(num)) vars[field.variable] = num;
      }
    }
  }

  if (answers.agentsCount !== undefined && answers.hasSupportTeam === 'yes') {
    vars.agents = Number(answers.agentsCount);
  }
  if (answers.agentsCountShared !== undefined && answers.hasSupportTeam === 'no') {
    vars.agents = Number(answers.agentsCountShared);
  }

  return vars;
}

function safeEval(
  expression: string,
  scope: Record<string, number | boolean>,
): number {
  try {
    const result = math.evaluate(expression, scope);
    const num = typeof result === 'number' ? result : Number(result);
    if (!Number.isFinite(num)) {
      logger.warn('Формула вернула нечисловое значение', { expression, result });
      return 0;
    }
    return num;
  } catch (error) {
    logger.error('Ошибка вычисления формулы', { expression, error });
    throw new Error('Ошибка расчёта: не удалось вычислить выражение');
  }
}

/** Последовательный расчёт всех формул с накоплением scope */
export function calculate(
  config: CalculatorConfig,
  answers: Answers,
): CalculationResult {
  const scope: Record<string, number | boolean> = { ...buildVariables(config, answers) };
  const values: Record<string, number> = {};

  // Предзаполняем факторы, если формулы их переопределят — перезапишутся
  values.industryFactor = Number(scope.industryFactor);
  values.sizeFactor = Number(scope.sizeFactor);

  for (const formula of config.formulas) {
    // Пропускаем категориальные формулы — значения уже в scope
    if (formula.id === 'industryFactor' || formula.id === 'sizeFactor') {
      values[formula.id] = Number(scope[formula.id] ?? 1);
      continue;
    }

    const value = safeEval(formula.expression, scope);
    values[formula.id] = value;
    scope[formula.id] = value;
  }

  const heroFormula = config.formulas.find((f) => f.id === config.heroFormulaId);
  const heroValue = values[config.heroFormulaId] ?? 0;

  const breakdown = config.formulas
    .filter((f) => shouldShowInBreakdown(f))
    .map((f) => ({
      id: f.id,
      label: f.label,
      value: values[f.id] ?? 0,
      unit: f.unit,
      format: f.format,
      highlight: f.highlight,
    }));

  const chartData = config.charts.map((chart) => ({
    id: chart.id,
    title: chart.title,
    type: chart.type,
    labels:
      chart.labels ??
      chart.seriesKeys.map((k) => {
        const f = config.formulas.find((x) => x.id === k);
        return f?.label ?? k;
      }),
    values: chart.seriesKeys.map((k) => {
      if (k === 'botCost') return Number(scope.botCost ?? 0);
      return values[k] ?? 0;
    }),
  }));

  return {
    values,
    heroValue,
    heroLabel: heroFormula?.label ?? 'Экономия за год',
    breakdown,
    chartData,
  };
}

function shouldShowInBreakdown(f: FormulaDefinition): boolean {
  const hidden = new Set(['industryFactor', 'sizeFactor', 'hourlyRate']);
  return !hidden.has(f.id);
}

export function calculateSafe(
  config: CalculatorConfig,
  answers: Answers,
): { ok: true; result: CalculationResult } | { ok: false; error: string } {
  try {
    const result = calculate(config, answers);
    return { ok: true, result };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Неизвестная ошибка расчёта';
    return { ok: false, error: message };
  }
}
