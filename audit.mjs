import { chromium } from "playwright";
const browser = await chromium.launch();
for (const theme of ["dark", "light"]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage();
  await page.goto("http://localhost:4206/", { waitUntil: "networkidle" });
  await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelector(".hero__portrait")?.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(1200);
  const b = await (await page.$(".hero__portrait-plate")).boundingBox();
  await page.screenshot({ path: `/downloads/audit-${theme}.png`, clip: b });
  await ctx.close();
}
await browser.close();
