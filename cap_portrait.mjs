import { chromium } from 'playwright';
const url = 'http://localhost:4206/';
const b = await chromium.launch();
const plateSel = '.hero__portrait-plate';
const diag = (p) => p.evaluate(() => {
  const fig = document.querySelector('.hero__portrait');
  const pl = fig.querySelector('.hero__portrait-plate');
  const pic = fig.querySelector('picture img');
  const warm = fig.querySelector('.hero__portrait-warm img');
  return {
    theme: document.documentElement.dataset.theme,
    revealed: fig.classList.contains('is-revealed'),
    pressed: pl.getAttribute('aria-pressed'),
    rest: pic.currentSrc.split('/').pop(),
    reveal: warm.currentSrc.split('/').pop(),
    warmOpacity: getComputedStyle(fig.querySelector('.hero__portrait-warm')).opacity,
    picOpacity: getComputedStyle(fig.querySelector('picture')).opacity,
    plateBg: getComputedStyle(pl).backgroundColor,
    pageBg: getComputedStyle(document.body).backgroundColor,
  };
});
async function ctx(w, h, dpr, scheme, mobile=false) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, colorScheme: scheme, hasTouch: mobile, isMobile: mobile });
  const p = await c.newPage();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1800);
  return { c, p };
}
const shot = async (p, name) => { await p.screenshot({ path: `/downloads/${name}.png` }); };
const log = (tag, d) => console.log(tag, JSON.stringify(d));

// desktop dark: rest, pointer over it without a click, click, pointer away
{
  const { c, p } = await ctx(1440, 900, 1, 'dark');
  await shot(p, 'p-1440-rest'); log('1440 rest', await diag(p));
  const box = await p.locator(plateSel).boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(900);
  await shot(p, 'p-1440-hoveronly'); log('1440 hover-only', await diag(p));
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(900);
  await shot(p, 'p-1440-click'); log('1440 click', await diag(p));
  await p.mouse.move(6, 6);
  await p.waitForTimeout(900);
  await shot(p, 'p-1440-left'); log('1440 left', await diag(p));
  await c.close();
}
// desktop pale: rest and click
{
  const { c, p } = await ctx(1440, 900, 1, 'light');
  await shot(p, 'p-1440-pale-rest'); log('1440 pale rest', await diag(p));
  const box = await p.locator(plateSel).boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await p.waitForTimeout(900);
  await shot(p, 'p-1440-pale-click'); log('1440 pale click', await diag(p));
  await c.close();
}
// phone dark: rest, tap, tap outside
{
  const { c, p } = await ctx(390, 844, 2, 'dark', true);
  await p.locator(plateSel).scrollIntoViewIfNeeded();
  await p.waitForTimeout(1200);
  await shot(p, 'p-390-rest'); log('390 rest', await diag(p));
  await p.locator(plateSel).tap();
  await p.waitForTimeout(900);
  await shot(p, 'p-390-tap'); log('390 tap', await diag(p));
  await p.tap('body', { position: { x: 10, y: 40 } }).catch(() => {});
  await p.waitForTimeout(900);
  await shot(p, 'p-390-tapout'); log('390 tapout', await diag(p));
  await c.close();
}
await b.close();
