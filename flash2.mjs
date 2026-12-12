import { chromium } from "playwright";
const browser = await chromium.launch();
async function run(tag, opts, stored) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, recordVideo: { dir: `/tmp/vid-${tag}`, size: { width: 900, height: 600 } }, ...opts });
  if (stored) await ctx.addInitScript((v) => localStorage.setItem("theme", v), stored);
  const page = await ctx.newPage();
  await page.goto("http://localhost:4206/", { waitUntil: "load" });
  await page.waitForTimeout(1400);
  await ctx.close();
}
await run("sys-light", { colorScheme: "light" });
await run("stored-dark", { colorScheme: "light" }, "dark");
await run("stored-light", { colorScheme: "dark" }, "light");
await browser.close();
