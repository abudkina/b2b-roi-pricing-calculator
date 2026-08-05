/** Форматирование чисел и валюты для русского UI */

export function formatCurrency(value: number, symbol = '$'): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: abs >= 100 ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(abs);
  const sign = value < 0 ? '−' : '';
  return `${sign}${symbol}${formatted}`;
}

export function formatNumber(value: number, digits = 1): string {
  return new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${formatNumber(value, 0)}%`;
}

export function formatMonths(value: number): string {
  if (value >= 999) return 'не окупается';
  if (value < 1) return 'менее месяца';
  return `${formatNumber(value, 1)} мес.`;
}

export function formatByType(
  value: number,
  format?: 'currency' | 'number' | 'percent' | 'months',
  symbol = '$',
): string {
  switch (format) {
    case 'currency':
      return formatCurrency(value, symbol);
    case 'percent':
      return formatPercent(value);
    case 'months':
      return formatMonths(value);
    default:
      return formatNumber(value, 1);
  }
}

/** Плавная интерполяция для анимации счётчика */
export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
