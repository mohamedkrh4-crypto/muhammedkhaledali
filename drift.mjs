import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 760, height: 950 },
  recordVideo: { dir: "/tmp/vid", size: { width: 760, height: 950 } },
  colorScheme: "dark",
});
const page = await ctx.newPage();
await page.goto("http://localhost:4206/", { waitUntil: "networkidle" });
await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
await page.waitForTimeout(1200);
await page.evaluate(() => document.querySelector(".hero__portrait")?.scrollIntoView({ block: "center" }));
await page.waitForTimeout(5000);              // resting: the marks drift
const box = await (await page.$(".hero__portrait")).boundingBox();
await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
await page.waitForTimeout(2200);              // reveal to the photograph
await page.mouse.move(3, 3);
await page.waitForTimeout(1400);              // back to the marks
await ctx.close();
await browser.close();
