import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [tag, w, h, dpr] of [['1440', 1440, 900, 1], ['390', 390, 844, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.goto('https://muhammedkhaledali.pages.dev/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1600);
  await p.evaluate(() => {
    const pin = document.querySelector('[data-strip-pin]');
    const travel = Math.max(0, pin.offsetHeight - window.innerHeight);
    window.scrollTo(0, window.scrollY + pin.getBoundingClientRect().top + travel * 0.45);
  });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `/downloads/z-${tag}-pin.png` });
  console.log(tag, JSON.stringify(await p.evaluate(() => {
    const n = document.querySelector('[data-wave]');
    const ls = [...n.children].map((l) => l.getBoundingClientRect());
    const caps = [...document.querySelectorAll('.strip__caption')].map((c) => [Math.round(c.getBoundingClientRect().left), Math.round(c.getBoundingClientRect().right), getComputedStyle(c).opacity]);
    return { pin: document.querySelector('.strip').dataset.pin, font: getComputedStyle(n).fontSize, left: Math.round(ls[0].left), right: Math.round(ls[ls.length - 1].right), vw: innerWidth, caps };
  })));
  await c.close();
}
await b.close();
