/** URL относительно base (нужно для GitHub Pages) */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const clean = path.replace(/^\.\//, '').replace(/^\//, '');
  return `${base}${clean}`;
}

/** Разметка логотипа: картинка + название */
export function brandLogoHtml(options: {
  brandName: string;
  href?: string;
  markClass?: string;
}): string {
  const { brandName, href, markClass = 'шапка__лого-знак' } = options;

  const mark = `<span class="${markClass}"><img src="${assetUrl('logo.svg')}" alt="" width="40" height="40" /></span>`;
  const title = `<span class="бренд__название">${brandName}</span>`;
  const inner = `<span class="бренд">${mark}${title}</span>`;

  if (href) {
    return `<a class="шапка__бренд" href="${href}" aria-label="На главную — ${brandName}">${inner}</a>`;
  }
  return `<div class="бренд бренд--в-отчёте" aria-label="${brandName}">${mark}${title}</div>`;
}
