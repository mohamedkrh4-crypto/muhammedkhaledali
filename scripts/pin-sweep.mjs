import { chromium } from "playwright";
const URL = "https://muhammedkhaledali.pages.dev/";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(URL, { waitUntil: "networkidle" });
await p.waitForTimeout(2200);
const start = await p.evaluate(() => Math.round(document.querySelector(".craft").getBoundingClientRect().top + window.scrollY));
const pinLen = 900 * 4 * 0.9;
console.log("pinStart", start, "pinEnd", start + pinLen, "pinLen", pinLen, "screens", (pinLen / 900).toFixed(2));
for (let i = 0; i <= 10; i++) {
  const y = start + Math.round(pinLen * (i / 10));
  await p.evaluate((yy) => window.scrollTo(0, yy), y);
  await p.waitForTimeout(600);
  const s = await p.evaluate(() => {
    const cards = [...document.querySelectorAll(".stack > li > .card")];
    return {
      craftTop: Math.round(document.querySelector(".craft").getBoundingClientRect().top),
      rail: document.querySelector(".rail a[aria-current='true']")?.textContent?.trim() ?? null,
      x: cards.map((c) => Math.round(c.getBoundingClientRect().left)),
    };
  });
  console.log(i, "y=" + y, "craftTop=" + s.craftTop, "rail=" + s.rail, "x=" + s.x.join(","));
  if (i === 6) await p.screenshot({ path: "/downloads/pin-live-mid.png" });
  if (i === 10) await p.screenshot({ path: "/downloads/pin-live-end.png" });
}
// unpin: scroll past the pin end
await p.evaluate((yy) => window.scrollTo(0, yy), start + pinLen + 700);
await p.waitForTimeout(700);
console.log("past end:", await p.evaluate(() => ({
  craftTop: Math.round(document.querySelector(".craft").getBoundingClientRect().top),
  footerTop: Math.round(document.querySelector("footer").getBoundingClientRect().top),
})));
await b.close();
