import { readFileSync, writeFileSync } from 'node:fs';

for (const p of ['src/ui/App.ts', 'src/ui/CasesPage.ts']) {
  let c = readFileSync(p, 'utf8');
  c = c.replace(/import logoMarkUrl from '\.\.\/assets\/logo-mark\.svg';\r?\n/, '');
  c = c.replace(/markUrl: logoMarkUrl,\r?\n\s*/g, '');
  c = c.replace(
    /imgClass: 'отчёт__лого',\r?\n\s*width: 36,\r?\n\s*height: 36,\r?\n\s*/g,
    "markClass: 'отчёт__лого',\n        ",
  );
  writeFileSync(p, c);
  console.info('updated', p);
}
