import type { FieldDefinition, Answers } from '../types';
import { validateField } from '../utils/validation';

/** Отрисовка одного динамического поля формы */
export function renderField(
  field: FieldDefinition,
  value: string | number | boolean | undefined,
  onChange: (id: string, value: string | number | boolean) => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'поле';
  wrap.dataset.fieldId = field.id;

  const label = document.createElement('label');
  label.className = 'поле__метка';
  label.htmlFor = `поле-${field.id}`;
  label.textContent = field.label;
  if (field.required) {
    const req = document.createElement('span');
    req.className = 'поле__обязательно';
    req.textContent = ' *';
    req.setAttribute('aria-hidden', 'true');
    label.appendChild(req);
  }
  wrap.appendChild(label);

  if (field.help) {
    const help = document.createElement('p');
    help.className = 'поле__подсказка';
    help.id = `подсказка-${field.id}`;
    help.textContent = field.help;
    wrap.appendChild(help);
  }

  const errorEl = document.createElement('p');
  errorEl.className = 'поле__ошибка';
  errorEl.id = `ошибка-${field.id}`;
  errorEl.setAttribute('role', 'alert');
  errorEl.hidden = true;

  const control = createControl(field, value, onChange, errorEl);
  wrap.appendChild(control);
  wrap.appendChild(errorEl);

  if (field.unit && (field.type === 'number' || field.type === 'range')) {
    const unit = document.createElement('span');
    unit.className = 'поле__единица';
    unit.textContent = field.unit;
    if (field.type === 'range') {
      const row = document.createElement('div');
      row.className = 'поле__диапазон-ряд';
      // переносим control уже добавленный — оставим единицу рядом через CSS :after на range-value
    }
    wrap.appendChild(unit);
  }

  return wrap;
}

function createControl(
  field: FieldDefinition,
  value: string | number | boolean | undefined,
  onChange: (id: string, value: string | number | boolean) => void,
  errorEl: HTMLElement,
): HTMLElement {
  const describedBy = [
    field.help ? `подсказка-${field.id}` : '',
    `ошибка-${field.id}`,
  ]
    .filter(Boolean)
    .join(' ');

  const showError = (val: string | number | boolean) => {
    const err = validateField(field, val);
    if (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  };

  if (field.type === 'select') {
    const select = document.createElement('select');
    select.id = `поле-${field.id}`;
    select.className = 'поле__ввод';
    select.setAttribute('aria-label', field.label);
    if (describedBy) select.setAttribute('aria-describedby', describedBy);
    if (field.required) select.required = true;

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = field.placeholder ?? 'Выберите вариант';
    placeholder.disabled = true;
    placeholder.selected = value === undefined || value === '';
    select.appendChild(placeholder);

    for (const opt of field.options ?? []) {
      const o = document.createElement('option');
      o.value = opt.value;
      o.textContent = opt.label;
      if (String(value) === opt.value) o.selected = true;
      select.appendChild(o);
    }

    select.addEventListener('change', () => {
      onChange(field.id, select.value);
      showError(select.value);
    });
    return select;
  }

  if (field.type === 'radio') {
    const group = document.createElement('div');
    group.className = 'поле__радио-группа';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', field.label);

    for (const opt of field.options ?? []) {
      const id = `поле-${field.id}-${opt.value}`;
      const item = document.createElement('label');
      item.className = 'поле__радио';
      item.htmlFor = id;

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = field.id;
      input.id = id;
      input.value = opt.value;
      input.checked = String(value) === opt.value;
      input.addEventListener('change', () => {
        onChange(field.id, opt.value);
        showError(opt.value);
      });

      const span = document.createElement('span');
      span.textContent = opt.label;
      item.append(input, span);
      group.appendChild(item);
    }
    return group;
  }

  if (field.type === 'checkbox') {
    const item = document.createElement('label');
    item.className = 'поле__чекбокс';
    item.htmlFor = `поле-${field.id}`;

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `поле-${field.id}`;
    input.checked = Boolean(value);
    input.setAttribute('aria-label', field.label);
    input.addEventListener('change', () => {
      onChange(field.id, input.checked);
    });

    const span = document.createElement('span');
    span.textContent = field.label;
    // метка уже сверху — для чекбокса показываем короткий текст
    span.textContent = 'Да';
    item.append(input, span);
    return item;
  }

  if (field.type === 'range') {
    const box = document.createElement('div');
    box.className = 'поле__диапазон';

    const input = document.createElement('input');
    input.type = 'range';
    input.id = `поле-${field.id}`;
    input.className = 'поле__слайдер';
    input.min = String(field.min ?? 0);
    input.max = String(field.max ?? 100);
    input.step = String(field.step ?? 1);
    input.value = String(value ?? field.defaultValue ?? field.min ?? 0);
    input.setAttribute('aria-label', field.label);
    if (describedBy) input.setAttribute('aria-describedby', describedBy);

    const readout = document.createElement('output');
    readout.className = 'поле__значение-слайдера';
    readout.htmlFor = input.id;
    readout.textContent = `${input.value}${field.unit ? ` ${field.unit}` : ''}`;

    input.addEventListener('input', () => {
      const num = Number(input.value);
      readout.textContent = `${input.value}${field.unit ? ` ${field.unit}` : ''}`;
      onChange(field.id, num);
    });

    box.append(input, readout);
    return box;
  }

  const input = document.createElement('input');
  input.id = `поле-${field.id}`;
  input.className = 'поле__ввод';
  input.type =
    field.type === 'email' ? 'email' : field.type === 'number' ? 'number' : 'text';
  input.setAttribute('aria-label', field.label);
  if (describedBy) input.setAttribute('aria-describedby', describedBy);
  if (field.placeholder) input.placeholder = field.placeholder;
  if (field.required) input.required = true;
  if (field.min !== undefined) input.min = String(field.min);
  if (field.max !== undefined) input.max = String(field.max);
  if (field.step !== undefined) input.step = String(field.step);
  if (value !== undefined && value !== null) input.value = String(value);
  else if (field.defaultValue !== undefined) input.value = String(field.defaultValue);

  input.addEventListener('input', () => {
    const val =
      field.type === 'number'
        ? input.value === ''
          ? ''
          : Number(input.value)
        : input.value;
    onChange(field.id, val as string | number);
  });

  input.addEventListener('blur', () => {
    const val =
      field.type === 'number'
        ? input.value === ''
          ? undefined
          : Number(input.value)
        : input.value;
    if (val !== undefined) showError(val);
  });

  return input;
}

export function syncFieldErrors(
  container: HTMLElement,
  fields: FieldDefinition[],
  answers: Answers,
): void {
  for (const field of fields) {
    const err = validateField(field, answers[field.id]);
    const errorEl = container.querySelector(`#ошибка-${field.id}`) as HTMLElement | null;
    if (!errorEl) continue;
    if (err) {
      errorEl.textContent = err.message;
      errorEl.hidden = false;
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }
}
