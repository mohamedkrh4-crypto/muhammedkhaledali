import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [tag, w, h, dpr] of [['1440', 1440, 900, 1], ['390', 390, 844, 2], ['1280', 1280, 720, 1]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark' });
  const p = await c.newPage();
  await p.goto('http://localhost:4206/', { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  const r = await p.evaluate(() => {
    const hero = document.querySelector('.hero');
    const plate = document.querySelector('.hero__portrait-plate');
    const fig = document.querySelector('.hero__portrait');
    const pr = plate.getBoundingClientRect(), hr = hero.getBoundingClientRect(), fr = fig.getBoundingClientRect();
    return { vh: innerHeight, heroH: Math.round(hr.height), heroBottom: Math.round(hr.bottom), plate: [Math.round(pr.width), Math.round(pr.height)], figBottom: Math.round(fr.bottom), nameFont: getComputedStyle(document.querySelector('.hero__name')).fontSize };
  });
  console.log(tag, JSON.stringify(r));
  await p.screenshot({ path: `/downloads/n-${tag}-hero.png` });
  await c.close();
}
await b.close();
