import { chromium } from "playwright";
const tag = process.argv[2] || "serif";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:4173/", { waitUntil: "networkidle" });
await p.waitForTimeout(2000);
await p.screenshot({ path: `/downloads/type-${tag}-hero.png` });
const start = await p.evaluate(() => Math.round(document.querySelector(".craft").getBoundingClientRect().top + window.scrollY));
await p.evaluate((y) => window.scrollTo(0, y), start + 400);
await p.waitForTimeout(1400);
await p.screenshot({ path: `/downloads/type-${tag}-craft.png` });
const fonts = await p.evaluate(() => {
  const h1 = document.querySelector("h1");
  const s = getComputedStyle(h1);
  return { family: s.fontFamily.split(",")[0], size: s.fontSize, weight: s.fontWeight, loaded: [...document.fonts].map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i) };
});
console.log(JSON.stringify(fonts));
await b.close();
