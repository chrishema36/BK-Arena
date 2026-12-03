import puppeteer from 'puppeteer-core';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--window-size=1200,900'],
});

const page = await browser.newPage();
mkdirSync('scripts/preview-imgs', { recursive: true });

const files = [
  '1.avif','4.avif','6.avif','7.avif','10.avif','11.avif',
  'Kigali Arena-05 K.avif','kigali arena-siyah kesit-K.avif'
];

for (const file of files) {
  const encoded = encodeURIComponent(file);
  const url = `http://localhost:5173/assets/BK%20Arena%20Pictures/${encoded}`;
  await page.setContent(`<html><body style="margin:0;background:#000"><img src="${url}" style="max-width:1000px;max-height:800px"/></body></html>`);
  await new Promise(r => setTimeout(r, 1500));
  const img = await page.$('img');
  if (img) {
    const safe = file.replace(/[^a-z0-9]/gi, '_');
    await img.screenshot({ path: `scripts/preview-imgs/${safe}.png` });
    console.log(`Saved: ${safe}.png`);
  }
}
await browser.close();
console.log('Done');
