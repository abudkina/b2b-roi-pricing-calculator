import type { FieldCondition, Answers, FieldDefinition } from '../types';

/** Проверка условия показа поля */
export function evaluateCondition(
  condition: FieldCondition,
  answers: Answers,
): boolean {
  const raw = answers[condition.fieldId];

  switch (condition.operator) {
    case 'truthy':
      return Boolean(raw) && raw !== 'no' && raw !== 0;
    case 'eq':
      return raw === condition.value;
    case 'neq':
      return raw !== condition.value;
    case 'gt':
      return Number(raw) > Number(condition.value);
    case 'gte':
      return Number(raw) >= Number(condition.value);
    case 'lt':
      return Number(raw) < Number(condition.value);
    case 'lte':
      return Number(raw) <= Number(condition.value);
    case 'in': {
      const list = Array.isArray(condition.value) ? condition.value : [];
      return list.includes(String(raw));
    }
    default:
      return true;
  }
}

export function isFieldVisible(
  field: FieldDefinition,
  answers: Answers,
): boolean {
  if (!field.conditions || field.conditions.length === 0) return true;
  return field.conditions.every((c) => evaluateCondition(c, answers));
}

export function getVisibleFields(
  fields: FieldDefinition[],
  answers: Answers,
): FieldDefinition[] {
  return fields.filter((f) => isFieldVisible(f, answers));
}
