import { chromium } from "playwright";

const url = process.env.URL ?? "http://localhost:4173/";
const errors = [];
const browser = await chromium.launch();

async function shoot(ctxOpts, tag) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${tag}: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${tag}: ${String(e)}`));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `/downloads/shot-${tag}-hero.png` });

  const height = await page.evaluate(() => document.body.scrollHeight);
  const vh = page.viewportSize().height;
  for (let y = 0; y < height; y += vh * 0.6) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(450);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `/downloads/shot-${tag}-full.png`, fullPage: true });

  const info = await page.evaluate(() => ({
    height: document.body.scrollHeight,
    cards: [...document.querySelectorAll(".card")].map((c) => c.id),
    railActive: document.querySelector(".rail a[aria-current='true']")?.textContent ?? null,
    tokens: [...document.querySelectorAll("[data-token]")].map((e) => e.textContent),
    hexes: [...document.querySelectorAll("[data-hex]")].map((e) => e.textContent),
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
  console.log(tag, JSON.stringify(info));
  await ctx.close();
}

await shoot({ viewport: { width: 1440, height: 900 } }, "desktop");
await shoot({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "mobile");

// grid overlay
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(1200);
await page.evaluate(() => document.querySelector("#c-layout")?.scrollIntoView({ block: "center" }));
await page.waitForTimeout(900);
await page.click("#grid-toggle");
await page.waitForTimeout(500);
await page.screenshot({ path: "/downloads/shot-grid.png" });
await page.evaluate(() => window.scrollTo(0, 900));
await page.waitForTimeout(900);
await page.screenshot({ path: "/downloads/shot-grid-mid.png" });
await ctx.close();

console.log("errors:", JSON.stringify(errors));
await browser.close();
