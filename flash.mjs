import { chromium } from "playwright";
const tag = process.argv[2] ?? "before";
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1200, height: 760 },
  colorScheme: "dark",
  recordVideo: { dir: `/tmp/vid-${tag}`, size: { width: 1200, height: 760 } },
});
const page = await ctx.newPage();
await page.goto("http://localhost:4206/", { waitUntil: "load" });
await page.waitForTimeout(2200);
await ctx.close();
await browser.close();
