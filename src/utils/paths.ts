/** URL относительно base (нужно для GitHub Pages) */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const clean = path.replace(/^\.\//, '').replace(/^\//, '');
  return `${base}${clean}`;
}

/** Разметка логотипа: значок + название (без кириллицы внутри SVG) */
export function brandLogoHtml(options: {
  brandName: string;
  markUrl: string;
  href?: string;
  imgClass?: string;
  width?: number;
  height?: number;
}): string {
  const {
    brandName,
    markUrl,
    href,
    imgClass = 'шапка__лого-знак',
    width = 40,
    height = 40,
  } = options;

  const mark = `<img class="${imgClass}" src="${markUrl}" alt="" width="${width}" height="${height}" decoding="async" />`;
  const title = `<span class="бренд__название">${brandName}</span>`;
  const inner = `<span class="бренд">${mark}${title}</span>`;

  if (href) {
    return `<a class="шапка__бренд" href="${href}" aria-label="На главную — ${brandName}">${inner}</a>`;
  }
  return `<div class="бренд бренд--в-отчёте" aria-label="${brandName}">${mark}${title}</div>`;
}
