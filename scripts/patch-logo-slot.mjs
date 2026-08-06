import { readFileSync, writeFileSync } from 'node:fs';

const appPath = 'src/ui/App.ts';
let app = readFileSync(appPath, 'utf8');

const oldLogoBlock = `      const logo = this.root.querySelector('.отчёт__лого') as HTMLImageElement | null;
      if (logo) logo.src = this.logoDataUrl;`;

const newLogoBlock = `      const logoSlot = this.root.querySelector('.отчёт__лого');
      if (logoSlot) {
        logoSlot.innerHTML = \`<img src="\${this.logoDataUrl}" alt="" width="36" height="36" />\`;
      }`;

if (!app.includes(oldLogoBlock)) {
  console.error('logo block not found');
  process.exit(1);
}
app = app.replace(oldLogoBlock, newLogoBlock);
writeFileSync(appPath, app);

const pdfPath = 'src/services/pdfExport.ts';
let pdf = readFileSync(pdfPath, 'utf8');
const oldPdf = `        if (logoDataUrl) {
          const logo = doc.querySelector('.отчёт__лого') as HTMLImageElement | null;
          if (logo) logo.src = logoDataUrl;
        }`;
const newPdf = `        if (logoDataUrl) {
          const logo = doc.querySelector('.отчёт__лого');
          if (logo) {
            logo.innerHTML = '<img src="' + logoDataUrl + '" alt="" width="36" height="36" />';
          }
        }`;
if (!pdf.includes(oldPdf)) {
  console.error('pdf block not found');
  process.exit(1);
}
pdf = pdf.replace(oldPdf, newPdf);
writeFileSync(pdfPath, pdf);
console.info('patched App + pdfExport');
