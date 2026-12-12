import { chromium } from 'playwright';
const url = 'http://localhost:4206/';
const b = await chromium.launch();
const info = (p) => p.evaluate(() => {
  const s = document.querySelector('.strip');
  const pin = document.querySelector('[data-strip-pin]');
  const track = document.querySelector('[data-strip-track]');
  const cards = [...track.children];
  const name = document.querySelector('[data-wave]');
  return {
    pin: s.dataset.pin,
    pinHeight: pin.style.height,
    travel: track.scrollWidth - document.querySelector('[data-strip-viewport]').clientWidth,
    trackTransform: track.style.transform,
    cardTransforms: cards.map((c) => c.style.transform),
    letters: name ? name.children.length : 0,
    nameBox: name ? name.getBoundingClientRect().toJSON() : null,
    scrollY: Math.round(window.scrollY),
  };
});
async function run(w, h, dpr, tag, reducedMotion = 'no-preference') {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: 'dark', reducedMotion });
  const p = await c.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const pin = document.querySelector('[data-strip-pin]');
    const travel = Math.max(0, pin.offsetHeight - window.innerHeight);
    const top = window.scrollY + pin.getBoundingClientRect().top;
    window.scrollTo(0, top + travel * 0.45);
  });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `/downloads/${tag}-pin.png` });
  console.log(tag, JSON.stringify(await info(p)));
  if (reducedMotion === 'no-preference') {
    const head = p.locator('.strip__head');
    await head.screenshot({ path: `/downloads/${tag}-name-a.png` });
    await p.waitForTimeout(420);
    await head.screenshot({ path: `/downloads/${tag}-name-b.png` });
  }
  await c.close();
}
await run(1440, 900, 1, 'w-1440');
await run(390, 844, 2, 'w-390');
await run(1440, 900, 1, 'w-1440-fallback', 'reduce');
await b.close();
