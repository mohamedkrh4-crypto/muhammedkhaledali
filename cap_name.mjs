import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [tag, w, h, dpr] of [['1440', 1440, 900, 1], ['390', 390, 844, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.goto('http://localhost:4206/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const pin = document.querySelector('[data-strip-pin]');
    const travel = Math.max(0, pin.offsetHeight - window.innerHeight);
    window.scrollTo(0, window.scrollY + pin.getBoundingClientRect().top + travel * 0.45);
  });
  await p.waitForTimeout(600);
  const head = p.locator('.strip__head');
  for (let i = 0; i < 8; i++) {
    await head.screenshot({ path: `/tmp/names/name-${tag}-${i}.png` });
    await p.waitForTimeout(180);
  }
  await c.close();
}
await b.close();
