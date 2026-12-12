import { chromium } from 'playwright';
const b = await chromium.launch();
const meta = [];
for (const [tag, w, h, dpr] of [['1440', 1440, 900, 1], ['390', 390, 844, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.goto('https://muhammedkhaledali.pages.dev/', { waitUntil: 'load' });
  await p.waitForTimeout(1400);
  await p.evaluate(() => {
    const r = document.querySelector('.hero__portrait-plate').getBoundingClientRect();
    window.scrollTo(0, window.scrollY + r.top - 60);
  });
  await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('.hero__portrait-plate').click());
  await p.waitForTimeout(900);
  const geo = await p.evaluate(() => {
    const r = document.querySelector('.hero__portrait-plate').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, revealed: document.querySelector('.hero__portrait').classList.contains('is-revealed') };
  });
  await p.screenshot({ path: `/downloads/nlive-${tag}-a.png` });
  await p.evaluate(() => { const el = document.querySelector('.hero__portrait-warm'); el.style.transition = 'none'; el.style.opacity = '0'; });
  await p.waitForTimeout(200);
  await p.screenshot({ path: `/downloads/nlive-${tag}-b.png` });
  await p.evaluate(() => { document.querySelector('.hero__portrait-warm').style.opacity = '0.5'; });
  await p.waitForTimeout(200);
  await p.screenshot({ path: `/downloads/nlive-${tag}-c.png` });
  meta.push({ tag, dpr, ...geo });
  await c.close();
}
console.log(JSON.stringify(meta));
await b.close();
