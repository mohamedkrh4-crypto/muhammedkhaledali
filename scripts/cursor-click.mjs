import { chromium } from "playwright";
const URL = "http://localhost:4173/";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(URL, { waitUntil: "networkidle" });
await p.waitForTimeout(1800);
const out = {};
try {
  await p.locator("#grid-toggle").click({ timeout: 5000 });
  out.gridClick = "clicked";
} catch (e) { out.gridClick = "BLOCKED: " + String(e).split("\n")[0]; }
await p.waitForTimeout(400);
out.gridState = await p.evaluate(() => document.documentElement.dataset.grid ?? null);
try {
  await p.locator("#theme-toggle").click({ timeout: 5000 });
  out.themeClick = "clicked";
} catch (e) { out.themeClick = "BLOCKED: " + String(e).split("\n")[0]; }
await p.waitForTimeout(400);
out.themeState = await p.evaluate(() => document.documentElement.dataset.theme);
// a link: does a click reach it
const linkInfo = await p.evaluate(() => {
  const a = [...document.querySelectorAll("main a")].find((x) => x.getAttribute("href")?.startsWith("mailto:"));
  if (!a) return null;
  const r = a.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), hit: document.elementFromPoint(Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2))?.tagName };
});
out.linkHit = linkInfo;
console.log(JSON.stringify(out, null, 1));
await b.close();
