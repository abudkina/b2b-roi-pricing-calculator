import { describe, it, expect } from 'vitest';
import {
  validateField,
  validateStepFields,
  isValidHttpUrl,
  validateImageFile,
} from '../../src/utils/validation';
import type { FieldDefinition } from '../../src/types';

describe('валидация', () => {
  const numberField: FieldDefinition = {
    id: 'tickets',
    type: 'number',
    label: 'Обращения',
    required: true,
    min: 10,
    max: 1000,
  };

  it('требует обязательное поле', () => {
    const err = validateField(numberField, undefined);
    expect(err?.message).toContain('Заполните поле');
  });

  it('проверяет минимум и максимум', () => {
    expect(validateField(numberField, 5)?.message).toContain('Минимальное');
    expect(validateField(numberField, 2000)?.message).toContain('Максимальное');
    expect(validateField(numberField, 50)).toBeNull();
  });

  it('проверяет email', () => {
    const emailField: FieldDefinition = {
      id: 'email',
      type: 'email',
      label: 'Почта',
    };
    expect(validateField(emailField, 'не-почта')?.message).toContain('корректный');
    expect(validateField(emailField, 'a@b.ru')).toBeNull();
  });

  it('валидирует шаг целиком', () => {
    const errors = validateStepFields([numberField], { tickets: 5 });
    expect(errors).toHaveLength(1);
  });

  it('проверяет URL', () => {
    expect(isValidHttpUrl('https://formspree.io/f/xxx')).toBe(true);
    expect(isValidHttpUrl('ftp://x')).toBe(false);
    expect(isValidHttpUrl('не url')).toBe(false);
  });

  it('проверяет файл изображения', () => {
    const ok = new File(['abc'], 'logo.png', { type: 'image/png' });
    expect(validateImageFile(ok)).toBeNull();

    const bad = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(bad)).toContain('Допустимы только');

    const empty = new File([], 'empty.png', { type: 'image/png' });
    expect(validateImageFile(empty)).toContain('пустой');
  });
});
