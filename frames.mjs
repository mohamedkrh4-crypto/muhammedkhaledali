import { chromium } from "playwright";
const url = "http://localhost:4206/";
const browser = await chromium.launch();
const log = [];
const theme = async (page, want) => {
  for (let i = 0; i < 3; i++) {
    const t = await page.evaluate((w) => { document.documentElement.dataset.theme = w; return document.documentElement.dataset.theme; }, want);
    await page.waitForTimeout(800);
    if (t === want) break;
  }
  return page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    src: document.querySelector(".hero__portrait picture img")?.currentSrc ?? null,
  }));
};
let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
let page = await ctx.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelector(".hero__portrait")?.scrollIntoView({ block: "center" }));
await page.waitForTimeout(1000);
log.push({ tag: "desktop-dark", ...(await theme(page, "dark")) });
const pbox = await (await page.$(".hero__portrait")).boundingBox();
await page.screenshot({ path: "/downloads/fp-d-plate.png", clip: pbox });
await page.screenshot({ path: "/downloads/fp-d-page.png" });
await page.mouse.move(pbox.x + pbox.width / 2, pbox.y + pbox.height / 2);
for (let i = 0; i < 8; i++) { await page.waitForTimeout(90); await page.screenshot({ path: `/tmp/rv/fd${i}.png`, clip: pbox }); }
await page.mouse.move(5, 5);
await page.waitForTimeout(800);
await page.screenshot({ path: "/downloads/fp-d-back.png", clip: pbox });
log.push({ tag: "desktop-paper", ...(await theme(page, "light")) });
await page.waitForTimeout(900);
await page.screenshot({ path: "/downloads/fp-p-plate.png", clip: pbox });
await ctx.close();
ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
page = await ctx.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelector(".hero__portrait")?.scrollIntoView({ block: "center" }));
await page.waitForTimeout(1000);
log.push({ tag: "mobile-dark", ...(await theme(page, "dark")) });
await page.waitForTimeout(600);
await page.screenshot({ path: "/downloads/fp-m-rest.png" });
await (await page.$(".hero__portrait-plate")).tap();
await page.waitForTimeout(900);
await page.screenshot({ path: "/downloads/fp-m-tap.png" });
console.log(JSON.stringify(log));
await browser.close();
