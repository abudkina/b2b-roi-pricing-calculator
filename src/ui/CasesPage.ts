import type { CalculatorConfig, CalculationResult } from '../types';
import type { CaseStudy } from '../types/cases';
import { calculate } from '../engine/calculator';
import { formatByType, formatCurrency, formatMonths, formatPercent } from '../utils/format';
import { renderChart } from './charts';
import { AnimatedCounter } from './AnimatedCounter';
import { logger } from '../utils/logger';
import { assetUrl } from '../utils/paths';

interface CaseWithResult {
  study: CaseStudy;
  result: CalculationResult;
}

/** Страница кейсов с примерами расчётов и графиками */
export class CasesPage {
  private readonly root: HTMLElement;
  private readonly config: CalculatorConfig;
  private readonly cases: CaseStudy[];
  private counters: AnimatedCounter[] = [];

  constructor(root: HTMLElement, config: CalculatorConfig, cases: CaseStudy[]) {
    this.root = root;
    this.config = config;
    this.cases = cases;
  }

  start(): void {
    try {
      const prepared = this.cases.map((study) => ({
        study,
        result: calculate(this.config, study.answers),
      }));
      this.render(prepared);
      this.animateHeroes(prepared);
      logger.info('Страница кейсов открыта', { count: prepared.length });
    } catch (error) {
      logger.error('Не удалось построить кейсы', error);
      this.root.innerHTML =
        '<p class="сообщение сообщение--ошибка" role="alert">Не удалось загрузить примеры расчётов. Обновите страницу.</p>';
    }
  }

  destroy(): void {
    this.counters.forEach((c) => c.destroy());
    this.counters = [];
  }

  private render(prepared: CaseWithResult[]): void {
    this.destroy();
    this.root.innerHTML = '';

    const shell = document.createElement('div');
    shell.className = 'оболочка оболочка--кейсы';

    shell.appendChild(this.buildHeader());

    const main = document.createElement('main');
    main.id = 'основной-контент';
    main.className = 'основное';
    main.appendChild(this.buildIntro());
    main.appendChild(this.buildOverviewChart(prepared));

    const list = document.createElement('div');
    list.className = 'кейсы__список';
    list.setAttribute('role', 'list');

    for (const item of prepared) {
      list.appendChild(this.buildCaseCard(item));
    }

    main.appendChild(list);
    main.appendChild(this.buildCta());
    shell.appendChild(main);
    shell.appendChild(this.buildFooter());
    this.root.appendChild(shell);
  }

  private buildHeader(): HTMLElement {
    const header = document.createElement('header');
    header.className = 'шапка';
    header.innerHTML = `
      <a class="шапка__бренд" href="${assetUrl('index.html')}" aria-label="На главную — ${this.config.brandName}">
        <img src="${assetUrl('logo.svg')}" alt="${this.config.brandName}" width="200" height="48" class="шапка__лого" />
      </a>
      <nav class="шапка__навигация" aria-label="Основная навигация">
        <a class="шапка__ссылка" href="${assetUrl('index.html')}">Калькулятор</a>
        <a class="шапка__ссылка шапка__ссылка--активна" href="${assetUrl('cases.html')}" aria-current="page">Кейсы</a>
      </nav>
    `;
    return header;
  }

  private buildIntro(): HTMLElement {
    const section = document.createElement('section');
    section.className = 'кейсы__вступление';
    section.setAttribute('aria-labelledby', 'заголовок-кейсов');
    section.innerHTML = `
      <p class="кейсы__метка">Готовые сценарии</p>
      <h1 id="заголовок-кейсов" class="мастер__бренд-заголовок">Кейсы и примеры расчётов</h1>
      <p class="мастер__подзаголовок">
        Посмотрите, сколько экономят компании из разных отраслей — с графиками и сроком окупаемости.
        Затем посчитайте свою цифру в калькуляторе.
      </p>
    `;
    return section;
  }

  private buildOverviewChart(prepared: CaseWithResult[]): HTMLElement {
    const section = document.createElement('section');
    section.className = 'кейсы__обзор';
    section.setAttribute('aria-labelledby', 'заголовок-обзора');

    const heading = document.createElement('h2');
    heading.id = 'заголовок-обзора';
    heading.className = 'кейсы__секция-заголовок';
    heading.textContent = 'Сравнение годовой экономии по кейсам';

    const chartBox = document.createElement('div');
    chartBox.className = 'график кейсы__сводный-график';
    renderChart(chartBox, {
      id: 'cases-overview',
      title: 'Чистая экономия за год, $',
      type: 'bar',
      labels: prepared.map((p) => shortLabel(p.study.title)),
      values: prepared.map((p) => p.result.heroValue),
    });

    section.append(heading, chartBox);
    return section;
  }

  private buildCaseCard(item: CaseWithResult): HTMLElement {
    const { study, result } = item;
    const article = document.createElement('article');
    article.className = 'кейс';
    article.setAttribute('role', 'listitem');
    article.id = `кейс-${study.id}`;

    const head = document.createElement('div');
    head.className = 'кейс__шапка';
    head.innerHTML = `
      <span class="кейс__бейдж">${escapeHtml(study.highlight)}</span>
      <h2 class="кейс__название">${escapeHtml(study.title)}</h2>
      <p class="кейс__мета">${escapeHtml(study.industryLabel)} · ${escapeHtml(study.companyLabel)}</p>
      <p class="кейс__описание">${escapeHtml(study.summary)}</p>
    `;

    const hero = document.createElement('div');
    hero.className = 'кейс__герой';
    hero.innerHTML = `
      <p class="кейс__герой-метка">${escapeHtml(result.heroLabel)}</p>
      <p class="кейс__герой-цифра герой-цифра" data-hero="${result.heroValue}" role="status">${formatCurrency(0, this.config.currencySymbol)}</p>
    `;

    const metrics = document.createElement('div');
    metrics.className = 'кейс__метрики';
    const metricDefs = [
      {
        label: 'Чистая экономия в месяц',
        value: formatCurrency(result.values.monthlySavingsNet ?? 0, this.config.currencySymbol),
      },
      {
        label: 'ROI за первый год',
        value: formatPercent(result.values.roiPercent ?? 0),
      },
      {
        label: 'Срок окупаемости',
        value: formatMonths(result.values.paybackMonths ?? 999),
      },
      {
        label: 'Сэкономлено часов / мес',
        value: formatByType(result.values.timeSavedHours ?? 0, 'number'),
      },
    ];
    for (const m of metricDefs) {
      const cell = document.createElement('div');
      cell.className = 'метрика';
      cell.innerHTML = `
        <div class="метрика__подпись">${m.label}</div>
        <div class="метрика__значение">${m.value}</div>
      `;
      metrics.appendChild(cell);
    }

    const charts = document.createElement('div');
    charts.className = 'кейс__графики';

    const costChart = document.createElement('div');
    costChart.className = 'график';
    renderChart(costChart, {
      id: `${study.id}-cost`,
      title: 'Затраты: сейчас vs с чат-ботом',
      type: 'bar',
      labels: ['Сейчас (год)', 'С ботом (год)'],
      values: [
        result.values.currentAnnualCost ?? 0,
        result.values.newAnnualCost ?? 0,
      ],
    });

    const monthChart = document.createElement('div');
    monthChart.className = 'график';
    renderChart(monthChart, {
      id: `${study.id}-months`,
      title: 'Накопление экономии по месяцам',
      type: 'line',
      labels: ['1', '3', '6', '9', '12'],
      values: buildCumulativeSavings(
        result.values.monthlySavingsNet ?? 0,
        Number(study.answers.implementationCost ?? 0),
      ),
    });

    charts.append(costChart, monthChart);

    const params = document.createElement('details');
    params.className = 'кейс__параметры';
    params.innerHTML = `<summary>Исходные параметры кейса</summary>`;
    const dl = document.createElement('dl');
    dl.className = 'детализация';
    const paramRows: Array<[string, string]> = [
      ['Обращений в месяц', String(study.answers.ticketsPerMonth)],
      ['Время обработки, мин', String(study.answers.avgHandleMinutes)],
      ['Автоматизация, %', String(study.answers.automationRate)],
      ['Стоимость бота, $/мес', String(study.answers.botMonthlyCost)],
      ['Внедрение, $', String(study.answers.implementationCost)],
    ];
    for (const [k, v] of paramRows) {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      dl.append(dt, dd);
    }
    params.appendChild(dl);

    const link = document.createElement('a');
    link.className = 'кнопка кнопка--вторичная кейс__cta';
    link.href = assetUrl('index.html');
    link.textContent = 'Рассчитать для своей компании';

    article.append(head, hero, metrics, charts, params, link);
    return article;
  }

  private buildCta(): HTMLElement {
    const section = document.createElement('section');
    section.className = 'кейсы__финал';
    section.innerHTML = `
      <h2>Готовы увидеть свою цифру?</h2>
      <p>Пройдите короткий опросник — получите отчёт с графиками для руководства.</p>
      <a class="кнопка кнопка--основная" href="${assetUrl('index.html')}">Открыть калькулятор</a>
    `;
    return section;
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

  private animateHeroes(prepared: CaseWithResult[]): void {
    const nodes = this.root.querySelectorAll<HTMLElement>('.кейс__герой-цифра');
    nodes.forEach((el, i) => {
      const value = prepared[i]?.result.heroValue ?? Number(el.dataset.hero ?? 0);
      const counter = new AnimatedCounter(el, this.config.currencySymbol);
      this.counters.push(counter);
      void counter.animate(value, 1400 + i * 120);
    });
  }
}

function shortLabel(title: string): string {
  const map: Record<string, string> = {
    'Интернет-магазин среднего размера': 'Ритейл',
    'Цифровой продукт на стадии роста': 'Софт',
    'Региональный банк': 'Банк',
    'Телеком-оператор': 'Телеком',
  };
  return map[title] ?? title.slice(0, 12);
}

/** Накопительная чистая экономия с учётом разового внедрения */
export function buildCumulativeSavings(
  monthlyNet: number,
  implCost: number,
): number[] {
  const months = [1, 3, 6, 9, 12];
  return months.map((m) => monthlyNet * m - implCost);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
