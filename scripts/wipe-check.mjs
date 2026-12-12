import { chromium } from "playwright";

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(2200);

const read = () =>
  p.evaluate(() => {
    const wipe = document.querySelector(".wipe");
    const m = new DOMMatrixReadOnly(getComputedStyle(wipe).transform);
    const craft = document.querySelector(".craft");
    const h = craft.querySelector("h2");
    const card = craft.querySelector(".card__title");
    return {
      theme: document.documentElement.dataset.theme,
      wipeY: +m.d.toFixed(3),
      wipeBg: getComputedStyle(wipe).backgroundColor,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      heading: h ? getComputedStyle(h).color : null,
      cardTitle: card ? getComputedStyle(card).color : null,
    };
  });

const start = await p.evaluate(() => Math.round(document.querySelector(".craft").getBoundingClientRect().top + window.scrollY));
const pinLen = 900 * 4 * 0.9;
const out = { start, pinLen, samples: [], flips: [] };
let last = null;

for (let i = 0; i <= 60; i++) {
  const y = start + Math.round((pinLen * i) / 60);
  await p.evaluate((v) => window.scrollTo(0, v), y);
  await p.waitForTimeout(140);
  const s = await read();
  if (last && s.theme !== last.theme) {
    out.flips.push({ at: i, y, from: last.theme, to: s.theme, wipeY: s.wipeY, wipeBg: s.wipeBg, heading: s.heading, bodyBg: s.bodyBg });
    await p.screenshot({ path: `/downloads/wipe-flip-${i}.png` });
  }
  if (i % 5 === 0 || (last && s.theme !== last.theme)) out.samples.push({ i, y, ...s });
  last = s;
}

// after the pin: is the page fully the other tone, and does the footer follow?
await p.evaluate((y) => window.scrollTo(0, y), start + pinLen + 800);
await p.waitForTimeout(900);
out.after = await read();
await p.screenshot({ path: "/downloads/wipe-after.png" });

// scroll back up: does it return?
for (let i = 60; i >= 0; i -= 6) {
  await p.evaluate((v) => window.scrollTo(0, v), start + Math.round((pinLen * i) / 60));
  await p.waitForTimeout(120);
}
await p.waitForTimeout(600);
out.back = await read();
await p.screenshot({ path: "/downloads/wipe-back.png" });

// phone: the wipe must never appear, and the theme must not flip
const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await m.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await m.waitForTimeout(1800);
await m.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.55));
await m.waitForTimeout(800);
out.phone = await m.evaluate(() => ({
  theme: document.documentElement.dataset.theme,
  wipe: getComputedStyle(document.querySelector(".wipe")).transform,
}));
await m.close();
await b.close();
console.log(JSON.stringify(out, null, 1));
