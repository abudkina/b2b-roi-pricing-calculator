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
  } else if (chart.type === 'line') {
    wrap.innerHTML = buildLine(chart.labels, chart.values);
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

function buildLine(labels: string[], values: number[]): string {
  const width = 320;
  const height = 180;
  const padX = 28;
  const padY = 24;
  const max = Math.max(...values.map((v) => Math.abs(v)), 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  const plotW = width - padX * 2;
  const plotH = height - padY * 2 - 20;

  const points = values.map((v, i) => {
    const x = padX + (values.length === 1 ? plotW / 2 : (i / (values.length - 1)) * plotW);
    const y = padY + plotH - ((v - min) / range) * plotH;
    return { x, y, v, label: labels[i] ?? '' };
  });

  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const dots = points
    .map((p) => {
      const label = escapeXml(p.label);
      return `
        <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#E09F3E" stroke="#0B3D3A" stroke-width="2" />
        <text x="${p.x}" y="${height - 6}" text-anchor="middle" class="график-подпись">${label} мес</text>
        <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" class="график-значение">${Math.round(p.v)}</text>
      `;
    })
    .join('');

  const zeroY = padY + plotH - ((0 - min) / range) * plotH;

  return `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <line x1="${padX}" y1="${zeroY}" x2="${width - padX}" y2="${zeroY}" stroke="#c5d8d1" stroke-dasharray="4 4" />
    <path d="${path}" fill="none" stroke="#0B3D3A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
    ${dots}
  </svg>`;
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
