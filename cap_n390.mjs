import { chromium } from 'playwright';
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'dark' });
const p = await c.newPage();
await p.goto('http://localhost:4206/', { waitUntil: 'networkidle' });
await p.waitForTimeout(1400);
await p.evaluate(() => {
  const pin = document.querySelector('[data-strip-pin]');
  const travel = Math.max(0, pin.offsetHeight - window.innerHeight);
  window.scrollTo(0, window.scrollY + pin.getBoundingClientRect().top + travel * 0.45);
});
await p.waitForTimeout(700);
await p.locator('.strip__head').screenshot({ path: '/downloads/x-390-name.png' });
console.log(JSON.stringify(await p.evaluate(() => {
  const n = document.querySelector('[data-wave]');
  const ls = [...n.children].map((l) => l.getBoundingClientRect());
  return { vw: innerWidth, first: Math.round(ls[0].left), last: Math.round(ls[ls.length-1].right), font: getComputedStyle(n).fontSize };
})));
await b.close();
