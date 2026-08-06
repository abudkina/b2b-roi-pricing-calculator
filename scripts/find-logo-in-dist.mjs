import { readdirSync, readFileSync } from 'node:fs';

for (const f of readdirSync('dist/assets').filter((x) => x.endsWith('.js'))) {
  const p = readFileSync(`dist/assets/${f}`, 'utf8');
  const needles = [
    'бренд__название',
    'viewBox="0 0 48 48"',
    'rx="10" fill="#0B3D3A"',
    'logo.svg',
    'шапка__лого-знак',
  ];
  const hits = needles.filter((h) => p.includes(h));
  if (hits.length) console.log(f, hits);
}
