import { chromium } from "playwright";
const browser = await chromium.launch();

async function shot(opts, name, scrollTo) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1400);
  if (scrollTo) {
    await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: "center" }), scrollTo);
    await page.waitForTimeout(1100);
  }
  await page.screenshot({ path: `/downloads/${name}.png` });
  await ctx.close();
}

await shot({ viewport: { width: 1440, height: 900 } }, "final-light-hero");
await shot({ viewport: { width: 1440, height: 900 } }, "final-light-craft", "#c-type");
await shot({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" }, "final-dark-hero");
await shot({ viewport: { width: 390, height: 844 } }, "final-phone-hero");
await shot({ viewport: { width: 390, height: 844 } }, "final-phone-card", "#c-type");
await shot({ viewport: { width: 390, height: 844 }, colorScheme: "dark" }, "final-phone-dark");
await browser.close();
console.log("shots ok");
