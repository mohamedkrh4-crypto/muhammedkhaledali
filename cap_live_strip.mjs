import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [tag, w, h, dpr] of [['1440', 1440, 900, 1], ['390', 390, 844, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.goto('https://muhammedkhaledali.pages.dev/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const pin = document.querySelector('[data-strip-pin]');
    const travel = Math.max(0, pin.offsetHeight - window.innerHeight);
    window.scrollTo(0, window.scrollY + pin.getBoundingClientRect().top + travel * 0.45);
  });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `/downloads/live-${tag}-strip.png` });
  console.log(tag, JSON.stringify(await p.evaluate(() => {
    const s = document.querySelector('.strip');
    const t = document.querySelector('[data-strip-track]');
    return { pin: s.dataset.pin, transform: t.style.transform, letters: document.querySelector('[data-wave]').children.length };
  })));
  await c.close();
}
await b.close();
