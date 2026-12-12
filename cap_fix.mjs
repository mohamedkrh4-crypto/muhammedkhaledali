import { chromium } from 'playwright';
const b = await chromium.launch();
const diag = (p) => p.evaluate(() => {
  const name = document.querySelector('[data-wave]');
  const letters = [...name.children];
  const rights = letters.map((l) => l.getBoundingClientRect().right);
  const lefts = letters.map((l) => l.getBoundingClientRect().left);
  const caps = [...document.querySelectorAll('.strip__caption')].map((c) => {
    const r = c.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.right)];
  });
  return {
    vw: window.innerWidth,
    nameClient: name.clientWidth,
    nameScroll: name.scrollWidth,
    nameFont: getComputedStyle(name).fontSize,
    letterLeft: Math.round(Math.min(...lefts)),
    letterRight: Math.round(Math.max(...rights)),
    caps,
  };
});
for (const [tag, w, h, dpr] of [['1440', 1440, 900, 1], ['390', 390, 844, 2], ['360', 360, 780, 2]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.goto('http://localhost:4206/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1400);
  if (tag !== '360') await p.screenshot({ path: `/downloads/x-${tag}-rest.png` });
  console.log(tag, 'rest', JSON.stringify(await diag(p)));
  if (tag !== '360') {
    await p.evaluate(() => {
      const pin = document.querySelector('[data-strip-pin]');
      const travel = Math.max(0, pin.offsetHeight - window.innerHeight);
      window.scrollTo(0, window.scrollY + pin.getBoundingClientRect().top + travel * 0.45);
    });
    await p.waitForTimeout(900);
    await p.screenshot({ path: `/downloads/x-${tag}-pin.png` });
    console.log(tag, 'pin ', JSON.stringify(await diag(p)));
  }
  await c.close();
}
await b.close();
