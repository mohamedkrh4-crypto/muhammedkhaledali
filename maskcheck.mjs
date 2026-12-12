import { chromium } from "playwright";
const browser = await chromium.launch();
const res = {};
let ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
let page = await ctx.newPage();
await page.goto("http://localhost:4206/", { waitUntil: "networkidle" });
await page.evaluate(() => document.documentElement.dataset.theme = "light");
await page.evaluate(() => document.querySelector("#work").scrollIntoView({ block: "start" }));
await page.waitForTimeout(900);
await page.evaluate(() => { const v = document.querySelector("[data-strip-viewport]"); v.scrollLeft = 0; });
await page.waitForTimeout(260);
await page.screenshot({ path: "/downloads/s3-390-rest.png" });
res.phone = await page.evaluate(() => {
  const v = document.querySelector("[data-strip-viewport]");
  const cs = getComputedStyle(v);
  const label = v.querySelectorAll(".strip__label")[0].getBoundingClientRect();
  const line = v.querySelectorAll(".strip__line")[0].getBoundingClientRect();
  const vb = v.getBoundingClientRect();
  return { mask: cs.maskImage, webkitMask: cs.webkitMaskImage, scrollLeft: Math.round(v.scrollLeft),
           viewportLeft: Math.round(vb.left), labelLeft: Math.round(label.left), lineLeft: Math.round(line.left),
           copy: document.querySelector(".section-head p").textContent.replace(/\s+/g, " ").trim() };
});
// settle on 02 and on 04 with native scrolling
const b = await (await page.$("[data-strip-viewport]")).boundingBox();
await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
await page.mouse.wheel(400, 0);
await page.waitForTimeout(1500);
await page.screenshot({ path: "/downloads/s3-390-settled-02.png" });
res.settled02 = await page.evaluate(() => {
  const v = document.querySelector("[data-strip-viewport]");
  const labels = [...v.querySelectorAll(".strip__label")].map((l) => ({ t: l.textContent.trim(), x: Math.round(l.getBoundingClientRect().left) }));
  return { scrollLeft: Math.round(v.scrollLeft), labels: labels.filter((l) => l.x > 0 && l.x < 390) };
});
await page.mouse.wheel(700, 0);
await page.waitForTimeout(1500);
await page.screenshot({ path: "/downloads/s3-390-settled-04.png" });
res.settled04 = await page.evaluate(() => {
  const v = document.querySelector("[data-strip-viewport]");
  const labels = [...v.querySelectorAll(".strip__label")].map((l) => ({ t: l.textContent.trim(), x: Math.round(l.getBoundingClientRect().left) }));
  return { scrollLeft: Math.round(v.scrollLeft), labels: labels.filter((l) => l.x > 0 && l.x < 390) };
});
await ctx.close();
ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
page = await ctx.newPage();
await page.goto("http://localhost:4206/", { waitUntil: "networkidle" });
await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
await page.evaluate(() => document.querySelector("#work").scrollIntoView({ block: "start" }));
await page.waitForTimeout(1600);
await page.screenshot({ path: "/downloads/s3-1440-dark.png" });
res.desktop = await page.evaluate(() => getComputedStyle(document.querySelector("[data-strip-viewport]")).maskImage);
await ctx.close();
console.log(JSON.stringify(res, null, 1));
await browser.close();
