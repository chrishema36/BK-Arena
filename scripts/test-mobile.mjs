import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'fs';

mkdirSync('scripts/mobile-test', { recursive: true });

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--use-gl=angle', '--enable-unsafe-swiftshader'],
  timeout: 30000,
});

async function testDevice(width, height, dpr, name) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: dpr });

  // Load home — only one hard navigation
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 20000 });
  await new Promise(r => setTimeout(r, 3500));

  // Dismiss preloader
  const buttons = await page.$$('button');
  for (const b of buttons) {
    const t = await page.evaluate(el => el.textContent?.trim(), b).catch(() => '');
    if (t?.includes('Muted')) { await b.click(); break; }
  }
  await new Promise(r => setTimeout(r, 4000));
  await page.screenshot({ path: `scripts/mobile-test/${name}-home.png` });
  console.log(`${name} home ✓`);

  // Click Events nav link (SPA navigation — no reload)
  await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a, button'));
    const eventsLink = links.find(el => el.textContent?.trim() === 'Events');
    if (eventsLink) eventsLink.click();
  });
  await new Promise(r => setTimeout(r, 2500));
  await page.screenshot({ path: `scripts/mobile-test/${name}-events.png` });
  console.log(`${name} events ✓`);

  // Click Explore Arena nav link
  await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a, button'));
    const link = links.find(el => el.textContent?.trim().includes('Explore'));
    if (link) link.click();
  });
  await new Promise(r => setTimeout(r, 3000));
  await page.screenshot({ path: `scripts/mobile-test/${name}-explore.png` });
  console.log(`${name} explore ✓`);

  // Navigate to seat map via pushState
  await page.evaluate(() => { window.history.pushState({}, '', '/events/demo-kigali-hoops-championship-2027/seats'); window.dispatchEvent(new PopStateEvent('popstate')); });
  await new Promise(r => setTimeout(r, 5000));
  await page.screenshot({ path: `scripts/mobile-test/${name}-seatmap.png` });
  console.log(`${name} seatmap ✓`);

  await page.close();
}

await testDevice(390, 844, 3, 'iphone-14');
await testDevice(412, 915, 2.6, 'android');
await testDevice(768, 1024, 2, 'ipad');

await browser.close();
console.log('All done');
