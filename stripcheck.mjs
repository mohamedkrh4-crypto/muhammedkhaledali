import { chromium } from "playwright";
const browser = await chromium.launch();
const out = {};
// desktop
let ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark", deviceScaleFactor: 2 });
let page = await ctx.newPage();
await page.goto("http://localhost:4206/", { waitUntil: "networkidle" });
await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
await page.evaluate(() => document.querySelector("#work").scrollIntoView({ block: "start" }));
await page.waitForTimeout(1800);
await page.screenshot({ path: "/downloads/s2-1440-dark.png" });
await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
await page.waitForTimeout(900);
await page.screenshot({ path: "/downloads/s2-1440-paper.png" });
const hrefs = await page.evaluate(() => [...document.querySelectorAll("[data-strip-track] a")].map((a) => a.getAttribute("href")));
out.hrefs = hrefs;
out.stops = await page.evaluate(() => [...document.querySelectorAll("[data-strip-viewport] a, [data-strip-viewport] button")]
  .filter((el) => el.getAttribute("tabindex") !== "-1").map((el) => el.getAttribute("href") ?? el.textContent?.trim()));
await ctx.close();
// phone
ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
page = await ctx.newPage();
await page.goto("http://localhost:4206/", { waitUntil: "networkidle" });
await page.evaluate(() => document.documentElement.dataset.theme = "light");
await page.evaluate(() => document.querySelector("#work").scrollIntoView({ block: "start" }));
await page.waitForTimeout(1800);
await page.screenshot({ path: "/downloads/s2-390-rest.png" });
const vp = await page.$("[data-strip-viewport]");
await page.evaluate(() => { const v = document.querySelector("[data-strip-viewport]"); v.scrollLeft = v.scrollWidth - v.clientWidth; });
await page.waitForTimeout(1200);
await page.screenshot({ path: "/downloads/s2-390-end.png" });
out.phone = await page.evaluate(() => {
  const v = document.querySelector("[data-strip-viewport]");
  return { scrollLeft: v.scrollLeft, max: v.scrollWidth - v.clientWidth, cards: v.querySelectorAll(".strip__card").length };
});
await ctx.close();
// link check
ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
page = await ctx.newPage();
out.links = [];
for (const h of [...new Set(hrefs)]) {
  const r = await page.goto(new URL(h, "http://localhost:4206/").href, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(400);
  out.links.push({ href: h, status: r.status(), title: await page.title(), h1: await page.evaluate(() => document.querySelector("h1")?.textContent?.trim() ?? null) });
}
await ctx.close();
console.log(JSON.stringify(out, null, 1));
await browser.close();
