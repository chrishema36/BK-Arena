import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--use-gl=angle', '--enable-unsafe-swiftshader', '--window-size=1400,900'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 900 });

const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`[error] ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`[pageerror] ${err.message}`));

await page.goto('http://localhost:5173/events/demo-kigali-hoops-championship-2027/seats', {
  waitUntil: 'networkidle2', timeout: 60000,
});
await new Promise(r => setTimeout(r, 4000));

// Dismiss preloader by clicking "Enter Muted"
const btn = await page.$('button');
if (btn) {
  const txt = await page.evaluate(b => b.textContent, btn);
  console.log('First button text:', txt);
}

// Find and click Enter Muted
const buttons = await page.$$('button');
for (const b of buttons) {
  const t = await page.evaluate(el => el.textContent?.trim(), b);
  if (t && t.includes('Muted')) {
    await b.click();
    console.log('Clicked Enter Muted');
    break;
  }
}

await new Promise(r => setTimeout(r, 8000)); // let scene load after enter
await page.screenshot({ path: 'after-enter.png' });

// Check what element is at center and at a few points around the bowl
const checks = await page.evaluate(() => {
  const pts = [
    [700, 400], // center
    [500, 300], // upper left bowl area
    [900, 300], // upper right
    [700, 250], // top bowl
    [700, 550], // bottom bowl
  ];
  return pts.map(([x, y]) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return { x, y, el: 'none' };
    return {
      x, y,
      tag: el.tagName,
      cls: (el.className || '').toString().slice(0, 100),
      pe: getComputedStyle(el).pointerEvents,
      zIndex: getComputedStyle(el).zIndex,
      id: el.id,
    };
  });
});
console.log('=== ELEMENTS AT KEY POINTS ===');
console.log(JSON.stringify(checks, null, 2));

// Check the full z-stacking of fixed/absolute divs
const overlays = await page.evaluate(() => {
  return Array.from(document.querySelectorAll('div')).filter(el => {
    const s = getComputedStyle(el);
    return (s.position === 'fixed' || s.position === 'absolute') && s.zIndex !== 'auto' && parseInt(s.zIndex) > 0;
  }).map(el => ({
    tag: el.tagName,
    id: el.id,
    cls: (el.className || '').toString().slice(0, 80),
    z: getComputedStyle(el).zIndex,
    pe: getComputedStyle(el).pointerEvents,
    pos: getComputedStyle(el).position,
    size: `${el.offsetWidth}x${el.offsetHeight}`,
  })).sort((a, b) => parseInt(b.z) - parseInt(a.z));
});
console.log('=== OVERLAY STACK (z > 0, sorted) ===');
overlays.forEach(o => console.log(`z:${o.z} pe:${o.pe} ${o.size} cls:${o.cls}`));

console.log('=== ERRORS ===');
errors.forEach(e => console.log(e));

await browser.close();
