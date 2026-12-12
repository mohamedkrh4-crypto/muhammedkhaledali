import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto("http://localhost:4206/", { waitUntil: "networkidle" });
await page.evaluate(() => document.documentElement.dataset.theme = "light");
await page.evaluate(() => document.querySelector("#work").scrollIntoView({ block: "start" }));
await page.waitForTimeout(1200);
// a finger swipe, then let it settle
const vp = await page.$("[data-strip-viewport]");
const b = await vp.boundingBox();
await page.touchscreen.tap(b.x + 10, b.y + b.height / 2);
await page.mouse.move(b.x + b.width * 0.8, b.y + b.height / 2);
await page.mouse.down();
await page.mouse.move(b.x + b.width * 0.25, b.y + b.height / 2, { steps: 14 });
await page.mouse.up();
await page.waitForTimeout(1400);
await page.screenshot({ path: "/downloads/s2-390-settled.png" });
const s1 = await page.evaluate(() => document.querySelector("[data-strip-viewport]").scrollLeft);
// walk to the fourth card
await page.evaluate(() => { const v = document.querySelector("[data-strip-viewport]"); const c = v.querySelectorAll(".strip__card")[3]; v.scrollLeft = c.offsetLeft - 40; });
await page.waitForTimeout(900);
await page.screenshot({ path: "/downloads/s2-390-fourth.png" });
const s2 = await page.evaluate(() => document.querySelector("[data-strip-viewport]").scrollLeft);
console.log(JSON.stringify({ settled: s1, fourth: s2, stops: await page.evaluate(() => [...document.querySelectorAll("[data-strip-viewport] a, [data-strip-viewport] button, [data-strip-viewport] [tabindex]")].map((e) => e.tagName + ":" + (e.getAttribute("tabindex") ?? ""))) }));
await browser.close();
