import { chromium } from "playwright";
const browser = await chromium.launch();
for (const [w, h, name, full] of [[390, 844, "mobile", true], [768, 1024, "tablet", true]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += h * 0.55) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(350);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  await page.screenshot({ path: `/downloads/vp-${name}.png`, fullPage: full });
  await ctx.close();
}
await browser.close();
console.log("ok");
