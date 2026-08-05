/** Типы конфигурации и результатов калькулятора ROI */

export type FieldType =
  | 'number'
  | 'select'
  | 'radio'
  | 'range'
  | 'text'
  | 'email'
  | 'checkbox';

export interface FieldOption {
  value: string;
  label: string;
}

/** Условие показа поля: зависит от ответа на другое поле */
export interface FieldCondition {
  fieldId: string;
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'truthy';
  value?: string | number | boolean | string[];
}

export interface FieldDefinition {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  help?: string;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: FieldOption[];
  defaultValue?: string | number | boolean;
  conditions?: FieldCondition[];
  /** Ключ переменной для формул Math.js */
  variable?: string;
}

export interface StepDefinition {
  id: string;
  title: string;
  description?: string;
  fields: FieldDefinition[];
}

export interface FormulaDefinition {
  id: string;
  label: string;
  expression: string;
  unit?: string;
  format?: 'currency' | 'number' | 'percent' | 'months';
  highlight?: boolean;
  chartSeries?: boolean;
}

export interface ChartDefinition {
  id: string;
  title: string;
  type: 'bar' | 'line' | 'doughnut';
  seriesKeys: string[];
  labels?: string[];
}

export interface CalculatorConfig {
  id: string;
  title: string;
  subtitle: string;
  brandName: string;
  currency: string;
  currencySymbol: string;
  steps: StepDefinition[];
  formulas: FormulaDefinition[];
  charts: ChartDefinition[];
  /** Главная формула для крупного счётчика */
  heroFormulaId: string;
  formspreeEndpoint: string;
  pricingHint: string;
}

export type Answers = Record<string, string | number | boolean>;

export interface CalculationResult {
  values: Record<string, number>;
  heroValue: number;
  heroLabel: string;
  breakdown: Array<{
    id: string;
    label: string;
    value: number;
    unit?: string;
    format?: FormulaDefinition['format'];
    highlight?: boolean;
  }>;
  chartData: Array<{
    id: string;
    title: string;
    type: ChartDefinition['type'];
    labels: string[];
    values: number[];
  }>;
}

export interface StoredSession {
  answers: Answers;
  stepIndex: number;
  result: CalculationResult | null;
  updatedAt: string;
}

export interface EmailPayload {
  email: string;
  company?: string;
  name?: string;
  heroValue: number;
  summary: string;
}
