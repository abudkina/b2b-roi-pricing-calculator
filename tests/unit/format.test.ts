import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatMonths,
  formatByType,
  easeOutCubic,
} from '../../src/utils/format';

describe('форматирование', () => {
  it('форматирует валюту по-русски', () => {
    expect(formatCurrency(12345, '$')).toMatch(/\$/);
    expect(formatCurrency(12345, '$')).toMatch(/12/);
    expect(formatCurrency(-100, '$')).toContain('−');
  });

  it('форматирует проценты и месяцы', () => {
    expect(formatPercent(120)).toBe('120%');
    expect(formatMonths(999)).toBe('не окупается');
    expect(formatMonths(0.5)).toBe('менее месяца');
    expect(formatMonths(3.2)).toContain('мес');
  });

  it('выбирает формат по типу', () => {
    expect(formatByType(10, 'percent')).toBe('10%');
    expect(formatByType(1000, 'currency', '$')).toContain('$');
    expect(formatNumber(12.34, 1)).toMatch(/12/);
  });

  it('easeOutCubic на границах', () => {
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });
});
