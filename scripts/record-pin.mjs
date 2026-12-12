import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  recordVideo: { dir: "/tmp/vid3", size: { width: 1280, height: 800 } },
});
const page = await ctx.newPage();
await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);

const craftTop = await page.evaluate(() => Math.round(document.querySelector(".craft").getBoundingClientRect().top + window.scrollY));
// arrive at the section, then drive the pin slowly so the cards are readable
await page.evaluate((y) => window.scrollTo(0, y - 200), craftTop);
await page.waitForTimeout(1200);
const steps = 60;
for (let i = 0; i <= steps; i++) {
  const y = craftTop - 200 + (i / steps) * 3400;
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(110);
}
await page.waitForTimeout(800);
const video = page.video();
await ctx.close();
console.log("video:", await video.path());
await browser.close();
