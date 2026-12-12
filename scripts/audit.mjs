import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const axeSource = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const browser = await chromium.launch();
const url = "http://localhost:4173/";
const out = [];

for (const theme of ["light", "dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: theme });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.addScriptTag({ content: axeSource });
  const res = await page.evaluate(async () =>
    await window.axe.run(document, { resultTypes: ["violations"] })
  );
  out.push({
    theme,
    violations: res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, target: v.nodes[0]?.target })),
  });
  await ctx.close();
}

for (const [w, h, name] of [[390, 844, "mobile"], [768, 1024, "tablet"], [1440, 900, "desktop"]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }));
  await page.screenshot({ path: `/downloads/vp-${name}.png`, fullPage: name === "mobile" });
  out.push({ viewport: `${w}x${h}`, ...m });
  await ctx.close();
}

// 200% zoom: a 1440x900 window at 200% is a 720x450 CSS viewport
{
  const ctx = await browser.newContext({ viewport: { width: 720, height: 450 } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const m = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    clipped: [...document.querySelectorAll("h1, h2, .card__title, .contact__line")]
      .filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className || el.tagName),
  }));
  await page.screenshot({ path: "/downloads/vp-zoom200.png" });
  out.push({ zoom200: m });
  await ctx.close();
}

console.log(JSON.stringify(out, null, 1));
await browser.close();
