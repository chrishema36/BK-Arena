import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: 'new',
  args: ['--use-gl=angle', '--enable-unsafe-swiftshader', '--window-size=1400,900'],
  timeout: 30000,
});

const page = await browser.newPage();
await page.setViewport({ width: 1400, height: 900 });

const logs = [];
page.on('console', msg => { logs.push(`[${msg.type()}] ${msg.text()}`); });

await page.goto('http://localhost:5173/events/demo-kigali-hoops-championship-2027/seats', {
  waitUntil: 'domcontentloaded', timeout: 20000,
});
await new Promise(r => setTimeout(r, 4000));

// Enter
const buttons = await page.$$('button');
for (const b of buttons) {
  const t = await page.evaluate(el => el.textContent?.trim(), b).catch(() => '');
  if (t?.includes('Muted')) { await b.click(); break; }
}
await new Promise(r => setTimeout(r, 8000));

// Inject a test click interceptor on the Zustand store to see if setCameraStage is called
await page.evaluate(() => {
  // Patch the store to log camera stage changes
  const origSet = window.__zustand_store_set;
  window.__clickLog = [];
  
  // Try to access the arena store
  try {
    // Find React fiber on canvas to access component state
    const canvas = document.querySelector('canvas');
    if (canvas) {
      window.__clickLog.push('Canvas found: ' + canvas.width + 'x' + canvas.height);
    }
  } catch(e) {
    window.__clickLog.push('Error: ' + e.message);
  }
});

// Click at several positions and check if the URL or any state changes
const testPoints = [
  [120, 300], [120, 500], [300, 150], [1100, 300], 
  [1200, 500], [700, 100], [700, 800], [200, 400]
];

for (const [x, y] of testPoints) {
  await page.mouse.click(x, y);
  await new Promise(r => setTimeout(r, 1500));
}

await page.screenshot({ path: 'test-after-multiple-clicks.png' });

// Check if anything changed — look for SECTION_ZOOM UI elements
const sectionZoomElements = await page.evaluate(() => {
  const allText = document.body.innerText;
  return {
    hasSectionZoom: allText.includes('Section') && allText.includes('Gate'),
    hasSeatView: allText.includes('Row') && allText.includes('Seat') && allText.includes('Add to Basket'),
    bodyText: allText.slice(0, 300),
  };
});

console.log('Section zoom detected:', sectionZoomElements.hasSectionZoom);
console.log('Seat view detected:', sectionZoomElements.hasSeatView);
console.log('Body text sample:', sectionZoomElements.bodyText.slice(0, 200));

const clickLogs = await page.evaluate(() => window.__clickLog || []);
console.log('Click logs:', clickLogs);

// Log any Three.js / React errors
const threeErrors = logs.filter(l => l.includes('error') || l.includes('Error'));
console.log('Errors:', threeErrors.slice(0, 10).join('\n') || 'none');
console.log('All logs (last 15):', logs.slice(-15).join('\n'));

await browser.close();
