import type {
  Answers,
  CalculatorConfig,
  CalculationResult,
  StoredSession,
} from '../types';
import { getVisibleFields } from '../engine/branching';
import { validateStepFields } from '../utils/validation';
import {
  saveSession,
  loadSession,
  clearSession,
  encodeAnswersToHash,
  decodeAnswersFromHash,
} from '../utils/storage';
import { formatByType, formatCurrency } from '../utils/format';
import { readFileAsDataUrl } from '../utils/validation';
import { assetUrl, brandLogoHtml } from '../utils/paths';
import logoMarkUrl from '../assets/logo-mark.svg';
import { runCalculation } from '../services/calcService';
import { exportReportToPdf } from '../services/pdfExport';
import { sendResultsEmail } from '../services/emailService';
import { logger } from '../utils/logger';
import { renderField, syncFieldErrors } from './fields';
import { AnimatedCounter } from './AnimatedCounter';
import { renderChart } from './charts';

type Screen = 'wizard' | 'results';

export class App {
  private readonly root: HTMLElement;
  private readonly config: CalculatorConfig;
  private answers: Answers = {};
  private stepIndex = 0;
  private screen: Screen = 'wizard';
  private result: CalculationResult | null = null;
  private logoDataUrl: string | null = null;
  private counter: AnimatedCounter | null = null;
  private globalError = '';
  private statusMessage = '';
  private busy = false;

  constructor(root: HTMLElement, config: CalculatorConfig) {
    this.root = root;
    this.config = config;
    this.restore();
  }

  start(): void {
    this.render();
  }

  private restore(): void {
    const fromHash = decodeAnswersFromHash();
    const session = loadSession();

    if (fromHash) {
      this.answers = fromHash as Answers;
      this.stepIndex = 0;
      logger.info('Восстановлены ответы из URL');
    } else if (session) {
      this.answers = session.answers;
      this.stepIndex = session.stepIndex;
      this.result = session.result;
      if (this.result) this.screen = 'results';
      logger.info('Восстановлена сессия из LocalStorage');
    }

    // Значения по умолчанию для видимых полей
    for (const step of this.config.steps) {
      for (const field of step.fields) {
        if (
          this.answers[field.id] === undefined &&
          field.defaultValue !== undefined
        ) {
          this.answers[field.id] = field.defaultValue;
        }
      }
    }
  }

  private persist(): void {
    const session: StoredSession = {
      answers: this.answers,
      stepIndex: this.stepIndex,
      result: this.result,
      updatedAt: new Date().toISOString(),
    };
    saveSession(session);
    encodeAnswersToHash(this.answers);
  }

  private setAnswer(id: string, value: string | number | boolean): void {
    this.answers[id] = value;
    this.persist();

    // Перерисовка только если изменилась видимость полей
    if (this.screen === 'wizard' && this.visibilityMayChange(id)) {
      const activeId = document.activeElement?.id ?? '';
      this.render();
      if (activeId) {
        const el = document.getElementById(activeId);
        if (el && 'focus' in el) (el as HTMLElement).focus();
      }
    }
  }

  private visibilityMayChange(changedId: string): boolean {
    const step = this.currentStep();
    return step.fields.some((f) =>
      f.conditions?.some((c) => c.fieldId === changedId),
    );
  }

  private currentStep() {
    return this.config.steps[this.stepIndex]!;
  }

  private async goNext(): Promise<void> {
    this.globalError = '';
    const step = this.currentStep();
    const visible = getVisibleFields(step.fields, this.answers);
    const errors = validateStepFields(visible, this.answers);

    if (errors.length) {
      this.globalError = 'Исправьте ошибки в форме, прежде чем продолжить';
      this.render();
      syncFieldErrors(
        this.root.querySelector('.мастер__поля') as HTMLElement,
        visible,
        this.answers,
      );
      return;
    }

    if (this.stepIndex < this.config.steps.length - 1) {
      this.stepIndex += 1;
      this.persist();
      this.render();
      return;
    }

    await this.calculateAndShow();
  }

  private goBack(): void {
    this.globalError = '';
    if (this.screen === 'results') {
      this.screen = 'wizard';
      this.render();
      return;
    }
    if (this.stepIndex > 0) {
      this.stepIndex -= 1;
      this.persist();
      this.render();
    }
  }

  private async calculateAndShow(): Promise<void> {
    this.busy = true;
    this.statusMessage = 'Считаем экономию…';
    this.render();

    try {
      this.result = await runCalculation(this.config, this.answers);
      this.screen = 'results';
      this.statusMessage = '';
      this.persist();
    } catch (error) {
      logger.error('Расчёт не удался', error);
      this.globalError =
        error instanceof Error
          ? error.message
          : 'Не удалось выполнить расчёт. Проверьте введённые данные.';
    } finally {
      this.busy = false;
      this.render();
      if (this.screen === 'results' && this.result) {
        const hero = this.root.querySelector('.герой-цифра') as HTMLElement | null;
        if (hero) {
          this.counter?.destroy();
          this.counter = new AnimatedCounter(hero, this.config.currencySymbol);
          void this.counter.animate(this.result.heroValue);
        }
      }
    }
  }

  private resetAll(): void {
    clearSession();
    this.answers = {};
    this.stepIndex = 0;
    this.result = null;
    this.screen = 'wizard';
    this.globalError = '';
    this.statusMessage = '';
    history.replaceState(null, '', window.location.pathname);
    for (const step of this.config.steps) {
      for (const field of step.fields) {
        if (field.defaultValue !== undefined) {
          this.answers[field.id] = field.defaultValue;
        }
      }
    }
    this.render();
  }

  private render(): void {
    this.counter?.destroy();
    this.root.innerHTML = '';
    this.root.appendChild(this.buildShell());
  }

  private buildShell(): HTMLElement {
    const shell = document.createElement('div');
    shell.className = 'оболочка';

    shell.appendChild(this.buildHeader());
    const main = document.createElement('main');
    main.id = 'основной-контент';
    main.className = 'основное';

    if (this.screen === 'wizard') {
      main.appendChild(this.buildWizard());
    } else {
      main.appendChild(this.buildResults());
    }

    shell.appendChild(main);
    shell.appendChild(this.buildFooter());
    return shell;
  }

  private buildHeader(): HTMLElement {
    const header = document.createElement('header');
    header.className = 'шапка';
    header.innerHTML = `
      ${brandLogoHtml({
        brandName: this.config.brandName,
        markUrl: logoMarkUrl,
        href: assetUrl('index.html'),
      })}
      <nav class="шапка__навигация" aria-label="Основная навигация">
        <a class="шапка__ссылка шапка__ссылка--активна" href="${assetUrl('index.html')}" aria-current="page">Калькулятор</a>
        <a class="шапка__ссылка" href="${assetUrl('cases.html')}">Кейсы</a>
      </nav>
    `;
    return header;
  }

  private buildFooter(): HTMLElement {
    const footer = document.createElement('footer');
    footer.className = 'подвал';
    footer.innerHTML = `
      <p>${this.config.pricingHint}</p>
      <p class="подвал__копия">© ${new Date().getFullYear()} ${this.config.brandName}</p>
    `;
    return footer;
  }

  private buildWizard(): HTMLElement {
    const step = this.currentStep();
    const visible = getVisibleFields(step.fields, this.answers);
    const section = document.createElement('section');
    section.className = 'мастер';
    section.setAttribute('aria-labelledby', 'заголовок-шага');

    const progress = document.createElement('div');
    progress.className = 'прогресс';
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-valuemin', '1');
    progress.setAttribute('aria-valuemax', String(this.config.steps.length));
    progress.setAttribute('aria-valuenow', String(this.stepIndex + 1));
    progress.setAttribute(
      'aria-label',
      `Шаг ${this.stepIndex + 1} из ${this.config.steps.length}`,
    );
    progress.innerHTML = `
      <div class="прогресс__текст">Шаг ${this.stepIndex + 1} из ${this.config.steps.length}</div>
      <div class="прогресс__полоса"><span style="width:${((this.stepIndex + 1) / this.config.steps.length) * 100}%"></span></div>
    `;

    const hero = document.createElement('div');
    hero.className = 'мастер__вступление';
    hero.innerHTML = `
      <h1 id="заголовок-калькулятора" class="мастер__бренд-заголовок">${this.config.brandName}</h1>
      <p class="мастер__лид">${this.config.title}</p>
      <p class="мастер__подзаголовок">${this.config.subtitle}</p>
    `;

    const card = document.createElement('div');
    card.className = 'мастер__карточка';
    card.innerHTML = `
      <h2 id="заголовок-шага">${step.title}</h2>
      ${step.description ? `<p class="мастер__описание">${step.description}</p>` : ''}
    `;

    const fieldsBox = document.createElement('div');
    fieldsBox.className = 'мастер__поля';

    for (const field of visible) {
      fieldsBox.appendChild(
        renderField(field, this.answers[field.id], (id, val) =>
          this.setAnswer(id, val),
        ),
      );
    }

    card.appendChild(fieldsBox);

    if (this.globalError) {
      const err = document.createElement('div');
      err.className = 'сообщение сообщение--ошибка';
      err.setAttribute('role', 'alert');
      err.textContent = this.globalError;
      card.appendChild(err);
    }

    if (this.statusMessage) {
      const st = document.createElement('div');
      st.className = 'сообщение сообщение--статус';
      st.setAttribute('aria-live', 'polite');
      st.textContent = this.statusMessage;
      card.appendChild(st);
    }

    const actions = document.createElement('div');
    actions.className = 'мастер__действия';

    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'кнопка кнопка--вторичная';
    back.textContent = 'Назад';
    back.disabled = this.stepIndex === 0 || this.busy;
    back.addEventListener('click', () => this.goBack());

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'кнопка кнопка--основная';
    next.textContent =
      this.stepIndex === this.config.steps.length - 1
        ? 'Рассчитать экономию'
        : 'Далее';
    next.disabled = this.busy;
    next.addEventListener('click', () => void this.goNext());

    actions.append(back, next);
    card.appendChild(actions);

    section.append(progress, hero, card);
    return section;
  }

  private buildResults(): HTMLElement {
    const result = this.result!;
    const section = document.createElement('section');
    section.className = 'результаты';
    section.setAttribute('aria-labelledby', 'заголовок-результатов');

    const report = document.createElement('article');
    report.id = 'отчёт-для-pdf';
    report.className = 'отчёт';

    report.innerHTML = `
      <div class="отчёт__шапка">
        ${brandLogoHtml({
          brandName: this.config.brandName,
          markUrl: logoMarkUrl,
          imgClass: 'отчёт__лого',
          width: 36,
          height: 36,
        })}
        <h2 id="заголовок-результатов">Отчёт об экономии</h2>
        <p class="отчёт__дата">Дата: ${new Date().toLocaleDateString('ru-RU')}</p>
      </div>
      <div class="отчёт__герой">
        <p class="отчёт__герой-метка">${result.heroLabel}</p>
        <p class="герой-цифра" role="status" aria-live="polite" aria-valuemin="0">${formatCurrency(0, this.config.currencySymbol)}</p>
      </div>
    `;

    const grid = document.createElement('div');
    grid.className = 'отчёт__метрики';
    for (const item of result.breakdown.filter((b) => b.highlight || ['paybackMonths', 'roiPercent', 'fteFreed', 'monthlySavingsNet'].includes(b.id))) {
      const cell = document.createElement('div');
      cell.className = `метрика${item.highlight ? ' метрика--акцент' : ''}`;
      cell.innerHTML = `
        <div class="метрика__подпись">${item.label}</div>
        <div class="метрика__значение">${formatByType(item.value, item.format, this.config.currencySymbol)}${item.unit && item.format === 'number' ? ` ${item.unit}` : ''}</div>
      `;
      grid.appendChild(cell);
    }
    report.appendChild(grid);

    const charts = document.createElement('div');
    charts.className = 'отчёт__графики';
    for (const chart of result.chartData) {
      const box = document.createElement('div');
      box.className = 'график';
      renderChart(box, chart);
      charts.appendChild(box);
    }
    report.appendChild(charts);

    const table = document.createElement('div');
    table.className = 'отчёт__таблица';
    table.innerHTML = `<h3>Детализация расчёта</h3>`;
    const list = document.createElement('dl');
    list.className = 'детализация';
    for (const item of result.breakdown) {
      const dt = document.createElement('dt');
      dt.textContent = item.label;
      const dd = document.createElement('dd');
      dd.textContent = `${formatByType(item.value, item.format, this.config.currencySymbol)}${item.unit && item.format === 'number' ? ` ${item.unit}` : ''}`;
      list.append(dt, dd);
    }
    table.appendChild(list);
    report.appendChild(table);

    section.appendChild(report);

    // Панель действий (не в PDF)
    const panel = document.createElement('div');
    panel.className = 'панель-действий';

    const logoBlock = document.createElement('div');
    logoBlock.className = 'загрузка-лого';
    logoBlock.innerHTML = `
      <div class="загрузка-лого__заголовок">
        <span class="загрузка-лого__название">Логотип компании для PDF</span>
        <span class="загрузка-лого__подсказка">PNG, JPEG, WEBP или SVG · до 2 МБ</span>
      </div>
      <label class="загрузка-лого__зона" for="загрузка-лого">
        <input type="file" id="загрузка-лого" class="загрузка-лого__инпут" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-label="Загрузить логотип компании" />
        <span class="загрузка-лого__превью" hidden>
          <img alt="Превью логотипа" width="48" height="48" />
        </span>
        <span class="загрузка-лого__иконка" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 16V4m0 0l-4 4m4-4l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </span>
        <span class="загрузка-лого__текст">
          <strong class="загрузка-лого__действие">Выберите файл</strong>
          <span class="загрузка-лого__файл">или перетащите сюда</span>
        </span>
      </label>
    `;
    const fileInput = logoBlock.querySelector('#загрузка-лого') as HTMLInputElement;
    const dropZone = logoBlock.querySelector('.загрузка-лого__зона') as HTMLLabelElement;
    fileInput.addEventListener('change', () => void this.onLogoSelected(fileInput));
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('загрузка-лого__зона--активна');
    });
    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('загрузка-лого__зона--активна');
    });
    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('загрузка-лого__зона--активна');
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;
      void this.onLogoSelected(fileInput);
    });

    const emailForm = document.createElement('form');
    emailForm.className = 'форма-почты';
    emailForm.innerHTML = `
      <label for="email-отчёта">Отправить отчёт на почту</label>
      <div class="форма-почты__ряд">
        <input type="email" id="email-отчёта" class="поле__ввод" placeholder="вы@компания.ru" value="${String(this.answers.contactEmail ?? '')}" aria-label="Электронная почта для отправки отчёта" required />
        <button type="submit" class="кнопка кнопка--вторичная" aria-label="Отправить отчёт на почту">Отправить</button>
      </div>
    `;
    emailForm.addEventListener('submit', (e) => {
      e.preventDefault();
      void this.onSendEmail(
        (emailForm.querySelector('#email-отчёта') as HTMLInputElement).value,
      );
    });

    const buttons = document.createElement('div');
    buttons.className = 'панель-действий__кнопки';

    const pdfBtn = document.createElement('button');
    pdfBtn.type = 'button';
    pdfBtn.className = 'кнопка кнопка--основная';
    pdfBtn.textContent = 'Скачать PDF';
    pdfBtn.addEventListener('click', () => void this.onExportPdf());

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'кнопка кнопка--вторичная';
    backBtn.textContent = 'Изменить ответы';
    backBtn.addEventListener('click', () => this.goBack());

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'кнопка кнопка--текст';
    resetBtn.textContent = 'Начать заново';
    resetBtn.addEventListener('click', () => this.resetAll());

    buttons.append(pdfBtn, backBtn, resetBtn);

    panel.append(logoBlock, emailForm, buttons);

    if (this.globalError) {
      const err = document.createElement('div');
      err.className = 'сообщение сообщение--ошибка';
      err.setAttribute('role', 'alert');
      err.textContent = this.globalError;
      panel.prepend(err);
    }
    if (this.statusMessage) {
      const st = document.createElement('div');
      st.className = 'сообщение сообщение--статус';
      st.setAttribute('aria-live', 'polite');
      st.textContent = this.statusMessage;
      panel.prepend(st);
    }

    section.appendChild(panel);
    return section;
  }

  private async onLogoSelected(input: HTMLInputElement): Promise<void> {
    this.globalError = '';
    const file = input.files?.[0];
    if (!file) return;
    const zone = this.root.querySelector('.загрузка-лого__зона');
    const previewWrap = this.root.querySelector('.загрузка-лого__превью') as HTMLElement | null;
    const previewImg = previewWrap?.querySelector('img') as HTMLImageElement | null;
    const action = this.root.querySelector('.загрузка-лого__действие');
    const fileLabel = this.root.querySelector('.загрузка-лого__файл');
    const icon = this.root.querySelector('.загрузка-лого__иконка') as HTMLElement | null;

    try {
      this.logoDataUrl = await readFileAsDataUrl(file);
      this.statusMessage = 'Логотип загружен и будет добавлен в PDF';
      const logo = this.root.querySelector('.отчёт__лого') as HTMLImageElement | null;
      if (logo) logo.src = this.logoDataUrl;
      if (previewWrap && previewImg) {
        previewImg.src = this.logoDataUrl;
        previewWrap.hidden = false;
      }
      if (icon) icon.hidden = true;
      if (action) action.textContent = 'Заменить файл';
      if (fileLabel) fileLabel.textContent = file.name;
      zone?.classList.add('загрузка-лого__зона--готово');
    } catch (error) {
      this.logoDataUrl = null;
      this.globalError =
        error instanceof Error ? error.message : 'Не удалось загрузить изображение';
      input.value = '';
      if (previewWrap) previewWrap.hidden = true;
      if (icon) icon.hidden = false;
      if (action) action.textContent = 'Выберите файл';
      if (fileLabel) fileLabel.textContent = 'или перетащите сюда';
      zone?.classList.remove('загрузка-лого__зона--готово');
    }
    // Обновить только сообщения
    const panel = this.root.querySelector('.панель-действий');
    if (panel) {
      panel.querySelectorAll('.сообщение').forEach((n) => n.remove());
      if (this.globalError) {
        const err = document.createElement('div');
        err.className = 'сообщение сообщение--ошибка';
        err.setAttribute('role', 'alert');
        err.textContent = this.globalError;
        panel.prepend(err);
      }
      if (this.statusMessage) {
        const st = document.createElement('div');
        st.className = 'сообщение сообщение--статус';
        st.setAttribute('aria-live', 'polite');
        st.textContent = this.statusMessage;
        panel.prepend(st);
      }
    }
  }

  private async onExportPdf(): Promise<void> {
    this.globalError = '';
    this.statusMessage = 'Формируем PDF…';
    const panel = this.root.querySelector('.панель-действий');
    this.patchMessages(panel);

    try {
      const el = document.getElementById('отчёт-для-pdf');
      if (!el) throw new Error('Блок отчёта не найден');
      await exportReportToPdf({
        element: el,
        fileName: 'otchet-ekonomii-roi.pdf',
        logoDataUrl: this.logoDataUrl,
      });
      this.statusMessage = 'PDF успешно скачан';
    } catch (error) {
      this.globalError =
        error instanceof Error ? error.message : 'Ошибка экспорта PDF';
      this.statusMessage = '';
    }
    this.patchMessages(panel);
  }

  private async onSendEmail(email: string): Promise<void> {
    this.globalError = '';
    this.statusMessage = 'Отправляем письмо…';
    const panel = this.root.querySelector('.панель-действий');
    this.patchMessages(panel);

    const summary = this.result
      ? this.result.breakdown
          .slice(0, 8)
          .map(
            (b) =>
              `${b.label}: ${formatByType(b.value, b.format, this.config.currencySymbol)}`,
          )
          .join('\n')
      : '';

    const res = await sendResultsEmail(this.config.formspreeEndpoint, {
      email,
      company: String(this.answers.companyName ?? ''),
      heroValue: this.result?.heroValue ?? 0,
      summary,
    });

    if (res.ok) {
      this.statusMessage = res.message;
      this.globalError = '';
    } else {
      this.globalError = res.message;
      this.statusMessage = '';
    }
    this.patchMessages(panel);
  }

  private patchMessages(panel: Element | null): void {
    if (!panel) return;
    panel.querySelectorAll('.сообщение').forEach((n) => n.remove());
    if (this.globalError) {
      const err = document.createElement('div');
      err.className = 'сообщение сообщение--ошибка';
      err.setAttribute('role', 'alert');
      err.textContent = this.globalError;
      panel.prepend(err);
    }
    if (this.statusMessage) {
      const st = document.createElement('div');
      st.className = 'сообщение сообщение--статус';
      st.setAttribute('aria-live', 'polite');
      st.textContent = this.statusMessage;
      panel.prepend(st);
    }
  }
}
