import { describe, it, expect } from 'vitest';
import { evaluateCondition, isFieldVisible, getVisibleFields } from '../../src/engine/branching';
import type { FieldDefinition } from '../../src/types';

describe('ветвление форм', () => {
  it('проверяет оператор eq', () => {
    expect(
      evaluateCondition(
        { fieldId: 'hasSupportTeam', operator: 'eq', value: 'yes' },
        { hasSupportTeam: 'yes' },
      ),
    ).toBe(true);
    expect(
      evaluateCondition(
        { fieldId: 'hasSupportTeam', operator: 'eq', value: 'yes' },
        { hasSupportTeam: 'no' },
      ),
    ).toBe(false);
  });

  it('проверяет оператор gte и truthy', () => {
    expect(
      evaluateCondition(
        { fieldId: 'tickets', operator: 'gte', value: 500 },
        { tickets: 800 },
      ),
    ).toBe(true);
    expect(
      evaluateCondition(
        { fieldId: 'peakSeason', operator: 'truthy' },
        { peakSeason: true },
      ),
    ).toBe(true);
    expect(
      evaluateCondition(
        { fieldId: 'peakSeason', operator: 'truthy' },
        { peakSeason: false },
      ),
    ).toBe(false);
  });

  it('проверяет оператор in', () => {
    expect(
      evaluateCondition(
        { fieldId: 'industry', operator: 'in', value: ['saas', 'finance'] },
        { industry: 'saas' },
      ),
    ).toBe(true);
  });

  it('фильтрует видимые поля', () => {
    const fields: FieldDefinition[] = [
      {
        id: 'peakSeason',
        type: 'checkbox',
        label: 'Пики',
        conditions: [{ fieldId: 'ticketsPerMonth', operator: 'gte', value: 500 }],
      },
      {
        id: 'peakMultiplier',
        type: 'range',
        label: 'Множитель',
        conditions: [{ fieldId: 'peakSeason', operator: 'truthy' }],
      },
    ];

    expect(getVisibleFields(fields, { ticketsPerMonth: 100 }).map((f) => f.id)).toEqual([]);
    expect(
      getVisibleFields(fields, { ticketsPerMonth: 600, peakSeason: false }).map((f) => f.id),
    ).toEqual(['peakSeason']);
    expect(
      isFieldVisible(fields[1]!, { ticketsPerMonth: 600, peakSeason: true }),
    ).toBe(true);
  });
});
