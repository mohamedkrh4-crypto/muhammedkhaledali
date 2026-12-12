import { chromium } from 'playwright';
const url = 'https://muhammedkhaledali.pages.dev/';
const b = await chromium.launch();
for (const [name, w, h, dpr] of [['live-1440', 1440, 900, 1], ['live-390', 390, 844, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `/downloads/${name}.png` });
  const info = await p.evaluate(() => {
    const img = document.querySelector('.hero img, figure img');
    const btn = document.querySelector('[aria-label="Show the image"], button.portrait');
    return { src: img && (img.currentSrc || img.src), alt: img && img.alt, btn: btn && btn.getAttribute('aria-label'), theme: document.documentElement.dataset.theme, scrollH: document.documentElement.scrollHeight };
  });
  console.log(name, JSON.stringify(info));
  await c.close();
}
await b.close();
