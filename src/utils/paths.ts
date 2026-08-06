/** URL относительно base (нужно для GitHub Pages) */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const clean = path.replace(/^\.\//, '').replace(/^\//, '');
  return `${base}${clean}`;
}

const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#0B3D3A"/><path d="M10 34V16h5.2c3.5 0 5.6 1.9 5.6 4.8 0 3-2.1 4.9-5.6 4.9H13.8V34H10zm3.8-7.1h1.5c1.6 0 2.5-.9 2.5-2.1s-.9-2-2.5-2h-1.5v4.1zM26 34l6.1-18h4.3L42.5 34h-4.1l-1.1-3.4h-6.2L30 34H26zm6.3-6.7h3.6l-1.8-5.5-1.8 5.5z" fill="#E8F5F2"/><circle cx="37" cy="13" r="4.5" fill="#F4A261"/></svg>`;

/** data-URI — картинка всегда есть, без 404 */
export const LOGO_IMG_SRC = `data:image/svg+xml,${encodeURIComponent(LOGO_SVG)}`;

/** Разметка логотипа: картинка + название */
export function brandLogoHtml(options: {
  brandName: string;
  href?: string;
  markClass?: string;
}): string {
  const { brandName, href, markClass = 'шапка__лого-знак' } = options;

  const mark = `<span class="${markClass}"><img src="${LOGO_IMG_SRC}" alt="" width="40" height="40" /></span>`;
  const title = `<span class="бренд__название">${brandName}</span>`;
  const inner = `<span class="бренд">${mark}${title}</span>`;

  if (href) {
    return `<a class="шапка__бренд" href="${href}" aria-label="На главную — ${brandName}">${inner}</a>`;
  }
  return `<div class="бренд бренд--в-отчёте" aria-label="${brandName}">${mark}${title}</div>`;
}
