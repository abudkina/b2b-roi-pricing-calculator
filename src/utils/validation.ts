import type { FieldDefinition, Answers } from '../types';

export interface ValidationError {
  fieldId: string;
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;

/** Проверка одного поля */
export function validateField(
  field: FieldDefinition,
  value: string | number | boolean | undefined,
): ValidationError | null {
  const empty =
    value === undefined ||
    value === null ||
    value === '' ||
    (typeof value === 'string' && value.trim() === '');

  if (field.required && empty) {
    return { fieldId: field.id, message: `Заполните поле «${field.label}»` };
  }

  if (empty) return null;

  if (field.type === 'email' && typeof value === 'string') {
    if (!EMAIL_RE.test(value.trim())) {
      return {
        fieldId: field.id,
        message: 'Введите корректный адрес электронной почты',
      };
    }
  }

  if (field.type === 'number' || field.type === 'range') {
    const num = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(num)) {
      return {
        fieldId: field.id,
        message: `Поле «${field.label}» должно быть числом`,
      };
    }
    if (field.min !== undefined && num < field.min) {
      return {
        fieldId: field.id,
        message: `Минимальное значение для «${field.label}»: ${field.min}`,
      };
    }
    if (field.max !== undefined && num > field.max) {
      return {
        fieldId: field.id,
        message: `Максимальное значение для «${field.label}»: ${field.max}`,
      };
    }
  }

  if (field.type === 'select' || field.type === 'radio') {
    const allowed = field.options?.map((o) => o.value) ?? [];
    if (typeof value === 'string' && allowed.length && !allowed.includes(value)) {
      return {
        fieldId: field.id,
        message: `Выберите допустимый вариант для «${field.label}»`,
      };
    }
  }

  if (field.type === 'text' && typeof value === 'string' && value.length > 200) {
    return {
      fieldId: field.id,
      message: `Поле «${field.label}» слишком длинное (макс. 200 символов)`,
    };
  }

  return null;
}

/** Валидация набора видимых полей шага */
export function validateStepFields(
  fields: FieldDefinition[],
  answers: Answers,
): ValidationError[] {
  const errors: ValidationError[] = [];
  for (const field of fields) {
    const error = validateField(field, answers[field.id]);
    if (error) errors.push(error);
  }
  return errors;
}

/** Проверка URL (для Formspree и внешних ссылок) */
export function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Проверка файла: формат и размер (для логотипа в PDF) */
export function validateImageFile(file: File): string | null {
  const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
  if (!allowed.includes(file.type)) {
    return 'Допустимы только изображения PNG, JPEG, WEBP или SVG';
  }
  const maxBytes = 2 * 1024 * 1024;
  if (file.size > maxBytes) {
    return 'Размер файла не должен превышать 2 МБ';
  }
  if (file.size === 0) {
    return 'Файл пустой или повреждён';
  }
  return null;
}

export async function readFileAsDataUrl(file: File): Promise<string> {
  const error = validateImageFile(file);
  if (error) throw new Error(error);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Не удалось прочитать файл'));
      }
    };
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.readAsDataURL(file);
  });
}
