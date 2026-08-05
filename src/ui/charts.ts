import type { ChartDefinition } from '../types';

const PALETTE = ['#0B3D3A', '#F4A261', '#2A9D8F', '#E76F51', '#264653'];

/** Простые SVG-графики без внешних chart-библиотек */
export function renderChart(
  container: HTMLElement,
  chart: {
    id: string;
    title: string;
    type: ChartDefinition['type'];
    labels: string[];
    values: number[];
  },
): void {
  container.innerHTML = '';
  const title = document.createElement('h3');
  title.className = 'график__заголовок';
  title.textContent = chart.title;
  container.appendChild(title);

  const wrap = document.createElement('div');
  wrap.className = 'график__холст';
  wrap.setAttribute('role', 'img');
  wrap.setAttribute(
    'aria-label',
    `${chart.title}: ${chart.labels.map((l, i) => `${l} — ${Math.round(chart.values[i] ?? 0)}`).join('; ')}`,
  );

  if (chart.type === 'doughnut') {
    wrap.innerHTML = buildDoughnut(chart.labels, chart.values);
  } else {
    wrap.innerHTML = buildBars(chart.labels, chart.values);
  }

  container.appendChild(wrap);
}

function buildBars(labels: string[], values: number[]): string {
  const max = Math.max(...values.map((v) => Math.abs(v)), 1);
  const width = 320;
  const height = 180;
  const gap = 24;
  const barW = Math.min(64, (width - gap * (values.length + 1)) / values.length);

  const bars = values
    .map((v, i) => {
      const h = (Math.abs(v) / max) * 120;
      const x = gap + i * (barW + gap);
      const y = 140 - h;
      const color = PALETTE[i % PALETTE.length];
      const label = escapeXml(labels[i] ?? '');
      return `
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="4" fill="${color}" />
        <text x="${x + barW / 2}" y="160" text-anchor="middle" class="график-подпись">${label}</text>
        <text x="${x + barW / 2}" y="${y - 8}" text-anchor="middle" class="график-значение">${Math.round(v)}</text>
      `;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">${bars}</svg>`;
}

function buildDoughnut(labels: string[], values: number[]): string {
  const total = values.reduce((s, v) => s + Math.abs(v), 0) || 1;
  const cx = 90;
  const cy = 90;
  const r = 60;
  const stroke = 28;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const arcs = values
    .map((v, i) => {
      const len = (Math.abs(v) / total) * circ;
      const color = PALETTE[i % PALETTE.length];
      const circle = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
        stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}"
        transform="rotate(-90 ${cx} ${cy})" />`;
      offset += len;
      return circle;
    })
    .join('');

  const legend = labels
    .map((l, i) => {
      const color = PALETTE[i % PALETTE.length];
      return `<li><span style="background:${color}"></span>${escapeXml(l)}</li>`;
    })
    .join('');

  return `
    <div class="график__пончик">
      <svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">${arcs}</svg>
      <ul class="график__легенда">${legend}</ul>
    </div>
  `;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
